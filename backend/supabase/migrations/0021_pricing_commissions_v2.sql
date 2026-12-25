-- 0021_pricing_commissions_v2.sql
-- Système complet de tarification, suppléments, commissions (≤ 15 %), promotions,
-- portefeuille livreur, encaissements COD, annulations et journal d'audit tarifaire Nomax.

-- 0) Ajout de 'fourgonnette' dans l'enum historique pour compatibilité ascendante
alter type public.vehicle_type add value if not exists 'fourgonnette';

-- ============================================================================
-- 1) TABLES CONFIGURABLES (zéro montant en dur dans le code)
-- ============================================================================

create table if not exists public.vehicle_types (
  code text primary key check (code ~ '^[a-z0-9_]+$'),
  name text not null check (char_length(trim(name)) >= 2),
  icon text not null default 'moto',
  description text not null default '',
  length_cm integer not null default 50 check (length_cm > 0),
  width_cm integer not null default 40 check (width_cm > 0),
  height_cm integer not null default 40 check (height_cm > 0),
  max_weight_kg integer not null default 20 check (max_weight_kg > 0),
  base_price_fcfa bigint not null check (base_price_fcfa >= 0),
  included_km numeric(6, 2) not null default 3 check (included_km >= 0),
  price_per_km_fcfa bigint not null check (price_per_km_fcfa >= 0),
  min_price_fcfa bigint not null check (min_price_fcfa >= 0),
  is_heavy boolean not null default false,
  waiting_fee_per_5min_fcfa bigint not null default 100 check (waiting_fee_per_5min_fcfa >= 0),
  cancel_fee_fcfa bigint not null default 300 check (cancel_fee_fcfa >= 0),
  active boolean not null default true,
  sort_order integer not null default 100,
  updated_at timestamptz not null default now()
);

create trigger trg_vehicle_types_updated_at
  before update on public.vehicle_types
  for each row execute function public.set_updated_at();

create table if not exists public.pricing_settings (
  key text primary key,
  value jsonb not null,
  description text not null default '',
  updated_at timestamptz not null default now()
);

create trigger trg_pricing_settings_updated_at
  before update on public.pricing_settings
  for each row execute function public.set_updated_at();

create table if not exists public.surcharges (
  code text primary key check (code ~ '^[a-z0-9_]+$'),
  label text not null,
  recipient text not null check (recipient in ('driver_commissionable', 'driver_100pct', 'platform_100pct')),
  amount_fcfa bigint not null default 0 check (amount_fcfa >= 0),
  percent_rate numeric(5, 2) not null default 0 check (percent_rate >= 0 and percent_rate <= 100),
  threshold_fcfa bigint not null default 0 check (threshold_fcfa >= 0),
  heavy_only boolean not null default false,
  options_json jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create trigger trg_surcharges_updated_at
  before update on public.surcharges
  for each row execute function public.set_updated_at();

create table if not exists public.commission_rules (
  vehicle_code text primary key references public.vehicle_types(code) on delete cascade,
  commission_type text not null default 'percent' check (commission_type in ('percent', 'fixed')),
  value numeric(10, 2) not null,
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint commission_max_15_pct check (
    (commission_type = 'percent' and value >= 0 and value <= 15)
    or (commission_type = 'fixed' and value >= 0)
  )
);

create trigger trg_commission_rules_updated_at
  before update on public.commission_rules
  for each row execute function public.set_updated_at();

create table if not exists public.commission_promotions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  vehicle_code text null references public.vehicle_types(code) on delete cascade,
  commission_type text not null default 'percent' check (commission_type in ('percent', 'fixed')),
  value numeric(10, 2) not null default 0,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  first_n_orders integer null check (first_n_orders is null or first_n_orders > 0),
  active boolean not null default true,
  created_by uuid null references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint promo_dates_valid check (ends_at > starts_at),
  constraint promo_commission_max_15_pct check (
    (commission_type = 'percent' and value >= 0 and value <= 15)
    or (commission_type = 'fixed' and value >= 0)
  )
);

create index if not exists idx_commission_promotions_active_dates
  on public.commission_promotions (active, starts_at, ends_at);

create table if not exists public.driver_wallets (
  driver_id uuid primary key references public.drivers(id) on delete cascade,
  balance_fcfa bigint not null default 0,
  cod_debt_fcfa bigint not null default 0 check (cod_debt_fcfa >= 0),
  blocked_for_dispatch boolean not null default false,
  updated_at timestamptz not null default now()
);

create trigger trg_driver_wallets_updated_at
  before update on public.driver_wallets
  for each row execute function public.set_updated_at();

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers(id) on delete cascade,
  order_id uuid null references public.orders(id) on delete set null,
  kind text not null check (
    kind in (
      'order_earning',
      'cash_commission',
      'priority_bonus',
      'cancel_compensation',
      'cod_debt',
      'cod_settlement',
      'recharge',
      'payout',
      'adjustment'
    )
  ),
  amount_fcfa bigint not null,
  balance_after_fcfa bigint not null,
  idempotency_key text unique not null,
  memo text null,
  created_at timestamptz not null default now()
);

create index if not exists idx_wallet_transactions_driver_created
  on public.wallet_transactions (driver_id, created_at desc);

create table if not exists public.cod_collections (
  id uuid primary key default gen_random_uuid(),
  order_id uuid unique not null references public.orders(id) on delete cascade,
  driver_id uuid null references public.drivers(id) on delete set null,
  seller_id uuid not null references public.profiles(id) on delete restrict,
  collected_amount_fcfa bigint not null check (collected_amount_fcfa > 0),
  cod_fee_fcfa bigint not null check (cod_fee_fcfa >= 0),
  seller_net_fcfa bigint not null check (seller_net_fcfa >= 0),
  status text not null default 'en_attente' check (
    status in ('en_attente', 'encaisse', 'reverse_vendeur', 'annule')
  ),
  due_payout_at timestamptz null,
  paid_out_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_cod_collections_updated_at
  before update on public.cod_collections
  for each row execute function public.set_updated_at();

create index if not exists idx_cod_collections_driver_status
  on public.cod_collections (driver_id, status);

create table if not exists public.pricing_change_log (
  id uuid primary key default gen_random_uuid(),
  table_name text not null,
  record_key text not null,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  changed_by uuid null references public.profiles(id) on delete set null,
  old_data jsonb null,
  new_data jsonb null,
  created_at timestamptz not null default now()
);

create index if not exists idx_pricing_change_log_created
  on public.pricing_change_log (created_at desc);

-- Colonnes snapshot & ajustements fin de course sur orders + compteur annulations livreur
alter table public.orders
  add column if not exists vehicle_code text null,
  add column if not exists price_breakdown jsonb null,
  add column if not exists waiting_minutes integer not null default 0 check (waiting_minutes >= 0),
  add column if not exists added_stops_count integer not null default 0 check (added_stops_count >= 0),
  add column if not exists priority_fee_fcfa bigint not null default 0 check (priority_fee_fcfa >= 0),
  add column if not exists service_fee_fcfa bigint not null default 0 check (service_fee_fcfa >= 0),
  add column if not exists platform_revenue_fcfa bigint not null default 0 check (platform_revenue_fcfa >= 0);

alter table public.drivers
  add column if not exists cancel_count integer not null default 0 check (cancel_count >= 0);

-- ============================================================================
-- 2) SÉCURITÉ PAR LIGNE (RLS) SUR CHAQUE NOUVELLE TABLE
-- ============================================================================

alter table public.vehicle_types enable row level security;
alter table public.pricing_settings enable row level security;
alter table public.surcharges enable row level security;
alter table public.commission_rules enable row level security;
alter table public.commission_promotions enable row level security;
alter table public.driver_wallets enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.cod_collections enable row level security;
alter table public.pricing_change_log enable row level security;

-- Lecture publique contrôlée des tarifs/véhicules actifs pour devis & vitrine
drop policy if exists vehicle_types_read_all on public.vehicle_types;
create policy vehicle_types_read_all on public.vehicle_types
  for select to anon, authenticated
  using (true);

drop policy if exists vehicle_types_admin_write on public.vehicle_types;
create policy vehicle_types_admin_write on public.vehicle_types
  for all to authenticated
  using (public.is_admin('super_admin'))
  with check (public.is_admin('super_admin'));

drop policy if exists pricing_settings_read_all on public.pricing_settings;
create policy pricing_settings_read_all on public.pricing_settings
  for select to anon, authenticated
  using (true);

drop policy if exists pricing_settings_admin_write on public.pricing_settings;
create policy pricing_settings_admin_write on public.pricing_settings
  for all to authenticated
  using (public.is_admin('super_admin'))
  with check (public.is_admin('super_admin'));

drop policy if exists surcharges_read_all on public.surcharges;
create policy surcharges_read_all on public.surcharges
  for select to anon, authenticated
  using (true);

drop policy if exists surcharges_admin_write on public.surcharges;
create policy surcharges_admin_write on public.surcharges
  for all to authenticated
  using (public.is_admin('super_admin'))
  with check (public.is_admin('super_admin'));

drop policy if exists commission_rules_read_auth on public.commission_rules;
create policy commission_rules_read_auth on public.commission_rules
  for select to anon, authenticated
  using (true);

drop policy if exists commission_rules_admin_write on public.commission_rules;
create policy commission_rules_admin_write on public.commission_rules
  for all to authenticated
  using (public.is_admin('super_admin'))
  with check (public.is_admin('super_admin'));

drop policy if exists commission_promotions_read_auth on public.commission_promotions;
create policy commission_promotions_read_auth on public.commission_promotions
  for select to authenticated
  using (public.is_admin() or active = true);

drop policy if exists commission_promotions_admin_write on public.commission_promotions;
create policy commission_promotions_admin_write on public.commission_promotions
  for all to authenticated
  using (public.is_admin('super_admin'))
  with check (public.is_admin('super_admin'));

drop policy if exists driver_wallets_select on public.driver_wallets;
create policy driver_wallets_select on public.driver_wallets
  for select to authenticated
  using (driver_id = (select auth.uid()) or public.is_admin());

drop policy if exists wallet_transactions_select on public.wallet_transactions;
create policy wallet_transactions_select on public.wallet_transactions
  for select to authenticated
  using (driver_id = (select auth.uid()) or public.is_admin());

drop policy if exists cod_collections_select on public.cod_collections;
create policy cod_collections_select on public.cod_collections
  for select to authenticated
  using (
    driver_id = (select auth.uid())
    or seller_id = (select auth.uid())
    or public.is_admin()
  );

drop policy if exists cod_collections_admin_update on public.cod_collections;
create policy cod_collections_admin_update on public.cod_collections
  for update to authenticated
  using (public.is_admin('comptable') or public.is_admin('super_admin'))
  with check (public.is_admin('comptable') or public.is_admin('super_admin'));

drop policy if exists pricing_change_log_admin_select on public.pricing_change_log;
create policy pricing_change_log_admin_select on public.pricing_change_log
  for select to authenticated
  using (public.is_admin());

-- ============================================================================
-- 3) JOURNAL D'AUDIT AUTOMATIQUE DES CHANGEMENTS TARIFAIRES
-- ============================================================================

create or replace function public.log_pricing_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_row jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_key text;
begin
  v_key := coalesce(
    v_row ->> 'code',
    v_row ->> 'key',
    v_row ->> 'vehicle_code',
    v_row ->> 'id',
    'unknown'
  );

  insert into public.pricing_change_log (
    table_name,
    record_key,
    action,
    changed_by,
    old_data,
    new_data
  ) values (
    tg_table_name,
    v_key,
    tg_op,
    auth.uid(),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) else null end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) else null end
  );

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_audit_vehicle_types on public.vehicle_types;
create trigger trg_audit_vehicle_types
  after insert or update or delete on public.vehicle_types
  for each row execute function public.log_pricing_change();

drop trigger if exists trg_audit_pricing_settings on public.pricing_settings;
create trigger trg_audit_pricing_settings
  after insert or update or delete on public.pricing_settings
  for each row execute function public.log_pricing_change();

drop trigger if exists trg_audit_surcharges on public.surcharges;
create trigger trg_audit_surcharges
  after insert or update or delete on public.surcharges
  for each row execute function public.log_pricing_change();

drop trigger if exists trg_audit_commission_rules on public.commission_rules;
create trigger trg_audit_commission_rules
  after insert or update or delete on public.commission_rules
  for each row execute function public.log_pricing_change();

drop trigger if exists trg_audit_commission_promotions on public.commission_promotions;
create trigger trg_audit_commission_promotions
  after insert or update or delete on public.commission_promotions
  for each row execute function public.log_pricing_change();

-- ============================================================================
-- 4) VALEURS DE DÉPART (SEED) — 100 % MODIFIABLES DEPUIS LE BACK-OFFICE
-- ============================================================================

insert into public.vehicle_types (
  code, name, icon, description, length_cm, width_cm, height_cm, max_weight_kg,
  base_price_fcfa, included_km, price_per_km_fcfa, min_price_fcfa,
  is_heavy, waiting_fee_per_5min_fcfa, cancel_fee_fcfa, active, sort_order
) values
  ('moto',         'Moto',           'moto',         'Petits colis, documents',        50,  40,  40,    20,  1000, 3, 200,  1000, false, 100,  300, true, 1),
  ('tricycle',     'Tricycle cargo', 'tricycle',     'Cartons, marchandises',         150, 110, 100,   300,  2500, 3, 250,  2500, false, 100,  300, true, 2),
  ('voiture',      'Voiture',        'voiture',      'Colis moyens, fragiles',        100,  80,  70,   100,  2500, 3, 250,  2500, false, 100,  300, true, 3),
  ('bachee',       'Bâchée',         'bachee',       'Meubles, électroménager',       250, 160, 150,  1500,  8000, 5, 500,  8000, true,  500, 1000, true, 4),
  ('fourgonnette', 'Fourgonnette',   'fourgonnette', 'Gros volumes protégés',         300, 175, 180,  2000, 10000, 5, 600, 10000, true,  500, 1000, true, 5),
  ('camion',       'Camion',         'camion',       'Déménagement, gros volumes',    500, 220, 220, 10000, 25000, 5, 900, 25000, true,  500, 1000, true, 6)
on conflict (code) do update set
  name = excluded.name,
  description = excluded.description,
  base_price_fcfa = excluded.base_price_fcfa,
  included_km = excluded.included_km,
  price_per_km_fcfa = excluded.price_per_km_fcfa,
  min_price_fcfa = excluded.min_price_fcfa,
  is_heavy = excluded.is_heavy,
  waiting_fee_per_5min_fcfa = excluded.waiting_fee_per_5min_fcfa,
  cancel_fee_fcfa = excluded.cancel_fee_fcfa,
  active = excluded.active,
  sort_order = excluded.sort_order;

insert into public.pricing_settings (key, value, description) values
  ('rounding_step_fcfa', '50'::jsonb, 'Arrondi au multiple supérieur en FCFA'),
  ('long_distance_threshold_km', '20'::jsonb, 'Seuil longue distance (km)'),
  ('long_distance_discount_pct', '20'::jsonb, 'Réduction sur le prix/km au-delà du seuil longue distance (%)'),
  ('night_start_hour', '22'::jsonb, 'Heure de début du tarif de nuit (Abidjan UTC+0)'),
  ('night_end_hour', '6'::jsonb, 'Heure de fin du tarif de nuit (Abidjan UTC+0)'),
  ('night_surcharge_pct', '20'::jsonb, 'Majoration de nuit sur le prix de la course (%)'),
  ('waiting_free_minutes', '10'::jsonb, 'Minutes d''attente gratuites au ramassage et à chaque arrêt'),
  ('waiting_step_minutes', '5'::jsonb, 'Tranche de facturation de l''attente (minutes)'),
  ('min_wallet_balance_fcfa', '-2000'::jsonb, 'Solde minimum portefeuille livreur avant blocage des courses'),
  ('min_payout_fcfa', '1000'::jsonb, 'Montant minimum de retrait livreur (FCFA)'),
  ('cod_payout_delay_days', '1'::jsonb, 'Délai de reversement vendeur COD (0 = jour même, 1 = J+1)'),
  ('absorb_momo_fees', 'true'::jsonb, 'Frais Mobile Money absorbés par la plateforme'),
  ('momo_fee_pct', '1.5'::jsonb, 'Taux moyen des frais Mobile Money (%)'),
  ('max_driver_cancels_before_suspend', '3'::jsonb, 'Nombre d''annulations livreur avant suspension automatique')
on conflict (key) do nothing;

insert into public.surcharges (
  code, label, recipient, amount_fcfa, percent_rate, threshold_fcfa, heavy_only, options_json, active
) values
  ('extra_stop',         'Arrêt supplémentaire',               'driver_commissionable',  300,  0,     0, false, '[]'::jsonb,          true),
  ('waiting_light',      'Attente (moto/tricycle/voiture)',    'driver_commissionable',  100,  0,     0, false, '[]'::jsonb,          true),
  ('waiting_heavy',      'Attente (bâchée/fourgonnette/camion)','driver_commissionable', 500,  0,     0, true,  '[]'::jsonb,          true),
  ('handling',           'Manutention (aide au chargement)',   'driver_commissionable', 2000,  0,     0, true,  '[]'::jsonb,          true),
  ('night',              'Course de nuit (22 h – 6 h)',        'driver_commissionable',    0, 20,     0, false, '[]'::jsonb,          true),
  ('priority',           'Frais de priorité',                  'driver_100pct',            0,  0,     0, false, '[500,1000,2000]'::jsonb, true),
  ('cod_fee',            'Frais d''encaissement vendeur (COD)','platform_100pct',        200,  1, 20000, false, '[]'::jsonb,          true),
  ('client_service_fee', 'Frais de service client',            'platform_100pct',          0,  0,     0, false, '[]'::jsonb,          false)
on conflict (code) do nothing;

insert into public.commission_rules (vehicle_code, commission_type, value, active) values
  ('moto',         'percent', 15, true),
  ('tricycle',     'percent', 15, true),
  ('voiture',      'percent', 15, true),
  ('bachee',       'percent', 12, true),
  ('fourgonnette', 'percent', 12, true),
  ('camion',       'percent', 10, true)
on conflict (vehicle_code) do update set
  commission_type = excluded.commission_type,
  value = excluded.value,
  active = excluded.active;

-- Synchroniser également la table historique public.pricing pour compatibilité
insert into public.pricing (
  vehicle_type, base_fcfa, included_km, per_km_fcfa, rounding_step_fcfa,
  extra_stop_fcfa, commission_pct, night_multiplier, night_start_hour, night_end_hour, cod_fee_fcfa, active
) values
  ('moto',          1000, 3, 200, 50, 300, 15.00, 1.20, 22, 6, 200, true),
  ('tricycle',      2500, 3, 250, 50, 300, 15.00, 1.20, 22, 6, 200, true),
  ('voiture',       2500, 3, 250, 50, 300, 15.00, 1.20, 22, 6, 200, true),
  ('bachee',        8000, 5, 500, 50, 300, 12.00, 1.20, 22, 6, 200, true),
  ('fourgonnette', 10000, 5, 600, 50, 300, 12.00, 1.20, 22, 6, 200, true),
  ('camion',       25000, 5, 900, 50, 300, 10.00, 1.20, 22, 6, 200, true)
on conflict (vehicle_type) do update set
  base_fcfa = excluded.base_fcfa,
  included_km = excluded.included_km,
  per_km_fcfa = excluded.per_km_fcfa,
  rounding_step_fcfa = excluded.rounding_step_fcfa,
  extra_stop_fcfa = excluded.extra_stop_fcfa,
  commission_pct = excluded.commission_pct,
  night_multiplier = excluded.night_multiplier,
  night_start_hour = excluded.night_start_hour,
  night_end_hour = excluded.night_end_hour,
  cod_fee_fcfa = excluded.cod_fee_fcfa,
  active = excluded.active;

-- ============================================================================
-- 5) FONCTION SERVEUR CENTRALE : compute_quote(...)
-- ============================================================================

create or replace function public.compute_quote(
  p_vehicle_code text,
  p_distance_m integer,
  p_options jsonb default '{}'::jsonb,
  p_at timestamptz default null,
  p_driver_id uuid default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_veh public.vehicle_types%rowtype;
  v_comm public.commission_rules%rowtype;
  v_promo public.commission_promotions%rowtype;
  v_promo_applied boolean := false;
  v_driver_completed integer := 0;

  -- Paramètres globaux lus depuis pricing_settings
  v_rounding_step integer := 50;
  v_long_threshold_km numeric := 20;
  v_long_discount_pct numeric := 20;
  v_night_start integer := 22;
  v_night_end integer := 6;
  v_night_pct numeric := 20;
  v_wait_free_min integer := 10;
  v_wait_step_min integer := 5;

  -- Suppléments lus depuis surcharges
  v_extra_stop_unit bigint := 300;
  v_handling_unit bigint := 2000;
  v_cod_base bigint := 200;
  v_cod_threshold bigint := 20000;
  v_cod_pct numeric := 1;
  v_cod_active boolean := true;
  v_service_fee_active boolean := false;
  v_service_fee_fixed bigint := 0;
  v_service_fee_pct numeric := 0;

  -- Options d'entrée
  v_extra_stops integer := 0;
  v_waiting_min integer := 0;
  v_handling_helpers integer := 0;
  v_priority_fcfa bigint := 0;
  v_cod_amount bigint := 0;
  v_round_trip boolean := false;

  -- Calcul intermédiaire
  v_distance_km numeric(10, 1);
  v_std_km numeric(10, 1);
  v_long_km numeric(10, 1);
  v_std_distance_fcfa numeric;
  v_long_distance_fcfa numeric;
  v_raw_course_fcfa bigint;
  v_course_price_fcfa bigint;
  v_extra_stops_fcfa bigint;
  v_billable_wait_min integer;
  v_waiting_tranches integer;
  v_waiting_fcfa bigint;
  v_handling_fcfa bigint;
  v_round_trip_fcfa bigint;
  v_hour integer;
  v_is_night boolean := false;
  v_night_surcharge_fcfa bigint := 0;

  v_raw_commissionable bigint;
  v_cod_fee_fcfa bigint := 0;
  v_client_service_fee_fcfa bigint := 0;
  v_raw_client_total bigint;
  v_total_client_fcfa bigint;
  v_rounding_delta bigint;
  v_commissionable_fcfa bigint;

  v_effective_comm_type text := 'percent';
  v_effective_comm_value numeric := 15;
  v_commission_fcfa bigint := 0;
  v_driver_earning_fcfa bigint := 0;
  v_platform_revenue_fcfa bigint := 0;
  v_eval_at timestamptz := coalesce(p_at, now());
begin
  if p_distance_m is null or p_distance_m < 0 then
    raise exception 'Distance invalide : % m', p_distance_m;
  end if;

  select * into v_veh from public.vehicle_types where code = p_vehicle_code;
  if not found then
    raise exception 'Type de véhicule inconnu : %', p_vehicle_code;
  end if;

  select * into v_comm from public.commission_rules where vehicle_code = p_vehicle_code;
  if found then
    v_effective_comm_type := v_comm.commission_type;
    v_effective_comm_value := v_comm.value;
  end if;

  -- Lecture dynamique de pricing_settings
  select coalesce((select (value)::text::integer from public.pricing_settings where key = 'rounding_step_fcfa'), 50),
         coalesce((select (value)::text::numeric from public.pricing_settings where key = 'long_distance_threshold_km'), 20),
         coalesce((select (value)::text::numeric from public.pricing_settings where key = 'long_distance_discount_pct'), 20),
         coalesce((select (value)::text::integer from public.pricing_settings where key = 'night_start_hour'), 22),
         coalesce((select (value)::text::integer from public.pricing_settings where key = 'night_end_hour'), 6),
         coalesce((select (value)::text::numeric from public.pricing_settings where key = 'night_surcharge_pct'), 20),
         coalesce((select (value)::text::integer from public.pricing_settings where key = 'waiting_free_minutes'), 10),
         coalesce((select (value)::text::integer from public.pricing_settings where key = 'waiting_step_minutes'), 5)
    into v_rounding_step, v_long_threshold_km, v_long_discount_pct,
         v_night_start, v_night_end, v_night_pct, v_wait_free_min, v_wait_step_min;

  -- Lecture dynamique de surcharges
  select coalesce(amount_fcfa, 300) into v_extra_stop_unit
    from public.surcharges where code = 'extra_stop' and active = true;
  v_extra_stop_unit := coalesce(v_extra_stop_unit, 0);

  select coalesce(amount_fcfa, 2000) into v_handling_unit
    from public.surcharges where code = 'handling' and active = true;
  v_handling_unit := coalesce(v_handling_unit, 0);

  select coalesce(percent_rate, v_night_pct) into v_night_pct
    from public.surcharges where code = 'night' and active = true;
  v_night_pct := coalesce(v_night_pct, 0);

  select active, amount_fcfa, threshold_fcfa, percent_rate
    into v_cod_active, v_cod_base, v_cod_threshold, v_cod_pct
    from public.surcharges where code = 'cod_fee';

  select active, amount_fcfa, percent_rate
    into v_service_fee_active, v_service_fee_fixed, v_service_fee_pct
    from public.surcharges where code = 'client_service_fee';

  -- Extraction & validation des options
  v_extra_stops := coalesce((p_options->>'extraStops')::integer, 0);
  v_waiting_min := coalesce((p_options->>'waitingMinutes')::integer, 0);
  v_handling_helpers := coalesce(
    (p_options->>'handlingHelpers')::integer,
    case when coalesce((p_options->>'loadingHelp')::boolean, false) then 1 else 0 end
  );
  v_priority_fcfa := coalesce(
    (p_options->>'priorityFeeFcfa')::bigint,
    (p_options->>'driverBoostFcfa')::bigint,
    0
  );
  v_cod_amount := coalesce((p_options->>'codAmountFcfa')::bigint, 0);
  v_round_trip := coalesce((p_options->>'roundTrip')::boolean, false);

  if v_extra_stops < 0 or v_waiting_min < 0 or v_handling_helpers < 0 or v_priority_fcfa < 0 or v_cod_amount < 0 then
    raise exception 'Options de devis négatives interdites.';
  end if;

  -- 1. Prix de la course (km arrondis au dixième, réduction longue distance > 20 km)
  v_distance_km := round(p_distance_m::numeric / 100.0) / 10.0;
  v_std_km := greatest(0, least(v_distance_km, v_long_threshold_km) - v_veh.included_km);
  v_long_km := greatest(0, v_distance_km - greatest(v_long_threshold_km, v_veh.included_km));

  v_std_distance_fcfa := v_std_km * v_veh.price_per_km_fcfa;
  v_long_distance_fcfa := v_long_km * v_veh.price_per_km_fcfa * (1.0 - (v_long_discount_pct / 100.0));
  v_raw_course_fcfa := round(v_veh.base_price_fcfa::numeric + v_std_distance_fcfa + v_long_distance_fcfa)::bigint;
  v_course_price_fcfa := greatest(v_raw_course_fcfa, v_veh.min_price_fcfa);

  -- 2. Suppléments soumis à commission
  v_extra_stops_fcfa := v_extra_stops * v_extra_stop_unit;

  v_billable_wait_min := greatest(0, v_waiting_min - v_wait_free_min);
  v_waiting_tranches := case
    when v_billable_wait_min > 0 then ceil(v_billable_wait_min::numeric / greatest(1, v_wait_step_min))::integer
    else 0
  end;
  v_waiting_fcfa := v_waiting_tranches * v_veh.waiting_fee_per_5min_fcfa;

  -- Manutention autorisée uniquement pour véhicules lourds (bâchée / fourgonnette / camion)
  v_handling_fcfa := case
    when v_veh.is_heavy and v_handling_helpers > 0 then v_handling_helpers * v_handling_unit
    else 0
  end;

  v_round_trip_fcfa := case
    when v_round_trip then round(v_course_price_fcfa::numeric * 0.60)::bigint
    else 0
  end;

  -- Majoration de nuit (22 h – 6 h Abidjan UTC+0) sur le prix de la course
  if p_at is not null then
    v_hour := extract(hour from (p_at at time zone 'UTC'))::integer;
    if v_night_start > v_night_end then
      v_is_night := (v_hour >= v_night_start or v_hour < v_night_end);
    else
      v_is_night := (v_hour >= v_night_start and v_hour < v_night_end);
    end if;
  end if;

  v_night_surcharge_fcfa := case
    when v_is_night and v_night_pct > 0 then round(v_course_price_fcfa::numeric * (v_night_pct / 100.0))::bigint
    else 0
  end;

  v_raw_commissionable := v_course_price_fcfa
    + v_extra_stops_fcfa
    + v_waiting_fcfa
    + v_handling_fcfa
    + v_round_trip_fcfa
    + v_night_surcharge_fcfa;

  -- 3. Suppléments hors commission
  if coalesce(v_cod_active, false) and v_cod_amount > 0 then
    v_cod_fee_fcfa := coalesce(v_cod_base, 200)
      + round(greatest(0, v_cod_amount - coalesce(v_cod_threshold, 20000))::numeric * (coalesce(v_cod_pct, 1) / 100.0))::bigint;
  end if;

  if coalesce(v_service_fee_active, false) then
    v_client_service_fee_fcfa := coalesce(v_service_fee_fixed, 0)
      + round(v_raw_commissionable::numeric * (coalesce(v_service_fee_pct, 0) / 100.0))::bigint;
  end if;

  -- 4. Arrondi au multiple de 50 FCFA supérieur sur le prix client final
  v_raw_client_total := v_raw_commissionable + v_priority_fcfa + v_cod_fee_fcfa + v_client_service_fee_fcfa;
  v_rounding_step := greatest(1, v_rounding_step);
  v_total_client_fcfa := (ceil(v_raw_client_total::numeric / v_rounding_step) * v_rounding_step)::bigint;
  v_rounding_delta := v_total_client_fcfa - v_raw_client_total;
  v_commissionable_fcfa := v_raw_commissionable + v_rounding_delta;

  -- 5. Vérification des promotions de commission actives
  if p_driver_id is not null then
    select count(*)::integer into v_driver_completed
    from public.orders
    where driver_id = p_driver_id and status = 'livre';
  end if;

  select * into v_promo
  from public.commission_promotions
  where active = true
    and starts_at <= v_eval_at
    and ends_at >= v_eval_at
    and (vehicle_code is null or vehicle_code = p_vehicle_code)
    and (
      first_n_orders is null
      or (p_driver_id is not null and v_driver_completed < first_n_orders)
    )
  order by
    case when vehicle_code = p_vehicle_code then 0 else 1 end,
    value asc
  limit 1;

  if found then
    v_promo_applied := true;
    v_effective_comm_type := v_promo.commission_type;
    v_effective_comm_value := v_promo.value;
  end if;

  -- 6. Commission plateforme (arrondie au franc inférieur) & répartition finale
  if v_effective_comm_type = 'fixed' then
    v_commission_fcfa := least(v_commissionable_fcfa, floor(v_effective_comm_value)::bigint);
  else
    v_commission_fcfa := floor((v_commissionable_fcfa::numeric * least(15.0, v_effective_comm_value)) / 100.0)::bigint;
  end if;

  v_driver_earning_fcfa := v_commissionable_fcfa - v_commission_fcfa + v_priority_fcfa;
  v_platform_revenue_fcfa := v_commission_fcfa + v_cod_fee_fcfa + v_client_service_fee_fcfa;

  return jsonb_build_object(
    'vehicleType', p_vehicle_code,
    'vehicleCode', p_vehicle_code,
    'vehicleName', v_veh.name,
    'isHeavy', v_veh.is_heavy,
    'distanceMeters', p_distance_m,
    'distanceKm', v_distance_km,
    'billedKm', v_distance_km,
    'includedKm', v_veh.included_km,
    'standardExtraKm', v_std_km,
    'longDistanceKm', v_long_km,
    'extraKm', v_std_km + v_long_km,
    'baseFcfa', v_veh.base_price_fcfa,
    'distanceFcfa', round(v_std_distance_fcfa + v_long_distance_fcfa)::bigint,
    'coursePriceFcfa', v_course_price_fcfa,
    'extraStopsCount', v_extra_stops,
    'extraStopsFcfa', v_extra_stops_fcfa,
    'waitingMinutes', v_waiting_min,
    'waitingFcfa', v_waiting_fcfa,
    'handlingHelpers', case when v_veh.is_heavy then v_handling_helpers else 0 end,
    'handlingFcfa', v_handling_fcfa,
    'roundTripFcfa', v_round_trip_fcfa,
    'optionsFcfa', v_waiting_fcfa + v_handling_fcfa + v_round_trip_fcfa,
    'isNight', v_is_night,
    'nightMultiplier', case when v_is_night then 1.0 + (v_night_pct / 100.0) else 1.0 end,
    'nightSurchargeFcfa', v_night_surcharge_fcfa,
    'subtotalFcfa', v_raw_commissionable,
    'roundingAdjustmentFcfa', v_rounding_delta,
    'commissionableFcfa', v_commissionable_fcfa,
    'priorityFeeFcfa', v_priority_fcfa,
    'driverBoostFcfa', v_priority_fcfa,
    'codAmountFcfa', v_cod_amount,
    'codFeeFcfa', v_cod_fee_fcfa,
    'clientServiceFeeFcfa', v_client_service_fee_fcfa,
    'serviceTotalFcfa', v_commissionable_fcfa,
    'totalFcfa', v_total_client_fcfa,
    'commissionType', v_effective_comm_type,
    'commissionPct', case when v_effective_comm_type = 'percent' then v_effective_comm_value else 0 end,
    'commissionRuleValue', v_effective_comm_value,
    'commissionPromotionId', case when v_promo_applied then v_promo.id else null end,
    'commissionPromotionName', case when v_promo_applied then v_promo.name else null end,
    'commissionFcfa', v_commission_fcfa,
    'driverEarningFcfa', v_driver_earning_fcfa,
    'platformRevenueFcfa', v_platform_revenue_fcfa,
    'cancelFeeFcfa', v_veh.cancel_fee_fcfa
  );
end;
$$;

-- Délégation transparente de compute_price vers compute_quote (compatibilité ascendante)
create or replace function public.compute_price(
  p_vehicle public.vehicle_type,
  p_distance_m integer,
  p_options jsonb default '{}'::jsonb,
  p_at timestamptz default null
)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.compute_quote(p_vehicle::text, p_distance_m, p_options, p_at, null);
$$;

-- ============================================================================
-- 6) MISE À JOUR create_order_atomic (enregistre le snapshot price_breakdown figé)
-- ============================================================================

create or replace function public.create_order_atomic(
  p_vehicle public.vehicle_type,
  p_distance_m integer,
  p_duration_s integer,
  p_stops jsonb,
  p_payment_method public.payment_method default 'especes',
  p_payer public.payer default 'expediteur',
  p_category text default 'Colis',
  p_note text default null,
  p_options jsonb default '{}'::jsonb,
  p_scheduled_at timestamptz default null,
  p_client_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_client_id uuid;
  v_rule_active boolean;
  v_quote jsonb;
  v_pin text;
  v_rand_bytes bytea;
  v_order public.orders%rowtype;
  v_stop jsonb;
  v_seq integer := 0;
  v_prev_point extensions.geography := null;
  v_curr_point extensions.geography;
  v_geodesic_total_m double precision := 0;
  v_effective_distance_m integer;
  v_effective_options jsonb;
begin
  v_client_id := coalesce(
    case when public.is_admin() and p_client_id is not null then p_client_id else null end,
    auth.uid()
  );
  if v_client_id is null then
    raise exception 'Authentification requise pour commander.';
  end if;

  if jsonb_typeof(p_stops) <> 'array' or jsonb_array_length(p_stops) < 2 or jsonb_array_length(p_stops) > 5 then
    raise exception 'Entre 2 et 5 arrêts sont requis pour créer une commande.';
  end if;

  select active into v_rule_active from public.vehicle_types where code = p_vehicle::text;
  if not coalesce(v_rule_active, false) then
    raise exception 'Ce type de véhicule n''est pas actif pour la commande.';
  end if;

  for v_stop in select * from jsonb_array_elements(p_stops) loop
    v_curr_point := extensions.ST_SetSRID(
      extensions.ST_MakePoint(
        coalesce((v_stop->>'lng')::double precision, (v_stop->'point'->>'lng')::double precision),
        coalesce((v_stop->>'lat')::double precision, (v_stop->'point'->>'lat')::double precision)
      ),
      4326
    )::extensions.geography;
    if v_prev_point is not null then
      v_geodesic_total_m := v_geodesic_total_m + extensions.ST_Distance(v_prev_point, v_curr_point);
    end if;
    v_prev_point := v_curr_point;
  end loop;

  v_effective_distance_m := greatest(
    coalesce(p_distance_m, 0),
    ceil(v_geodesic_total_m * 1.15)::integer,
    500
  );

  v_effective_options := coalesce(p_options, '{}'::jsonb)
    || jsonb_build_object('extraStops', greatest(coalesce((p_options->>'extraStops')::integer, 0), jsonb_array_length(p_stops) - 2));

  v_quote := public.compute_quote(p_vehicle::text, v_effective_distance_m, v_effective_options, coalesce(p_scheduled_at, now()), null);

  v_rand_bytes := extensions.gen_random_bytes(2);
  v_pin := lpad(
    (1000 + ((get_byte(v_rand_bytes, 0) * 256 + get_byte(v_rand_bytes, 1)) % 9000))::text,
    4,
    '0'
  );

  insert into public.orders (
    client_id,
    vehicle_type,
    vehicle_code,
    status,
    distance_m,
    duration_s,
    price_fcfa,
    price_breakdown,
    options,
    options_fcfa,
    commission_fcfa,
    driver_earning_fcfa,
    tip_fcfa,
    priority_fee_fcfa,
    cod_amount_fcfa,
    cod_fee_fcfa,
    service_fee_fcfa,
    platform_revenue_fcfa,
    payment_method,
    payer,
    category,
    note,
    delivery_code_hash,
    scheduled_at
  ) values (
    v_client_id,
    p_vehicle,
    p_vehicle::text,
    'en_attente',
    v_effective_distance_m,
    greatest(60, coalesce(p_duration_s, 600)),
    (v_quote->>'totalFcfa')::bigint,
    v_quote,
    v_effective_options,
    (v_quote->>'optionsFcfa')::bigint + (v_quote->>'extraStopsFcfa')::bigint,
    (v_quote->>'commissionFcfa')::bigint,
    (v_quote->>'driverEarningFcfa')::bigint,
    (v_quote->>'priorityFeeFcfa')::bigint,
    (v_quote->>'priorityFeeFcfa')::bigint,
    coalesce((v_effective_options->>'codAmountFcfa')::bigint, 0),
    (v_quote->>'codFeeFcfa')::bigint,
    (v_quote->>'clientServiceFeeFcfa')::bigint,
    (v_quote->>'platformRevenueFcfa')::bigint,
    p_payment_method,
    p_payer,
    coalesce(nullif(trim(p_category), ''), 'Colis'),
    nullif(trim(coalesce(p_note, '')), ''),
    extensions.crypt(v_pin, extensions.gen_salt('bf')),
    p_scheduled_at
  )
  returning * into v_order;

  for v_stop in select * from jsonb_array_elements(p_stops) loop
    v_seq := v_seq + 1;
    insert into public.order_stops (
      order_id, seq, kind, commune, point, landmark_text, address_text, contact_name, contact_phone
    ) values (
      v_order.id,
      v_seq,
      case when v_seq = 1 then 'pickup'::public.stop_kind else 'dropoff'::public.stop_kind end,
      coalesce(v_stop->>'commune', 'Abidjan'),
      extensions.ST_SetSRID(
        extensions.ST_MakePoint(
          coalesce((v_stop->>'lng')::double precision, (v_stop->'point'->>'lng')::double precision),
          coalesce((v_stop->>'lat')::double precision, (v_stop->'point'->>'lat')::double precision)
        ),
        4326
      )::extensions.geography,
      v_stop->>'landmarkText',
      v_stop->>'addressText',
      v_stop->>'contactName',
      v_stop->>'contactPhone'
    );
  end loop;

  insert into public.order_events (order_id, status, actor_id, actor_role, note)
  values (
    v_order.id,
    'en_attente',
    v_client_id,
    coalesce(public.current_user_role(), 'client'),
    'Commande créée avec devis figé et diffusée aux livreurs proches'
  );

  return jsonb_build_object(
    'id', v_order.id,
    'order_id', v_order.id,
    'public_ref', v_order.public_ref,
    'tracking_token', v_order.tracking_token,
    'price_fcfa', v_order.price_fcfa,
    'price_breakdown', v_order.price_breakdown,
    'delivery_code', v_pin
  );
end;
$$;

-- ============================================================================
-- 7) FINALISATION DE COURSE : finalize_order_price(order_id, waiting, added_stops)
-- ============================================================================

create or replace function public.finalize_order_price(
  p_order_id uuid,
  p_waiting_minutes integer default 0,
  p_added_stops integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_actor_role public.user_role;
  v_merged_options jsonb;
  v_final_quote jsonb;
  v_min_wallet_balance bigint := -2000;
  v_cod_delay_days integer := 1;
  v_wallet public.driver_wallets%rowtype;
  v_delta bigint;
  v_new_balance bigint;
  v_new_cod_debt bigint;
  v_cod_amount bigint;
  v_cod_fee bigint;
  v_seller_net bigint;
  v_idem_key text;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Commande introuvable.';
  end if;

  if current_user not in ('postgres', 'supabase_admin', 'service_role') then
    v_actor_role := public.current_user_role();
    if v_actor_role is null then
      raise exception 'Authentification requise.';
    end if;
    if v_actor_role <> 'admin' and v_order.driver_id is distinct from auth.uid() then
      raise exception 'Seul le livreur assigné ou un administrateur peut finaliser cette course.';
    end if;
  end if;

  if v_order.driver_id is null then
    raise exception 'Aucun livreur assigné à cette commande.';
  end if;

  select coalesce((select (value)::text::bigint from public.pricing_settings where key = 'min_wallet_balance_fcfa'), -2000),
         coalesce((select (value)::text::integer from public.pricing_settings where key = 'cod_payout_delay_days'), 1)
    into v_min_wallet_balance, v_cod_delay_days;

  v_merged_options := coalesce(v_order.options, '{}'::jsonb)
    || jsonb_build_object(
      'waitingMinutes', greatest(0, coalesce(p_waiting_minutes, v_order.waiting_minutes, 0)),
      'extraStops', greatest(0, coalesce((v_order.options->>'extraStops')::integer, 0) + greatest(0, coalesce(p_added_stops, 0)))
    );

  v_final_quote := public.compute_quote(
    coalesce(v_order.vehicle_code, v_order.vehicle_type::text),
    v_order.distance_m,
    v_merged_options,
    coalesce(v_order.scheduled_at, v_order.created_at),
    v_order.driver_id
  );

  update public.orders
  set
    waiting_minutes = greatest(0, coalesce(p_waiting_minutes, waiting_minutes)),
    added_stops_count = greatest(0, coalesce(p_added_stops, added_stops_count)),
    price_fcfa = (v_final_quote->>'totalFcfa')::bigint,
    price_breakdown = v_final_quote,
    options = v_merged_options,
    options_fcfa = (v_final_quote->>'optionsFcfa')::bigint + (v_final_quote->>'extraStopsFcfa')::bigint,
    commission_fcfa = (v_final_quote->>'commissionFcfa')::bigint,
    driver_earning_fcfa = (v_final_quote->>'driverEarningFcfa')::bigint,
    priority_fee_fcfa = (v_final_quote->>'priorityFeeFcfa')::bigint,
    cod_fee_fcfa = (v_final_quote->>'codFeeFcfa')::bigint,
    service_fee_fcfa = (v_final_quote->>'clientServiceFeeFcfa')::bigint,
    platform_revenue_fcfa = (v_final_quote->>'platformRevenueFcfa')::bigint
  where id = v_order.id
  returning * into v_order;

  -- Initialisation / verrouillage du portefeuille livreur
  insert into public.driver_wallets (driver_id, balance_fcfa, cod_debt_fcfa)
  values (v_order.driver_id, 0, 0)
  on conflict (driver_id) do nothing;

  select * into v_wallet from public.driver_wallets where driver_id = v_order.driver_id for update;

  -- Passage idempotent de l'écriture portefeuille (espèces vs paiement en ligne)
  v_idem_key := 'finalize:' || v_order.id::text;
  if not exists (select 1 from public.wallet_transactions where idempotency_key = v_idem_key) then
    if v_order.payment_method = 'especes' then
      v_delta := -v_order.commission_fcfa;
    else
      v_delta := v_order.driver_earning_fcfa;
    end if;

    v_new_balance := v_wallet.balance_fcfa + v_delta;
    v_cod_amount := coalesce(v_order.cod_amount_fcfa, 0);
    v_new_cod_debt := v_wallet.cod_debt_fcfa + v_cod_amount;

    update public.driver_wallets
    set
      balance_fcfa = v_new_balance,
      cod_debt_fcfa = v_new_cod_debt,
      blocked_for_dispatch = (v_new_balance < v_min_wallet_balance)
    where driver_id = v_order.driver_id;

    if v_delta <> 0 then
      insert into public.wallet_transactions (
        driver_id, order_id, kind, amount_fcfa, balance_after_fcfa, idempotency_key, memo
      ) values (
        v_order.driver_id,
        v_order.id,
        case when v_order.payment_method = 'especes' then 'cash_commission' else 'order_earning' end,
        v_delta,
        v_new_balance,
        v_idem_key,
        case when v_order.payment_method = 'especes'
          then 'Commission espèces course ' || v_order.public_ref
          else 'Gain net course prépayée ' || v_order.public_ref
        end
      );
    end if;

    if v_cod_amount > 0 then
      v_cod_fee := coalesce(v_order.cod_fee_fcfa, 0);
      v_seller_net := greatest(0, v_cod_amount - v_cod_fee);

      insert into public.cod_collections (
        order_id, driver_id, seller_id, collected_amount_fcfa, cod_fee_fcfa, seller_net_fcfa, status, due_payout_at
      ) values (
        v_order.id,
        v_order.driver_id,
        v_order.client_id,
        v_cod_amount,
        v_cod_fee,
        v_seller_net,
        'encaisse',
        now() + make_interval(days => greatest(0, v_cod_delay_days))
      )
      on conflict (order_id) do update set
        collected_amount_fcfa = excluded.collected_amount_fcfa,
        cod_fee_fcfa = excluded.cod_fee_fcfa,
        seller_net_fcfa = excluded.seller_net_fcfa,
        status = 'encaisse',
        due_payout_at = excluded.due_payout_at;

      insert into public.wallet_transactions (
        driver_id, order_id, kind, amount_fcfa, balance_after_fcfa, idempotency_key, memo
      ) values (
        v_order.driver_id,
        v_order.id,
        'cod_debt',
        -v_cod_amount,
        v_new_balance,
        'finalize:cod:' || v_order.id::text,
        'Encaissement vendeur (COD) course ' || v_order.public_ref
      )
      on conflict (idempotency_key) do nothing;
    end if;
  end if;

  return jsonb_build_object(
    'orderId', v_order.id,
    'publicRef', v_order.public_ref,
    'priceFcfa', v_order.price_fcfa,
    'priceBreakdown', v_final_quote,
    'driverWalletBlocked', (select blocked_for_dispatch from public.driver_wallets where driver_id = v_order.driver_id)
  );
end;
$$;

-- ============================================================================
-- 8) ANNULATIONS MISES À JOUR (gratuit avant acceptation, 300 F / 1 000 F après,
--    compteur annulations livreur + suspension automatique)
-- ============================================================================

create or replace function public.cancel_order_v2(
  p_order_id uuid,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_actor_role public.user_role;
  v_cancel_fee bigint := 0;
  v_max_cancels integer := 3;
  v_next_cancel_count integer := 0;
  v_driver_suspended boolean := false;
  v_wallet public.driver_wallets%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Commande introuvable.';
  end if;

  if v_order.status in ('colis_recupere', 'en_route', 'livre', 'annule', 'echec') then
    raise exception 'Impossible d''annuler une course au statut %.', v_order.status;
  end if;

  v_actor_role := coalesce(public.current_user_role(), 'admin');
  if v_actor_role = 'client' and v_order.client_id is distinct from auth.uid() then
    raise exception 'Action interdite sur une autre commande.';
  end if;
  if v_actor_role = 'livreur' and v_order.driver_id is distinct from auth.uid() then
    raise exception 'Action interdite sur une autre commande.';
  end if;

  if v_actor_role = 'livreur' then
    -- Annulation par le livreur : 0 F pour le client + compteur d'annulations + suspension auto
    v_cancel_fee := 0;
    select coalesce((select (value)::text::integer from public.pricing_settings where key = 'max_driver_cancels_before_suspend'), 3)
      into v_max_cancels;

    update public.drivers
    set cancel_count = cancel_count + 1
    where id = v_order.driver_id
    returning cancel_count into v_next_cancel_count;

    if v_next_cancel_count >= v_max_cancels then
      update public.drivers
      set status = 'suspendu', is_online = false
      where id = v_order.driver_id;
      v_driver_suspended := true;
    end if;
  elsif v_order.driver_id is not null and v_order.status in ('livreur_trouve', 'arrive_ramassage') then
    -- Annulation par le client après acceptation : frais reversés 100 % au livreur
    select coalesce(cancel_fee_fcfa, 300) into v_cancel_fee
    from public.vehicle_types
    where code = coalesce(v_order.vehicle_code, v_order.vehicle_type::text);
    v_cancel_fee := coalesce(v_cancel_fee, 300);

    insert into public.driver_wallets (driver_id, balance_fcfa, cod_debt_fcfa)
    values (v_order.driver_id, 0, 0)
    on conflict (driver_id) do nothing;

    select * into v_wallet from public.driver_wallets where driver_id = v_order.driver_id for update;

    update public.driver_wallets
    set balance_fcfa = balance_fcfa + v_cancel_fee
    where driver_id = v_order.driver_id;

    insert into public.wallet_transactions (
      driver_id, order_id, kind, amount_fcfa, balance_after_fcfa, idempotency_key, memo
    ) values (
      v_order.driver_id,
      v_order.id,
      'cancel_compensation',
      v_cancel_fee,
      v_wallet.balance_fcfa + v_cancel_fee,
      'cancel:' || v_order.id::text,
      'Indemnité d''annulation course ' || v_order.public_ref
    )
    on conflict (idempotency_key) do nothing;
  end if;

  update public.orders
  set
    status = 'annule',
    cancel_fee_fcfa = v_cancel_fee,
    cancel_reason = coalesce(nullif(trim(p_reason), ''), 'Annulation par ' || v_actor_role::text)
  where id = v_order.id;

  insert into public.order_events (order_id, status, actor_id, actor_role, note)
  values (
    v_order.id,
    'annule',
    auth.uid(),
    v_actor_role,
    case
      when v_cancel_fee > 0 then 'Course annulée après acceptation · indemnité livreur ' || v_cancel_fee || ' FCFA'
      else 'Course annulée sans frais'
    end
  );

  return jsonb_build_object(
    'orderId', v_order.id,
    'status', 'annule',
    'cancelFeeFcfa', v_cancel_fee,
    'driverSuspended', v_driver_suspended
  );
end;
$$;

grant execute on function public.compute_quote(text, integer, jsonb, timestamptz, uuid) to anon, authenticated, service_role;
grant execute on function public.finalize_order_price(uuid, integer, integer) to authenticated, service_role;
grant execute on function public.cancel_order_v2(uuid, text) to authenticated, service_role;

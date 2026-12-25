-- 0023_pricing_v3_subscriptions_rain_insurance.sql
-- Extension additive du système de tarification & commissions Nomax :
-- 1. Abonnement journalier livreur (0 % commission 0 h – 23 h 59) + comparateur quotidien du soir
-- 2. Mode pluie par zone (+200 F moto & tricycle, 100 % livreur, 0 % commission)
-- 3. Assurance colis (1 %, min 200 F, obligatoire >= 100 000 F, 100 % plateforme) + règle colis de valeur (retour avant 20 h)
-- 4. Frais de retour expéditeur après 2 tentatives tracées (500 F léger / 2 000 F lourd, commission appliquée)
-- 5. Pourboire libre post-livraison (100 % livreur, 0 % commission)
-- Conserve la grille de lancement Abidjan active (0022).

-- ============================================================================
-- 1) EXTENSIONS DES TABLES EXISTANTES & NOUVELLES TABLES
-- ============================================================================

alter table public.vehicle_types
  add column if not exists daily_subscription_fcfa bigint not null default 1000 check (daily_subscription_fcfa >= 0),
  add column if not exists return_fee_fcfa bigint not null default 500 check (return_fee_fcfa >= 0);

update public.vehicle_types
set
  daily_subscription_fcfa = v.daily_sub,
  return_fee_fcfa = v.ret_fee
from (
  values
    ('moto',         1000::bigint,  500::bigint),
    ('tricycle',     1500::bigint,  500::bigint),
    ('voiture',      1500::bigint,  500::bigint),
    ('bachee',       3000::bigint, 2000::bigint),
    ('fourgonnette', 3000::bigint, 2000::bigint),
    ('camion',       5000::bigint, 2000::bigint)
) as v(code, daily_sub, ret_fee)
where public.vehicle_types.code = v.code;

alter table public.orders
  add column if not exists declared_value_fcfa bigint not null default 0 check (declared_value_fcfa >= 0),
  add column if not exists insurance_fee_fcfa bigint not null default 0 check (insurance_fee_fcfa >= 0),
  add column if not exists rain_bonus_fcfa bigint not null default 0 check (rain_bonus_fcfa >= 0),
  add column if not exists return_fee_fcfa bigint not null default 0 check (return_fee_fcfa >= 0),
  add column if not exists delivery_attempts_count integer not null default 0 check (delivery_attempts_count >= 0),
  add column if not exists delivery_attempt_logs jsonb not null default '[]'::jsonb,
  add column if not exists must_return_same_day boolean not null default false;

-- Autoriser les nouveaux types d'écritures dans wallet_transactions
alter table public.wallet_transactions
  drop constraint if exists wallet_transactions_kind_check;

alter table public.wallet_transactions
  add constraint wallet_transactions_kind_check check (
    kind in (
      'order_earning',
      'cash_commission',
      'priority_bonus',
      'rain_bonus',
      'tip',
      'daily_subscription',
      'cancel_compensation',
      'cod_debt',
      'cod_settlement',
      'recharge',
      'payout',
      'adjustment'
    )
  );

create table if not exists public.driver_subscriptions (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers(id) on delete cascade,
  vehicle_code text not null references public.vehicle_types(code) on delete restrict,
  subscription_date date not null,
  fee_fcfa bigint not null check (fee_fcfa >= 0),
  status text not null default 'active' check (status in ('active', 'expired')),
  created_at timestamptz not null default now(),
  unique (driver_id, subscription_date)
);

create index if not exists idx_driver_subscriptions_driver_date
  on public.driver_subscriptions (driver_id, subscription_date desc);

create table if not exists public.rain_mode_zones (
  commune text primary key,
  active boolean not null default false,
  bonus_fcfa bigint not null default 200 check (bonus_fcfa >= 0),
  updated_by uuid null references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_rain_mode_zones_updated_at on public.rain_mode_zones;
create trigger trg_rain_mode_zones_updated_at
  before update on public.rain_mode_zones
  for each row execute function public.set_updated_at();

-- RLS obligatoire sur les deux nouvelles tables
alter table public.driver_subscriptions enable row level security;
alter table public.rain_mode_zones enable row level security;

drop policy if exists driver_subscriptions_select on public.driver_subscriptions;
create policy driver_subscriptions_select on public.driver_subscriptions
  for select to authenticated
  using (driver_id = (select auth.uid()) or public.is_admin());

drop policy if exists rain_mode_zones_read_all on public.rain_mode_zones;
create policy rain_mode_zones_read_all on public.rain_mode_zones
  for select to anon, authenticated
  using (true);

drop policy if exists rain_mode_zones_admin_write on public.rain_mode_zones;
create policy rain_mode_zones_admin_write on public.rain_mode_zones
  for all to authenticated
  using (public.is_admin('super_admin') or public.is_admin('dispatch'))
  with check (public.is_admin('super_admin') or public.is_admin('dispatch'));

-- Mise à jour du trigger d'audit pour prendre en charge rain_mode_zones (colonne commune)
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
    v_row ->> 'commune',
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

drop trigger if exists trg_audit_rain_mode_zones on public.rain_mode_zones;
create trigger trg_audit_rain_mode_zones
  after insert or update or delete on public.rain_mode_zones
  for each row execute function public.log_pricing_change();

-- ============================================================================
-- 2) SEED DES 21 COMMUNES DU GRAND ABIDJAN, RÉGLAGES ET SUPPLÉMENTS V3
-- ============================================================================

insert into public.rain_mode_zones (commune, active, bonus_fcfa) values
  ('Abobo', false, 200),
  ('Adjamé', false, 200),
  ('Alépé', false, 200),
  ('Anyama', false, 200),
  ('Attécoubé', false, 200),
  ('Azaguié', false, 200),
  ('Bingerville', false, 200),
  ('Bonoua', false, 200),
  ('Brofodoumé', false, 200),
  ('Cocody', false, 200),
  ('Dabou', false, 200),
  ('Grand-Bassam', false, 200),
  ('Jacqueville', false, 200),
  ('Koumassi', false, 200),
  ('Marcory', false, 200),
  ('N''Dotré', false, 200),
  ('Plateau', false, 200),
  ('Port-Bouët', false, 200),
  ('Songon', false, 200),
  ('Treichville', false, 200),
  ('Yopougon', false, 200)
on conflict (commune) do nothing;

insert into public.pricing_settings (key, value, description) values
  ('daily_subscription_enabled', 'true'::jsonb, 'Autoriser le mode abonnement journalier (0 % commission) pour les livreurs'),
  ('insurance_mandatory_threshold_fcfa', '100000'::jsonb, 'Valeur déclarée à partir de laquelle l''assurance colis est obligatoire (FCFA)'),
  ('insurance_rate_pct', '1'::jsonb, 'Taux de l''assurance colis (% de la valeur déclarée)'),
  ('insurance_min_fcfa', '200'::jsonb, 'Montant minimum de l''assurance colis (FCFA)'),
  ('value_parcel_return_cutoff_hour', '20'::jsonb, 'Heure limite de retour obligatoire le jour même pour les colis de valeur'),
  ('rain_bonus_default_fcfa', '200'::jsonb, 'Bonus pluie par défaut pour moto et tricycle (FCFA, 100 % livreur)'),
  ('min_delivery_attempts_before_return', '2'::jsonb, 'Nombre minimum de tentatives d''appel tracées avant retour à l''expéditeur')
on conflict (key) do nothing;

insert into public.surcharges (
  code, label, recipient, amount_fcfa, percent_rate, threshold_fcfa, heavy_only, options_json, active
) values
  ('rain_bonus', 'Bonus pluie (moto & tricycle)',          'driver_100pct',         200, 0,      0, false, '[]'::jsonb, true),
  ('insurance',  'Assurance colis (1 %, min 200 F)',       'platform_100pct',       200, 1, 100000, false, '[]'::jsonb, true),
  ('return_fee', 'Frais de retour expéditeur (2 essais)',  'driver_commissionable', 500, 0,      0, false, '[]'::jsonb, true),
  ('tip',        'Pourboire après livraison',              'driver_100pct',           0, 0,      0, false, '[]'::jsonb, true)
on conflict (code) do nothing;

-- ============================================================================
-- 3) FONCTION CENTRALE MISE À JOUR : compute_quote(...)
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
  v_daily_sub_enabled boolean := true;
  v_ins_threshold bigint := 100000;
  v_ins_rate_pct numeric := 1;
  v_ins_min_fcfa bigint := 200;
  v_value_cutoff_hour integer := 20;
  v_rain_default_fcfa bigint := 200;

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
  v_rain_surcharge_active boolean := true;
  v_rain_surcharge_amount bigint := 200;
  v_ins_surcharge_active boolean := true;
  v_return_surcharge_active boolean := true;

  -- Options d'entrée
  v_extra_stops integer := 0;
  v_waiting_min integer := 0;
  v_handling_helpers integer := 0;
  v_priority_fcfa bigint := 0;
  v_cod_amount bigint := 0;
  v_round_trip boolean := false;
  v_declared_value bigint := 0;
  v_insurance_requested boolean := false;
  v_return_to_sender boolean := false;
  v_rain_opt boolean := null;
  v_pickup_commune text := null;
  v_dropoff_commune text := null;
  v_driver_sub_opt boolean := false;
  v_tip_fcfa bigint := 0;

  -- Zone pluie & abonnement
  v_zone_rain_bonus bigint := 0;
  v_rain_active boolean := false;
  v_rain_bonus_fcfa bigint := 0;
  v_insurance_mandatory boolean := false;
  v_insurance_applied boolean := false;
  v_insurance_fee_fcfa bigint := 0;
  v_return_fee_fcfa bigint := 0;
  v_has_daily_sub boolean := false;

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
  v_eval_date date;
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
         coalesce((select (value)::text::integer from public.pricing_settings where key = 'waiting_step_minutes'), 5),
         coalesce((select (value)::text::boolean from public.pricing_settings where key = 'daily_subscription_enabled'), true),
         coalesce((select (value)::text::bigint from public.pricing_settings where key = 'insurance_mandatory_threshold_fcfa'), 100000),
         coalesce((select (value)::text::numeric from public.pricing_settings where key = 'insurance_rate_pct'), 1),
         coalesce((select (value)::text::bigint from public.pricing_settings where key = 'insurance_min_fcfa'), 200),
         coalesce((select (value)::text::integer from public.pricing_settings where key = 'value_parcel_return_cutoff_hour'), 20),
         coalesce((select (value)::text::bigint from public.pricing_settings where key = 'rain_bonus_default_fcfa'), 200)
    into v_rounding_step, v_long_threshold_km, v_long_discount_pct,
         v_night_start, v_night_end, v_night_pct, v_wait_free_min, v_wait_step_min,
         v_daily_sub_enabled, v_ins_threshold, v_ins_rate_pct, v_ins_min_fcfa,
         v_value_cutoff_hour, v_rain_default_fcfa;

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

  select active, amount_fcfa
    into v_rain_surcharge_active, v_rain_surcharge_amount
    from public.surcharges where code = 'rain_bonus';

  select active, amount_fcfa, percent_rate, threshold_fcfa
    into v_ins_surcharge_active, v_ins_min_fcfa, v_ins_rate_pct, v_ins_threshold
    from public.surcharges where code = 'insurance';
  v_ins_min_fcfa := coalesce(v_ins_min_fcfa, 200);
  v_ins_rate_pct := coalesce(v_ins_rate_pct, 1);
  v_ins_threshold := coalesce(v_ins_threshold, 100000);

  select active into v_return_surcharge_active
    from public.surcharges where code = 'return_fee';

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
  v_declared_value := coalesce((p_options->>'declaredValueFcfa')::bigint, 0);
  v_insurance_requested := coalesce((p_options->>'insuranceSelected')::boolean, false);
  v_return_to_sender := coalesce((p_options->>'returnToSender')::boolean, false);
  if p_options ? 'rainMode' then
    v_rain_opt := (p_options->>'rainMode')::boolean;
  end if;
  v_pickup_commune := nullif(trim(coalesce(p_options->>'pickupCommune', '')), '');
  v_dropoff_commune := nullif(trim(coalesce(p_options->>'dropoffCommune', '')), '');
  v_driver_sub_opt := coalesce((p_options->>'driverSubscriptionActive')::boolean, false);
  v_tip_fcfa := coalesce((p_options->>'tipFcfa')::bigint, 0);

  if v_extra_stops < 0 or v_waiting_min < 0 or v_handling_helpers < 0
     or v_priority_fcfa < 0 or v_cod_amount < 0 or v_declared_value < 0 or v_tip_fcfa < 0 then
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

  v_handling_fcfa := case
    when v_veh.is_heavy and v_handling_helpers > 0 then v_handling_helpers * v_handling_unit
    else 0
  end;

  v_round_trip_fcfa := case
    when v_round_trip then round(v_course_price_fcfa::numeric * 0.60)::bigint
    else 0
  end;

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

  -- Frais de retour expéditeur (500 F léger / 2 000 F lourd) : soumis à commission
  v_return_fee_fcfa := case
    when v_return_to_sender and coalesce(v_return_surcharge_active, true) then v_veh.return_fee_fcfa
    else 0
  end;

  v_raw_commissionable := v_course_price_fcfa
    + v_extra_stops_fcfa
    + v_waiting_fcfa
    + v_handling_fcfa
    + v_round_trip_fcfa
    + v_night_surcharge_fcfa
    + v_return_fee_fcfa;

  -- 3. Suppléments hors commission
  -- 3a. Bonus pluie (moto & tricycle uniquement, 100 % livreur)
  if coalesce(v_rain_surcharge_active, true) and p_vehicle_code in ('moto', 'tricycle') then
    if v_rain_opt is not null then
      v_rain_active := v_rain_opt;
      if v_rain_active then
        v_rain_bonus_fcfa := coalesce(v_rain_surcharge_amount, v_rain_default_fcfa, 200);
      end if;
    elsif v_pickup_commune is not null or v_dropoff_commune is not null then
      select max(bonus_fcfa) into v_zone_rain_bonus
      from public.rain_mode_zones
      where active = true
        and (commune = v_pickup_commune or commune = v_dropoff_commune);
      if v_zone_rain_bonus is not null and v_zone_rain_bonus > 0 then
        v_rain_active := true;
        v_rain_bonus_fcfa := v_zone_rain_bonus;
      end if;
    end if;
  end if;

  -- 3b. Assurance colis (1 %, min 200 F ; obligatoire au-delà du seuil configurable ; 100 % plateforme)
  v_insurance_mandatory := (v_declared_value >= v_ins_threshold and v_declared_value > 0);
  v_insurance_applied := coalesce(v_ins_surcharge_active, true)
    and v_declared_value > 0
    and (v_insurance_requested or v_insurance_mandatory);
  if v_insurance_applied then
    v_insurance_fee_fcfa := greatest(
      v_ins_min_fcfa,
      round(v_declared_value::numeric * (v_ins_rate_pct / 100.0))::bigint
    );
  end if;

  -- 3c. Frais d'encaissement vendeur COD (100 % plateforme)
  if coalesce(v_cod_active, false) and v_cod_amount > 0 then
    v_cod_fee_fcfa := coalesce(v_cod_base, 200)
      + round(greatest(0, v_cod_amount - coalesce(v_cod_threshold, 20000))::numeric * (coalesce(v_cod_pct, 1) / 100.0))::bigint;
  end if;

  -- 3d. Frais de service client (100 % plateforme)
  if coalesce(v_service_fee_active, false) then
    v_client_service_fee_fcfa := coalesce(v_service_fee_fixed, 0)
      + round(v_raw_commissionable::numeric * (coalesce(v_service_fee_pct, 0) / 100.0))::bigint;
  end if;

  -- 4. Arrondi au multiple de 50 FCFA supérieur sur le prix client final
  v_raw_client_total := v_raw_commissionable
    + v_priority_fcfa
    + v_rain_bonus_fcfa
    + v_insurance_fee_fcfa
    + v_cod_fee_fcfa
    + v_client_service_fee_fcfa;
  v_rounding_step := greatest(1, v_rounding_step);
  v_total_client_fcfa := (ceil(v_raw_client_total::numeric / v_rounding_step) * v_rounding_step)::bigint;
  v_rounding_delta := v_total_client_fcfa - v_raw_client_total;
  v_commissionable_fcfa := v_raw_commissionable + v_rounding_delta;

  -- 5. Abonnement journalier livreur (0 % commission) vs Promotions vs Règle véhicule
  v_eval_date := (v_eval_at at time zone 'UTC')::date;

  if v_daily_sub_enabled then
    if v_driver_sub_opt then
      v_has_daily_sub := true;
    elsif p_driver_id is not null then
      select exists (
        select 1 from public.driver_subscriptions
        where driver_id = p_driver_id
          and subscription_date = v_eval_date
          and status = 'active'
      ) into v_has_daily_sub;
    end if;
  end if;

  if v_has_daily_sub then
    v_commission_fcfa := 0;
  else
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

    if v_effective_comm_type = 'fixed' then
      v_commission_fcfa := least(v_commissionable_fcfa, floor(v_effective_comm_value)::bigint);
    else
      v_commission_fcfa := floor((v_commissionable_fcfa::numeric * least(15.0, v_effective_comm_value)) / 100.0)::bigint;
    end if;
  end if;

  -- 6. Répartition finale (pourboire post-livraison ajouté au gain livreur s'il est présent)
  v_driver_earning_fcfa := v_commissionable_fcfa - v_commission_fcfa + v_priority_fcfa + v_rain_bonus_fcfa + v_tip_fcfa;
  v_platform_revenue_fcfa := v_commission_fcfa + v_cod_fee_fcfa + v_client_service_fee_fcfa + v_insurance_fee_fcfa;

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
    'returnFeeFcfa', v_return_fee_fcfa,
    'optionsFcfa', v_waiting_fcfa + v_handling_fcfa + v_round_trip_fcfa + v_return_fee_fcfa,
    'isNight', v_is_night,
    'nightMultiplier', case when v_is_night then 1.0 + (v_night_pct / 100.0) else 1.0 end,
    'nightSurchargeFcfa', v_night_surcharge_fcfa
  ) || jsonb_build_object(
    'rainModeActive', v_rain_active,
    'rainBonusFcfa', v_rain_bonus_fcfa,
    'declaredValueFcfa', v_declared_value,
    'insuranceMandatory', v_insurance_mandatory,
    'insuranceApplied', v_insurance_applied,
    'insuranceFeeFcfa', v_insurance_fee_fcfa,
    'mustReturnSameDay', v_insurance_mandatory,
    'valueReturnCutoffHour', v_value_cutoff_hour,
    'tipFcfa', v_tip_fcfa,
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
    'commissionMode', case when v_has_daily_sub then 'daily_subscription' else 'commission' end,
    'driverSubscriptionActive', v_has_daily_sub,
    'dailySubscriptionFeeFcfa', v_veh.daily_subscription_fcfa,
    'commissionType', v_effective_comm_type,
    'commissionPct', case when v_has_daily_sub then 0 when v_effective_comm_type = 'percent' then v_effective_comm_value else 0 end,
    'commissionRuleValue', case when v_has_daily_sub then 0 else v_effective_comm_value end,
    'commissionPromotionId', case when v_promo_applied and not v_has_daily_sub then v_promo.id else null end,
    'commissionPromotionName', case when v_promo_applied and not v_has_daily_sub then v_promo.name else null end,
    'commissionFcfa', v_commission_fcfa,
    'driverEarningFcfa', v_driver_earning_fcfa,
    'platformRevenueFcfa', v_platform_revenue_fcfa,
    'cancelFeeFcfa', v_veh.cancel_fee_fcfa
  );
end;
$$;

-- ============================================================================
-- 4) MISE À JOUR create_order_atomic (commune pluie + assurance + colis de valeur)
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
  v_first_commune text;
  v_last_commune text;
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

  v_first_commune := nullif(trim(coalesce(p_stops->0->>'commune', '')), '');
  v_last_commune := nullif(trim(coalesce(p_stops->(jsonb_array_length(p_stops) - 1)->>'commune', '')), '');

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
    || jsonb_build_object(
      'extraStops', greatest(coalesce((p_options->>'extraStops')::integer, 0), jsonb_array_length(p_stops) - 2),
      'pickupCommune', coalesce(nullif(p_options->>'pickupCommune', ''), v_first_commune),
      'dropoffCommune', coalesce(nullif(p_options->>'dropoffCommune', ''), v_last_commune)
    );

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
    rain_bonus_fcfa,
    declared_value_fcfa,
    insurance_fee_fcfa,
    return_fee_fcfa,
    must_return_same_day,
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
    0,
    (v_quote->>'priorityFeeFcfa')::bigint,
    (v_quote->>'rainBonusFcfa')::bigint,
    (v_quote->>'declaredValueFcfa')::bigint,
    (v_quote->>'insuranceFeeFcfa')::bigint,
    (v_quote->>'returnFeeFcfa')::bigint,
    coalesce((v_quote->>'mustReturnSameDay')::boolean, false),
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
-- 5) ABONNEMENT JOURNALIER LIVREUR + COMPARATEUR DU SOIR
-- ============================================================================

create or replace function public.activate_daily_subscription(
  p_driver_id uuid default null,
  p_date date default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_driver_id uuid;
  v_target_date date := coalesce(p_date, (now() at time zone 'UTC')::date);
  v_enabled boolean := true;
  v_driver public.drivers%rowtype;
  v_veh public.vehicle_types%rowtype;
  v_wallet public.driver_wallets%rowtype;
  v_sub public.driver_subscriptions%rowtype;
  v_new_balance bigint;
  v_idem_key text;
begin
  v_driver_id := coalesce(
    case when public.is_admin() and p_driver_id is not null then p_driver_id else null end,
    auth.uid()
  );
  if v_driver_id is null then
    raise exception 'Authentification livreur requise.';
  end if;

  select coalesce((select (value)::text::boolean from public.pricing_settings where key = 'daily_subscription_enabled'), true)
    into v_enabled;
  if not v_enabled then
    raise exception 'Le mode abonnement journalier est actuellement désactivé par l''administrateur.';
  end if;

  select * into v_driver from public.drivers where id = v_driver_id;
  if not found then
    raise exception 'Profil livreur introuvable.';
  end if;

  select * into v_veh from public.vehicle_types where code = v_driver.vehicle_type::text;
  if not found then
    raise exception 'Tarif véhicule introuvable pour ce livreur.';
  end if;

  -- Si déjà abonné aujourd'hui, renvoyer l'abonnement actif de manière idempotente
  select * into v_sub
  from public.driver_subscriptions
  where driver_id = v_driver_id and subscription_date = v_target_date;
  if found then
    return jsonb_build_object(
      'id', v_sub.id,
      'driverId', v_sub.driver_id,
      'vehicleCode', v_sub.vehicle_code,
      'subscriptionDate', v_sub.subscription_date,
      'feeFcfa', v_sub.fee_fcfa,
      'status', v_sub.status,
      'alreadyActive', true
    );
  end if;

  insert into public.driver_wallets (driver_id, balance_fcfa, cod_debt_fcfa)
  values (v_driver_id, 0, 0)
  on conflict (driver_id) do nothing;

  select * into v_wallet from public.driver_wallets where driver_id = v_driver_id for update;
  if v_wallet.balance_fcfa < v_veh.daily_subscription_fcfa then
    raise exception 'Solde insuffisant (% FCFA) pour activer l''abonnement journalier (% FCFA). Rechargez via Mobile Money.',
      v_wallet.balance_fcfa, v_veh.daily_subscription_fcfa;
  end if;

  v_new_balance := v_wallet.balance_fcfa - v_veh.daily_subscription_fcfa;
  v_idem_key := 'daily_sub:' || v_driver_id::text || ':' || v_target_date::text;

  update public.driver_wallets
  set balance_fcfa = v_new_balance
  where driver_id = v_driver_id;

  insert into public.wallet_transactions (
    driver_id, order_id, kind, amount_fcfa, balance_after_fcfa, idempotency_key, memo
  ) values (
    v_driver_id,
    null,
    'daily_subscription',
    -v_veh.daily_subscription_fcfa,
    v_new_balance,
    v_idem_key,
    'Abonnement journalier 0 % commission (' || v_veh.name || ' · ' || v_target_date::text || ', non remboursable)'
  );

  insert into public.driver_subscriptions (driver_id, vehicle_code, subscription_date, fee_fcfa, status)
  values (v_driver_id, v_veh.code, v_target_date, v_veh.daily_subscription_fcfa, 'active')
  returning * into v_sub;

  return jsonb_build_object(
    'id', v_sub.id,
    'driverId', v_sub.driver_id,
    'vehicleCode', v_sub.vehicle_code,
    'subscriptionDate', v_sub.subscription_date,
    'feeFcfa', v_sub.fee_fcfa,
    'status', v_sub.status,
    'balanceAfterFcfa', v_new_balance,
    'alreadyActive', false
  );
end;
$$;

create or replace function public.get_driver_daily_commission_comparison(
  p_driver_id uuid default null,
  p_date date default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_driver_id uuid;
  v_target_date date := coalesce(p_date, (now() at time zone 'UTC')::date);
  v_driver public.drivers%rowtype;
  v_veh public.vehicle_types%rowtype;
  v_comm_pct numeric := 15;
  v_has_sub boolean := false;
  v_sub_fee bigint := 1000;
  v_orders_count integer := 0;
  v_actual_commission bigint := 0;
  v_theoretical_commission bigint := 0;
  v_message text;
begin
  v_driver_id := coalesce(
    case when public.is_admin() and p_driver_id is not null then p_driver_id else null end,
    auth.uid()
  );
  if v_driver_id is null then
    raise exception 'Authentification livreur requise.';
  end if;

  select * into v_driver from public.drivers where id = v_driver_id;
  if not found then
    return jsonb_build_object(
      'date', v_target_date,
      'hasSubscription', false,
      'subscriptionFeeFcfa', 1000,
      'ordersCount', 0,
      'actualCommissionPaidFcfa', 0,
      'theoreticalCommissionFcfa', 0,
      'savingsWithSubscriptionFcfa', 0,
      'message', 'Aucune course livrée aujourd''hui.'
    );
  end if;

  select * into v_veh from public.vehicle_types where code = v_driver.vehicle_type::text;
  v_sub_fee := coalesce(v_veh.daily_subscription_fcfa, 1000);

  select least(15.0, value) into v_comm_pct
  from public.commission_rules where vehicle_code = v_driver.vehicle_type::text and commission_type = 'percent';
  v_comm_pct := coalesce(v_comm_pct, 15.0);

  select exists (
    select 1 from public.driver_subscriptions
    where driver_id = v_driver_id and subscription_date = v_target_date and status = 'active'
  ) into v_has_sub;

  select
    count(*)::integer,
    coalesce(sum(commission_fcfa), 0)::bigint,
    coalesce(sum(
      floor((coalesce((price_breakdown->>'commissionableFcfa')::numeric, price_fcfa::numeric) * v_comm_pct) / 100.0)
    ), 0)::bigint
  into v_orders_count, v_actual_commission, v_theoretical_commission
  from public.orders
  where driver_id = v_driver_id
    and status = 'livre'
    and (coalesce(delivered_at, created_at) at time zone 'UTC')::date = v_target_date;

  if v_has_sub then
    v_message := format(
      'Aujourd''hui, avec l''abonnement tu as payé %s F au lieu de %s F de commission.',
      v_sub_fee,
      v_theoretical_commission
    );
  else
    v_message := format(
      'Aujourd''hui, avec l''abonnement tu aurais payé %s F au lieu de %s F de commission.',
      v_sub_fee,
      v_actual_commission
    );
  end if;

  return jsonb_build_object(
    'date', v_target_date,
    'hasSubscription', v_has_sub,
    'subscriptionFeeFcfa', v_sub_fee,
    'ordersCount', v_orders_count,
    'actualCommissionPaidFcfa', v_actual_commission,
    'theoreticalCommissionFcfa', v_theoretical_commission,
    'savingsWithSubscriptionFcfa', (case when v_has_sub then v_theoretical_commission else v_actual_commission end) - v_sub_fee,
    'message', v_message
  );
end;
$$;

-- ============================================================================
-- 6) TENTATIVES DE LIVRAISON (2 ESSAIS), RETOUR EXPÉDITEUR & POURBOIRE LIBRE
-- ============================================================================

create or replace function public.record_delivery_attempt(
  p_order_id uuid,
  p_note text default 'Destinataire injoignable (appel tracé)'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_next_count integer;
  v_log_entry jsonb;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Commande introuvable.';
  end if;
  if not public.is_admin() and v_order.driver_id is distinct from auth.uid() then
    raise exception 'Seul le livreur assigné ou un administrateur peut tracer une tentative.';
  end if;

  v_next_count := v_order.delivery_attempts_count + 1;
  v_log_entry := jsonb_build_object(
    'attempt', v_next_count,
    'at', now(),
    'note', coalesce(nullif(trim(p_note), ''), 'Appel destinataire sans réponse')
  );

  update public.orders
  set
    delivery_attempts_count = v_next_count,
    delivery_attempt_logs = coalesce(delivery_attempt_logs, '[]'::jsonb) || jsonb_build_array(v_log_entry)
  where id = v_order.id
  returning * into v_order;

  insert into public.order_events (order_id, status, actor_id, actor_role, note)
  values (
    v_order.id,
    v_order.status,
    auth.uid(),
    coalesce(public.current_user_role(), 'livreur'),
    format('Tentative de livraison #%s : %s', v_next_count, coalesce(p_note, 'Destinataire injoignable'))
  );

  return jsonb_build_object(
    'orderId', v_order.id,
    'deliveryAttemptsCount', v_order.delivery_attempts_count,
    'deliveryAttemptLogs', v_order.delivery_attempt_logs,
    'canTriggerReturn', v_order.delivery_attempts_count >= 2
  );
end;
$$;

create or replace function public.trigger_order_return(
  p_order_id uuid,
  p_note text default 'Destinataire injoignable après 2 tentatives — retour expéditeur'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_min_attempts integer := 2;
  v_merged_options jsonb;
  v_quote jsonb;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Commande introuvable.';
  end if;
  if not public.is_admin() and v_order.driver_id is distinct from auth.uid() then
    raise exception 'Action réservée au livreur assigné ou à un administrateur.';
  end if;

  select coalesce((select (value)::text::integer from public.pricing_settings where key = 'min_delivery_attempts_before_return'), 2)
    into v_min_attempts;

  if not public.is_admin() and v_order.delivery_attempts_count < v_min_attempts then
    raise exception 'Au moins % tentatives d''appel tracées sont obligatoires avant de déclencher le retour (% enregistrée(s)).',
      v_min_attempts, v_order.delivery_attempts_count;
  end if;

  v_merged_options := coalesce(v_order.options, '{}'::jsonb) || jsonb_build_object('returnToSender', true);
  v_quote := public.compute_quote(
    coalesce(v_order.vehicle_code, v_order.vehicle_type::text),
    v_order.distance_m,
    v_merged_options,
    coalesce(v_order.scheduled_at, v_order.created_at),
    v_order.driver_id
  );

  update public.orders
  set
    options = v_merged_options,
    return_fee_fcfa = (v_quote->>'returnFeeFcfa')::bigint,
    price_fcfa = (v_quote->>'totalFcfa')::bigint,
    price_breakdown = v_quote,
    commission_fcfa = (v_quote->>'commissionFcfa')::bigint,
    driver_earning_fcfa = (v_quote->>'driverEarningFcfa')::bigint,
    platform_revenue_fcfa = (v_quote->>'platformRevenueFcfa')::bigint
  where id = v_order.id
  returning * into v_order;

  insert into public.order_events (order_id, status, actor_id, actor_role, note)
  values (
    v_order.id,
    v_order.status,
    auth.uid(),
    coalesce(public.current_user_role(), 'livreur'),
    format('%s (+%s FCFA frais de retour)', coalesce(p_note, 'Retour expéditeur'), v_order.return_fee_fcfa)
  );

  return jsonb_build_object(
    'orderId', v_order.id,
    'returnFeeFcfa', v_order.return_fee_fcfa,
    'priceFcfa', v_order.price_fcfa,
    'priceBreakdown', v_order.price_breakdown
  );
end;
$$;

drop function if exists public.add_order_tip(uuid, bigint);
create or replace function public.add_order_tip(
  p_order_id uuid,
  p_tip_fcfa bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_wallet public.driver_wallets%rowtype;
  v_new_balance bigint;
  v_idem_key text;
begin
  if p_tip_fcfa is null or p_tip_fcfa <= 0 then
    raise exception 'Le montant du pourboire doit être supérieur à 0 FCFA.';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Commande introuvable.';
  end if;
  if not public.is_admin() and v_order.client_id is distinct from auth.uid() then
    raise exception 'Seul le client de la commande peut ajouter un pourboire.';
  end if;
  if v_order.status <> 'livre' then
    raise exception 'Le pourboire s''ajoute après la livraison du colis.';
  end if;
  if v_order.driver_id is null then
    raise exception 'Aucun livreur assigné à cette course.';
  end if;

  insert into public.driver_wallets (driver_id, balance_fcfa, cod_debt_fcfa)
  values (v_order.driver_id, 0, 0)
  on conflict (driver_id) do nothing;

  select * into v_wallet from public.driver_wallets where driver_id = v_order.driver_id for update;
  v_new_balance := v_wallet.balance_fcfa + p_tip_fcfa;
  v_idem_key := 'tip:' || v_order.id::text || ':' || (v_order.tip_fcfa + p_tip_fcfa)::text;

  update public.driver_wallets
  set balance_fcfa = v_new_balance
  where driver_id = v_order.driver_id;

  insert into public.wallet_transactions (
    driver_id, order_id, kind, amount_fcfa, balance_after_fcfa, idempotency_key, memo
  ) values (
    v_order.driver_id,
    v_order.id,
    'tip',
    p_tip_fcfa,
    v_new_balance,
    v_idem_key,
    'Pourboire client (100 % livreur, 0 % commission) · #' || v_order.public_ref
  );

  update public.orders
  set
    tip_fcfa = tip_fcfa + p_tip_fcfa,
    driver_earning_fcfa = driver_earning_fcfa + p_tip_fcfa
  where id = v_order.id
  returning * into v_order;

  return jsonb_build_object(
    'orderId', v_order.id,
    'tipFcfa', v_order.tip_fcfa,
    'driverEarningFcfa', v_order.driver_earning_fcfa,
    'driverWalletBalanceFcfa', v_new_balance
  );
end;
$$;

grant execute on function public.activate_daily_subscription(uuid, date) to authenticated;
grant execute on function public.get_driver_daily_commission_comparison(uuid, date) to authenticated;
grant execute on function public.record_delivery_attempt(uuid, text) to authenticated;
grant execute on function public.trigger_order_return(uuid, text) to authenticated;
grant execute on function public.add_order_tip(uuid, bigint) to authenticated;

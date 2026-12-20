-- 0004_pricing_settings.sql
-- Grille tarifaire serveur (parité exacte avec @boro/core), réglages plateforme et table des transitions.

create table public.pricing (
  vehicle_type public.vehicle_type primary key,
  base_fcfa bigint not null check (base_fcfa >= 0),
  included_km integer not null default 3 check (included_km >= 0),
  per_km_fcfa bigint not null check (per_km_fcfa >= 0),
  rounding_step_fcfa integer not null default 1 check (rounding_step_fcfa >= 1),
  extra_stop_fcfa bigint not null default 0 check (extra_stop_fcfa >= 0),
  commission_pct numeric(5, 2) not null default 18.00 check (commission_pct >= 0 and commission_pct <= 50),
  night_multiplier numeric(4, 2) not null default 1.20 check (night_multiplier >= 1.00),
  night_start_hour integer not null default 21 check (night_start_hour between 0 and 23),
  night_end_hour integer not null default 6 check (night_end_hour between 0 and 23),
  cod_fee_fcfa bigint not null default 200 check (cod_fee_fcfa >= 0),
  active boolean not null default false,
  updated_at timestamptz not null default now()
);

create trigger trg_pricing_updated_at
  before update on public.pricing
  for each row execute function public.set_updated_at();

create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create trigger trg_app_settings_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

-- Table canonique des transitions autorisées (vérifiée en parité avec packages/core/src/domain/status.ts).
create table public.order_transitions (
  from_status public.order_status not null,
  to_status public.order_status not null,
  primary key (from_status, to_status)
);

insert into public.order_transitions (from_status, to_status) values
  ('en_attente', 'livreur_trouve'),
  ('en_attente', 'annule'),
  ('livreur_trouve', 'arrive_ramassage'),
  ('livreur_trouve', 'annule'),
  ('livreur_trouve', 'en_attente'),
  ('arrive_ramassage', 'colis_recupere'),
  ('arrive_ramassage', 'annule'),
  ('colis_recupere', 'en_route'),
  ('en_route', 'livre'),
  ('en_route', 'echec')
on conflict do nothing;

-- Valeurs initiales de la grille tarifaire Abidjan (identiques à DEFAULT_PRICING dans @boro/core)
insert into public.pricing (
  vehicle_type, base_fcfa, included_km, per_km_fcfa, rounding_step_fcfa,
  extra_stop_fcfa, commission_pct, night_multiplier, night_start_hour, night_end_hour, cod_fee_fcfa, active
) values
  ('moto',     1000,  5,  50, 100,  300, 18.00, 1.20, 21, 6, 200, true),
  ('tricycle', 2500,  3, 250,   1,  500, 18.00, 1.20, 21, 6, 200, false),
  ('voiture',  3000,  3, 300,   1,  600, 18.00, 1.20, 21, 6, 200, false),
  ('bachee',  10000,  3, 500,   1, 1000, 18.00, 1.20, 21, 6, 200, false)
on conflict (vehicle_type) do nothing;

insert into public.app_settings (key, value) values
  ('dispatch_waves', '{"wave1":{"radius_m":3000,"limit":3,"ttl_s":20},"wave2":{"radius_m":6000,"limit":5,"ttl_s":20},"wave3":{"radius_m":10000,"limit":8,"ttl_s":25}}'::jsonb),
  ('manual_dispatch_timeout_s', '300'::jsonb),
  ('min_cash_wallet_fcfa', '2000'::jsonb),
  ('free_cancel_window_s', '120'::jsonb),
  ('cancel_fee_fcfa', '500'::jsonb),
  ('cod_fee_fcfa', '200'::jsonb)
on conflict (key) do nothing;

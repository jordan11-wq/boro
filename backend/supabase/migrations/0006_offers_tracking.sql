-- 0006_offers_tracking.sql
-- Diffusion des offres (vagues), suivi GPS en direct et journal des positions (purge 30 jours).

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  driver_id uuid not null references public.drivers(id) on delete cascade,
  wave integer not null default 1 check (wave >= 1 and wave <= 10),
  pickup_distance_m integer not null default 0 check (pickup_distance_m >= 0),
  sent_at timestamptz not null default now(),
  expires_at timestamptz not null,
  state public.offer_state not null default 'pending',
  responded_at timestamptz null,
  unique (order_id, driver_id)
);

create index idx_offers_driver_state on public.offers (driver_id, state, expires_at);
create index idx_offers_order_state on public.offers (order_id, state);
create index idx_offers_pending_expires on public.offers (expires_at) where state = 'pending';

create table public.order_tracking (
  order_id uuid primary key references public.orders(id) on delete cascade,
  driver_id uuid not null references public.drivers(id) on delete cascade,
  point extensions.geography(Point, 4326) not null,
  heading double precision null,
  updated_at timestamptz not null default now()
);

create index idx_order_tracking_driver on public.order_tracking (driver_id);

create table public.location_pings (
  id bigint generated always as identity primary key,
  driver_id uuid not null references public.drivers(id) on delete cascade,
  order_id uuid null references public.orders(id) on delete set null,
  point extensions.geography(Point, 4326) not null,
  heading double precision null,
  recorded_at timestamptz not null default now()
);

create index idx_location_pings_recorded_at on public.location_pings (recorded_at);
create index idx_location_pings_order on public.location_pings (order_id, recorded_at) where order_id is not null;
create index idx_location_pings_driver on public.location_pings (driver_id, recorded_at desc);

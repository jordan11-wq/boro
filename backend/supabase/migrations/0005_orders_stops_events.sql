-- 0005_orders_stops_events.sql
-- Commandes, arrêts (multi-arrêts), journal d'événements et messagerie client ↔ livreur.

create sequence if not exists public.order_public_ref_seq start with 250001 increment by 1;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  public_ref text unique not null default ('BR-' || lpad(nextval('public.order_public_ref_seq')::text, 6, '0')),
  client_id uuid not null references public.profiles(id) on delete restrict,
  driver_id uuid null references public.drivers(id) on delete set null,
  vehicle_type public.vehicle_type not null,
  status public.order_status not null default 'en_attente',
  distance_m integer not null check (distance_m >= 0),
  duration_s integer not null default 600 check (duration_s >= 0),
  price_fcfa bigint not null check (price_fcfa >= 0),
  options jsonb not null default '{}'::jsonb,
  options_fcfa bigint not null default 0 check (options_fcfa >= 0),
  commission_fcfa bigint not null default 0 check (commission_fcfa >= 0),
  driver_earning_fcfa bigint not null default 0 check (driver_earning_fcfa >= 0),
  tip_fcfa bigint not null default 0 check (tip_fcfa >= 0),
  cod_amount_fcfa bigint not null default 0 check (cod_amount_fcfa >= 0),
  cod_fee_fcfa bigint not null default 0 check (cod_fee_fcfa >= 0),
  payment_method public.payment_method not null default 'especes',
  payer public.payer not null default 'expediteur',
  paid_at timestamptz null,
  category text not null default 'Colis',
  note text null,
  delivery_code_hash text not null,
  delivery_code_attempts integer not null default 0 check (delivery_code_attempts >= 0 and delivery_code_attempts <= 5),
  tracking_token text unique not null default encode(extensions.gen_random_bytes(16), 'hex'),
  needs_manual boolean not null default false,
  cancel_fee_fcfa bigint not null default 0 check (cancel_fee_fcfa >= 0),
  cancel_reason text null,
  scheduled_at timestamptz null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz null,
  picked_up_at timestamptz null,
  delivered_at timestamptz null,
  updated_at timestamptz not null default now()
);

create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create index idx_orders_client_created on public.orders (client_id, created_at desc);
create index idx_orders_driver_status on public.orders (driver_id, status);
create index idx_orders_status_created on public.orders (status, created_at desc);
create index idx_orders_needs_manual on public.orders (needs_manual) where needs_manual = true;

create table public.order_stops (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  seq integer not null check (seq >= 1),
  kind public.stop_kind not null,
  commune text not null,
  point extensions.geography(Point, 4326) not null,
  landmark_text text not null check (char_length(trim(landmark_text)) >= 3),
  address_text text null,
  contact_name text not null check (char_length(trim(contact_name)) >= 2),
  contact_phone text not null check (contact_phone ~ '^\+225[0-9]{10}$'),
  unique (order_id, seq)
);

create index idx_order_stops_point_gist on public.order_stops using gist (point);
create index idx_order_stops_order_seq on public.order_stops (order_id, seq);

create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status public.order_status not null,
  actor_id uuid null references public.profiles(id) on delete set null,
  actor_role public.user_role not null,
  point extensions.geography(Point, 4326) null,
  photo_path text null,
  note text null,
  client_event_id text null,
  created_at timestamptz not null default now()
);

create index idx_order_events_order_created on public.order_events (order_id, created_at asc);
create unique index idx_order_events_idempotency
  on public.order_events (order_id, client_event_id)
  where client_event_id is not null;

-- Messagerie intégrée en direct entre le client et le livreur assigné
create table public.order_messages (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  sender_id uuid null references public.profiles(id) on delete set null,
  sender_role text not null check (sender_role in ('client', 'livreur', 'admin', 'system')),
  sender_name text not null,
  body text not null check (char_length(trim(body)) >= 1 and char_length(body) <= 1000),
  created_at timestamptz not null default now()
);

create index idx_order_messages_order_created on public.order_messages (order_id, created_at asc);

-- Vue sécurisée (security_invoker = true : respecte strictement la RLS de l'appelant)
create or replace view public.assigned_driver_public
with (security_invoker = true) as
select
  o.id as order_id,
  o.public_ref,
  d.id as driver_id,
  p.full_name,
  d.vehicle_type,
  d.vehicle_brand,
  d.plate,
  d.rating_avg
from public.orders o
join public.drivers d on d.id = o.driver_id
join public.profiles p on p.id = d.id;

revoke all on public.assigned_driver_public from anon, public;
grant select on public.assigned_driver_public to authenticated, service_role;

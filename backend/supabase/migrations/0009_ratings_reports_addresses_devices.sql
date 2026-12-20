-- 0009_ratings_reports_addresses_devices.sql
-- Évaluations, signalements support, adresses favorites et jetons push FCM.

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  stars integer not null check (stars between 1 and 5),
  comment text null,
  created_at timestamptz not null default now(),
  unique (order_id, from_id),
  constraint no_self_rating check (from_id <> to_id)
);

create index idx_ratings_to_id on public.ratings (to_id, created_at desc);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  reporter_id uuid not null references public.profiles(id) on delete restrict,
  category text not null,
  description text not null check (char_length(trim(description)) >= 10),
  photo_path text null,
  status public.report_status not null default 'ouvert',
  assignee_id uuid null references public.profiles(id) on delete set null,
  resolution text null,
  refund_fcfa bigint not null default 0 check (refund_fcfa >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_reports_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

create index idx_reports_status_created on public.reports (status, created_at desc);
create index idx_reports_reporter on public.reports (reporter_id, created_at desc);

create table public.saved_addresses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  label text not null check (char_length(trim(label)) >= 1),
  commune text not null,
  point extensions.geography(Point, 4326) not null,
  landmark_text text not null check (char_length(trim(landmark_text)) >= 3),
  contact_name text not null check (char_length(trim(contact_name)) >= 2),
  contact_phone text not null check (contact_phone ~ '^\+225[0-9]{10}$'),
  created_at timestamptz not null default now()
);

create index idx_saved_addresses_owner on public.saved_addresses (owner_id, created_at desc);

create table public.devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  fcm_token text unique not null,
  platform text not null check (platform in ('android', 'ios', 'web')),
  updated_at timestamptz not null default now()
);

create index idx_devices_user on public.devices (user_id);

-- 0003_profiles_drivers.sql
-- Tables profiles et drivers, index géospatiaux PostGIS et triggers de protection de colonnes sensibles.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text unique not null check (phone ~ '^\+225[0-9]{10}$'),
  full_name text not null default 'Client Bôrô' check (char_length(trim(full_name)) >= 2),
  role public.user_role not null default 'client',
  staff_permission public.staff_permission null,
  account_type public.account_type not null default 'particulier',
  shop_name text null,
  commune text not null default 'Yopougon',
  default_pickup_stop jsonb null,
  rating_avg numeric(3, 2) not null default 5.00 check (rating_avg >= 1 and rating_avg <= 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint staff_permission_only_for_admin check (
    staff_permission is null or role = 'admin'
  )
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.drivers (
  id uuid primary key references public.profiles(id) on delete cascade,
  status public.driver_status not null default 'en_attente',
  vehicle_type public.vehicle_type not null default 'moto',
  vehicle_brand text not null default '',
  plate text not null default '',
  commune text not null default 'Marcory',
  momo_number text not null check (momo_number ~ '^\+225[0-9]{10}$'),
  momo_operator text not null default 'Wave' check (
    momo_operator in ('Wave', 'Orange Money', 'MTN MoMo', 'Moov Money')
  ),
  emergency_name text not null default '',
  emergency_phone text not null check (emergency_phone ~ '^\+225[0-9]{10}$'),
  documents jsonb not null default '[]'::jsonb,
  is_online boolean not null default false,
  location extensions.geography(Point, 4326) null,
  heading double precision null,
  last_seen_at timestamptz null,
  fcm_token text null,
  rating_avg numeric(3, 2) not null default 5.00 check (rating_avg >= 1 and rating_avg <= 5),
  acceptance_rate integer not null default 100 check (acceptance_rate >= 0 and acceptance_rate <= 100),
  deliveries_count integer not null default 0 check (deliveries_count >= 0),
  deposit_fcfa bigint not null default 0 check (deposit_fcfa >= 0),
  cod_limit_fcfa bigint not null default 50000 check (cod_limit_fcfa >= 0),
  rejection_reason text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_drivers_updated_at
  before update on public.drivers
  for each row execute function public.set_updated_at();

create index idx_drivers_location_gist
  on public.drivers using gist (location);

create index idx_drivers_online_dispatch
  on public.drivers (vehicle_type, status, is_online, last_seen_at)
  where status = 'valide' and is_online = true;

-- Empêche un utilisateur authentifié de modifier lui-même son rôle ou ses permissions admin.
create or replace function public.guard_profile_sensitive_columns()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_caller_role public.user_role;
begin
  if current_user in ('postgres', 'supabase_admin', 'service_role') or auth.uid() is null then
    return new;
  end if;

  select role into v_caller_role from public.profiles where id = auth.uid();

  if v_caller_role is distinct from 'admin' then
    if new.role is distinct from old.role
       or new.staff_permission is distinct from old.staff_permission
       or new.rating_avg is distinct from old.rating_avg then
      raise exception 'Modification des colonnes privilégiées interdite.';
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_profiles_guard_sensitive
  before update on public.profiles
  for each row execute function public.guard_profile_sensitive_columns();

-- Empêche un livreur de modifier directement status, is_online, location, plafond COD ou notes.
create or replace function public.guard_driver_sensitive_columns()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_caller_role public.user_role;
begin
  if current_user in ('postgres', 'supabase_admin', 'service_role') or auth.uid() is null then
    return new;
  end if;

  select role into v_caller_role from public.profiles where id = auth.uid();

  if v_caller_role is distinct from 'admin' then
    if new.status is distinct from old.status
       or new.is_online is distinct from old.is_online
       or new.location is distinct from old.location
       or new.last_seen_at is distinct from old.last_seen_at
       or new.rating_avg is distinct from old.rating_avg
       or new.acceptance_rate is distinct from old.acceptance_rate
       or new.deliveries_count is distinct from old.deliveries_count
       or new.deposit_fcfa is distinct from old.deposit_fcfa
       or new.cod_limit_fcfa is distinct from old.cod_limit_fcfa
       or new.rejection_reason is distinct from old.rejection_reason then
      raise exception 'Utilisez les fonctions serveur pour modifier le statut ou la position livreur.';
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_drivers_guard_sensitive
  before update on public.drivers
  for each row execute function public.guard_driver_sensitive_columns();

-- Création automatique d'un profil client lors de l'inscription via Supabase Auth (téléphone).
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_phone text;
  v_full_name text;
  v_commune text;
begin
  v_phone := coalesce(new.phone, new.raw_user_meta_data->>'phone');
  if v_phone is null or v_phone !~ '^\+225[0-9]{10}$' then
    return new;
  end if;

  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'Client Bôrô');
  v_commune := coalesce(nullif(trim(new.raw_user_meta_data->>'commune'), ''), 'Yopougon');

  insert into public.profiles (id, phone, full_name, role, account_type, commune)
  values (new.id, v_phone, v_full_name, 'client', 'particulier', v_commune)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

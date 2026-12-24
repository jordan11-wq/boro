-- 0020_admin_notifications_realtime.sql
-- Notifications temps réel du Back-office Admin (nouvelles inscriptions +225, nouveaux dossiers livreurs,
-- courses sans livreur) + publication Supabase Realtime sécurisée par RLS admin uniquement.

create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('new_signup', 'new_driver', 'urgent_order', 'new_report')),
  title text not null,
  body text not null,
  actor_phone text null,
  actor_name text null,
  target_href text not null default '/',
  read_at timestamptz null,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_notifications_created_at
  on public.admin_notifications (created_at desc);

create index if not exists idx_admin_notifications_unread
  on public.admin_notifications (created_at desc)
  where read_at is null;

alter table public.admin_notifications enable row level security;

create policy admin_notifications_admin_select on public.admin_notifications
  for select to authenticated
  using (public.is_admin());

create policy admin_notifications_admin_update on public.admin_notifications
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.notify_admin_on_new_profile()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.role = 'admin' then
    return new;
  end if;

  insert into public.admin_notifications (kind, title, body, actor_phone, actor_name, target_href)
  values (
    'new_signup',
    'Nouvelle inscription ' || case when new.role = 'livreur' then 'livreur' else 'client' end,
    coalesce(nullif(trim(new.full_name), ''), 'Nouvel utilisateur') || ' · ' || new.phone || ' (' || coalesce(new.commune, 'Abidjan') || ')',
    new.phone,
    new.full_name,
    case when new.role = 'livreur' then '/livreurs/en-attente' else '/clients' end
  );

  return new;
end;
$$;

drop trigger if exists trg_admin_notify_new_profile on public.profiles;
create trigger trg_admin_notify_new_profile
  after insert on public.profiles
  for each row execute function public.notify_admin_on_new_profile();

create or replace function public.notify_admin_on_new_driver()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text;
  v_phone text;
begin
  select full_name, phone into v_name, v_phone from public.profiles where id = new.id;

  insert into public.admin_notifications (kind, title, body, actor_phone, actor_name, target_href)
  values (
    'new_driver',
    'Nouveau dossier livreur à valider',
    coalesce(v_name, 'Livreur') || ' · ' || coalesce(v_phone, new.momo_number) || ' (' || new.commune || ')',
    coalesce(v_phone, new.momo_number),
    v_name,
    '/livreurs/' || new.id::text
  );

  return new;
end;
$$;

drop trigger if exists trg_admin_notify_new_driver on public.drivers;
create trigger trg_admin_notify_new_driver
  after insert on public.drivers
  for each row execute function public.notify_admin_on_new_driver();

-- Publication Realtime pour alertes instantanées dans le Back-office Admin
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'admin_notifications'
    ) then
      alter publication supabase_realtime add table public.admin_notifications;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
    ) then
      alter publication supabase_realtime add table public.profiles;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'drivers'
    ) then
      alter publication supabase_realtime add table public.drivers;
    end if;
  end if;
end;
$$;

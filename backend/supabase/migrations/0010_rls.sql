-- 0010_rls.sql
-- Sécurité par ligne (RLS) activée sur TOUTES les tables Bôrô.
-- Zéro écriture directe autorisée sur orders, order_events, wallets, transactions, transaction_lines, offers ou order_tracking.

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin(required_permission public.staff_permission default null)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
      and (
        required_permission is null
        or p.staff_permission = 'super_admin'
        or p.staff_permission = required_permission
      )
  );
$$;

revoke all on function public.current_user_role() from public;
grant execute on function public.current_user_role() to authenticated, service_role;

revoke all on function public.is_admin(public.staff_permission) from public;
grant execute on function public.is_admin(public.staff_permission) to authenticated, service_role;

-- Activation RLS sur chaque table sans exception
alter table public.profiles enable row level security;
alter table public.drivers enable row level security;
alter table public.pricing enable row level security;
alter table public.app_settings enable row level security;
alter table public.order_transitions enable row level security;
alter table public.orders enable row level security;
alter table public.order_stops enable row level security;
alter table public.order_events enable row level security;
alter table public.order_messages enable row level security;
alter table public.offers enable row level security;
alter table public.order_tracking enable row level security;
alter table public.location_pings enable row level security;
alter table public.wallets enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_lines enable row level security;
alter table public.payments enable row level security;
alter table public.payouts enable row level security;
alter table public.ratings enable row level security;
alter table public.reports enable row level security;
alter table public.saved_addresses enable row level security;
alter table public.devices enable row level security;

-- ============================================================================
-- PROFILES
-- ============================================================================
create policy profiles_select_own_or_admin on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy profiles_admin_update on public.profiles
  for update to authenticated
  using (public.is_admin('super_admin'))
  with check (public.is_admin('super_admin'));

-- ============================================================================
-- DRIVERS (aucune lecture directe par les clients : PII, MoMo, docs et GPS protégés)
-- ============================================================================
create policy drivers_select_own_or_admin on public.drivers
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

-- RPC scopée exposant uniquement les infos non sensibles du livreur assigné à une course
create or replace function public.get_assigned_drivers_public(p_order_ids uuid[])
returns table (
  order_id uuid,
  public_ref text,
  driver_id uuid,
  full_name text,
  vehicle_type public.vehicle_type,
  vehicle_brand text,
  plate text,
  rating_avg numeric
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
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
  join public.profiles p on p.id = d.id
  where o.id = any(p_order_ids)
    and (
      o.client_id = auth.uid()
      or o.driver_id = auth.uid()
      or public.is_admin()
    );
$$;

revoke all on function public.get_assigned_drivers_public(uuid[]) from public;
grant execute on function public.get_assigned_drivers_public(uuid[]) to authenticated, service_role;

create policy drivers_insert_own_onboarding on public.drivers
  for insert to authenticated
  with check (id = auth.uid() and status = 'en_attente' and is_online = false);

create policy drivers_update_own_while_pending on public.drivers
  for update to authenticated
  using (id = auth.uid() and status in ('en_attente', 'refuse'))
  with check (id = auth.uid() and status in ('en_attente', 'refuse'));

-- ============================================================================
-- PRICING, APP_SETTINGS, ORDER_TRANSITIONS
-- ============================================================================
create policy pricing_public_read on public.pricing
  for select to anon, authenticated
  using (true);

create policy pricing_admin_write on public.pricing
  for all to authenticated
  using (public.is_admin('super_admin'))
  with check (public.is_admin('super_admin'));

create policy app_settings_authenticated_read on public.app_settings
  for select to authenticated
  using (true);

create policy app_settings_super_admin_write on public.app_settings
  for all to authenticated
  using (public.is_admin('super_admin'))
  with check (public.is_admin('super_admin'));

create policy order_transitions_read on public.order_transitions
  for select to anon, authenticated
  using (true);

-- ============================================================================
-- ORDERS, ORDER_STOPS, ORDER_EVENTS, ORDER_MESSAGES
-- ============================================================================
create policy orders_select_scoped on public.orders
  for select to authenticated
  using (
    client_id = auth.uid()
    or driver_id = auth.uid()
    or public.is_admin()
  );

-- Aucun INSERT/UPDATE/DELETE direct sur orders : uniquement via RPC security definer ou Edge Functions.

create policy order_stops_select_scoped on public.order_stops
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_stops.order_id
        and (o.client_id = auth.uid() or o.driver_id = auth.uid())
    )
  );

create policy order_events_select_scoped on public.order_events
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_events.order_id
        and (o.client_id = auth.uid() or o.driver_id = auth.uid())
    )
  );

create policy order_messages_select_scoped on public.order_messages
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_messages.order_id
        and (o.client_id = auth.uid() or o.driver_id = auth.uid())
    )
  );

create policy order_messages_insert_participants on public.order_messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and sender_role in ('client', 'livreur', 'admin')
    and (
      public.is_admin()
      or exists (
        select 1 from public.orders o
        where o.id = order_messages.order_id
          and o.status not in ('livre', 'annule', 'echec')
          and (
            (o.client_id = auth.uid() and sender_role = 'client')
            or (o.driver_id = auth.uid() and sender_role = 'livreur')
          )
      )
    )
  );

-- ============================================================================
-- OFFERS, ORDER_TRACKING, LOCATION_PINGS
-- ============================================================================
create policy offers_select_driver_or_admin on public.offers
  for select to authenticated
  using (driver_id = auth.uid() or public.is_admin());

create policy order_tracking_select_participants on public.order_tracking
  for select to authenticated
  using (
    driver_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_tracking.order_id
        and o.client_id = auth.uid()
    )
  );

create policy location_pings_admin_only on public.location_pings
  for select to authenticated
  using (public.is_admin());

-- ============================================================================
-- WALLETS, TRANSACTIONS, TRANSACTION_LINES (lecture seule côté clients)
-- ============================================================================
create policy wallets_select_owner_or_admin on public.wallets
  for select to authenticated
  using (
    owner_id = auth.uid()
    or public.is_admin('comptable')
    or public.is_admin('super_admin')
  );

create policy transactions_select_involved_or_admin on public.transactions
  for select to authenticated
  using (
    public.is_admin('comptable')
    or public.is_admin('super_admin')
    or exists (
      select 1
      from public.transaction_lines tl
      join public.wallets w on w.id = tl.wallet_id
      where tl.transaction_id = transactions.id
        and w.owner_id = auth.uid()
    )
  );

create policy transaction_lines_select_owner_or_admin on public.transaction_lines
  for select to authenticated
  using (
    public.is_admin('comptable')
    or public.is_admin('super_admin')
    or exists (
      select 1 from public.wallets w
      where w.id = transaction_lines.wallet_id
        and w.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- PAYMENTS & PAYOUTS
-- ============================================================================
create policy payments_select_owner_or_admin on public.payments
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin('comptable')
    or public.is_admin('super_admin')
  );

create policy payouts_select_owner_or_admin on public.payouts
  for select to authenticated
  using (
    beneficiary_id = auth.uid()
    or public.is_admin('comptable')
    or public.is_admin('super_admin')
  );

-- ============================================================================
-- RATINGS, REPORTS, SAVED_ADDRESSES, DEVICES
-- ============================================================================
create policy ratings_select_participants_or_admin on public.ratings
  for select to authenticated
  using (from_id = auth.uid() or to_id = auth.uid() or public.is_admin());

create policy ratings_insert_once_after_delivery on public.ratings
  for insert to authenticated
  with check (
    from_id = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = ratings.order_id
        and o.status = 'livre'
        and (
          (o.client_id = auth.uid() and o.driver_id = ratings.to_id)
          or (o.driver_id = auth.uid() and o.client_id = ratings.to_id)
        )
    )
  );

create policy reports_select_own_or_support on public.reports
  for select to authenticated
  using (reporter_id = auth.uid() or public.is_admin('support') or public.is_admin('super_admin'));

create policy reports_insert_order_participant on public.reports
  for insert to authenticated
  with check (
    reporter_id = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = reports.order_id
        and (o.client_id = auth.uid() or o.driver_id = auth.uid())
    )
  );

create policy reports_update_support on public.reports
  for update to authenticated
  using (public.is_admin('support') or public.is_admin('super_admin'))
  with check (public.is_admin('support') or public.is_admin('super_admin'));

create policy saved_addresses_owner_all on public.saved_addresses
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy devices_owner_all on public.devices
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

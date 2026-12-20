-- 0012_functions_dispatch.sql
-- Recherche des livreurs proches (PostGIS ST_DWithin), vagues de diffusion, acceptation atomique avec FOR UPDATE et GPS.

create or replace function public.nearby_drivers(
  p_point extensions.geography,
  p_radius_m integer,
  p_vehicle public.vehicle_type,
  p_limit integer default 5,
  p_exclude_order uuid default null,
  p_require_cash_balance boolean default false,
  p_cod_amount_fcfa bigint default 0
)
returns table (
  driver_id uuid,
  distance_m integer,
  rating_avg numeric,
  acceptance_rate integer
)
language sql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
  with cfg as (
    select coalesce((select (value)::bigint from public.app_settings where key = 'min_cash_wallet_fcfa'), 2000) as min_wallet
  )
  select
    d.id as driver_id,
    round(extensions.ST_Distance(d.location, p_point))::integer as distance_m,
    d.rating_avg,
    d.acceptance_rate
  from public.drivers d
  cross join cfg
  left join public.wallets wm on wm.owner_id = d.id and wm.kind = 'driver_main'
  left join public.wallets wc on wc.owner_id = d.id and wc.kind = 'driver_cod_debt'
  where d.status = 'valide'
    and d.is_online = true
    and d.vehicle_type = p_vehicle
    and d.location is not null
    and d.last_seen_at is not null
    and d.last_seen_at > now() - interval '60 seconds'
    and extensions.ST_DWithin(d.location, p_point, p_radius_m)
    -- Libre (aucune course active)
    and not exists (
      select 1 from public.orders active_o
      where active_o.driver_id = d.id
        and active_o.status in ('livreur_trouve', 'arrive_ramassage', 'colis_recupere', 'en_route')
    )
    -- Pas déjà sollicité sur cette commande
    and (
      p_exclude_order is null
      or not exists (
        select 1 from public.offers prev_off
        where prev_off.order_id = p_exclude_order
          and prev_off.driver_id = d.id
      )
    )
    -- Solde minimum si course en espèces
    and (
      not p_require_cash_balance
      or coalesce(wm.balance_fcfa, 0) >= cfg.min_wallet
    )
    -- Plafond COD respecté si encaissement demandé
    and (
      p_cod_amount_fcfa <= 0
      or abs(coalesce(wc.balance_fcfa, 0)) + p_cod_amount_fcfa <= d.cod_limit_fcfa
    )
  order by
    extensions.ST_Distance(d.location, p_point) asc,
    d.rating_avg desc,
    d.acceptance_rate desc
  limit p_limit;
$$;

-- Lance une vague d'offres pour une commande en attente
create or replace function public.dispatch_order(
  p_order_id uuid,
  p_wave integer default 1
)
returns integer
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_pickup_point extensions.geography;
  v_radius_m integer;
  v_limit integer;
  v_ttl_s integer;
  v_inserted integer := 0;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found or v_order.status <> 'en_attente' then
    return 0;
  end if;

  if v_order.scheduled_at is not null and v_order.scheduled_at > now() + interval '45 minutes' then
    return 0;
  end if;

  select point into v_pickup_point
  from public.order_stops
  where order_id = p_order_id and kind = 'pickup'
  order by seq asc
  limit 1;

  if v_pickup_point is null then
    return 0;
  end if;

  if p_wave = 1 then
    v_radius_m := 3000; v_limit := 3; v_ttl_s := 20;
  elsif p_wave = 2 then
    v_radius_m := 6000; v_limit := 5; v_ttl_s := 20;
  else
    v_radius_m := 10000; v_limit := 8; v_ttl_s := 25;
  end if;

  with candidates as (
    select driver_id, distance_m
    from public.nearby_drivers(
      v_pickup_point,
      v_radius_m,
      v_order.vehicle_type,
      v_limit,
      p_order_id,
      v_order.payment_method = 'especes',
      v_order.cod_amount_fcfa
    )
  ), inserted as (
    insert into public.offers (order_id, driver_id, wave, pickup_distance_m, sent_at, expires_at, state)
    select p_order_id, c.driver_id, p_wave, c.distance_m, now(), now() + make_interval(secs => v_ttl_s), 'pending'
    from candidates c
    on conflict (order_id, driver_id) do nothing
    returning id
  )
  select count(*) into v_inserted from inserted;

  return v_inserted;
end;
$$;

-- Exécuté toutes les 5 s par pg_cron : expire les offres échues, lance les vagues 2/3, passe en needs_manual à 5 min.
create or replace function public.dispatch_tick()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order record;
  v_timeout_s integer := 300;
  v_max_wave integer;
  v_pending_count integer;
begin
  select coalesce((value)::integer, 300) into v_timeout_s
  from public.app_settings where key = 'manual_dispatch_timeout_s';

  -- 1. Expirer les offres dépassées
  update public.offers
  set state = 'expired', responded_at = now()
  where state = 'pending' and expires_at <= now();

  -- 2. Traiter les commandes encore en attente
  for v_order in
    select id, created_at, scheduled_at, needs_manual
    from public.orders
    where status = 'en_attente'
      and (scheduled_at is null or scheduled_at <= now() + interval '45 minutes')
  loop
    if extract(epoch from (now() - v_order.created_at)) >= v_timeout_s then
      if not v_order.needs_manual then
        update public.orders set needs_manual = true where id = v_order.id;
      end if;
      continue;
    end if;

    select count(*), coalesce(max(wave), 0)
      into v_pending_count, v_max_wave
    from public.offers
    where order_id = v_order.id and state = 'pending';

    if v_pending_count = 0 then
      perform public.dispatch_order(v_order.id, least(3, v_max_wave + 1));
    end if;
  end loop;
end;
$$;

-- Acceptation atomique d'une offre : SELECT ... FOR UPDATE sur la commande garantit qu'un seul livreur gagne.
create or replace function public.accept_offer(p_offer_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_offer public.offers%rowtype;
  v_order public.orders%rowtype;
  v_driver public.drivers%rowtype;
begin
  select * into v_offer from public.offers where id = p_offer_id for update;
  if not found then
    raise exception 'Proposition introuvable.';
  end if;

  if auth.uid() is not null and v_offer.driver_id is distinct from auth.uid() and not public.is_admin() then
    raise exception 'Cette proposition ne vous est pas destinée.';
  end if;

  if v_offer.state <> 'pending' or v_offer.expires_at < now() then
    raise exception 'Cette proposition a expiré ou n''est plus disponible.';
  end if;

  select * into v_driver from public.drivers where id = v_offer.driver_id;
  if not found or v_driver.status <> 'valide' then
    raise exception 'Compte livreur non validé.';
  end if;

  -- Verrou exclusif sur la commande : empêche deux acceptations simultanées
  select * into v_order from public.orders where id = v_offer.order_id for update;
  if not found or v_order.status <> 'en_attente' then
    update public.offers set state = 'cancelled', responded_at = now() where id = p_offer_id;
    raise exception 'OFFER_ALREADY_TAKEN: Cette course a déjà été prise par un autre livreur.';
  end if;

  update public.orders
  set
    status = 'livreur_trouve',
    driver_id = v_offer.driver_id,
    accepted_at = now(),
    needs_manual = false
  where id = v_order.id
  returning * into v_order;

  update public.offers
  set state = 'accepted', responded_at = now()
  where id = p_offer_id;

  update public.offers
  set state = 'cancelled', responded_at = now()
  where order_id = v_order.id and id <> p_offer_id and state = 'pending';

  insert into public.order_events (order_id, status, actor_id, actor_role, note)
  values (v_order.id, 'livreur_trouve', v_offer.driver_id, 'livreur', 'Offre acceptée par le livreur');

  return v_order;
end;
$$;

create or replace function public.refuse_offer(p_offer_id uuid)
returns public.offers
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_offer public.offers%rowtype;
begin
  select * into v_offer from public.offers where id = p_offer_id for update;
  if not found then
    raise exception 'Proposition introuvable.';
  end if;

  if auth.uid() is not null and v_offer.driver_id is distinct from auth.uid() and not public.is_admin() then
    raise exception 'Cette proposition ne vous est pas destinée.';
  end if;

  update public.offers
  set state = 'refused', responded_at = now()
  where id = p_offer_id
  returning * into v_offer;

  update public.drivers
  set acceptance_rate = greatest(0, acceptance_rate - 1)
  where id = v_offer.driver_id;

  return v_offer;
end;
$$;

create or replace function public.set_online(p_online boolean)
returns public.drivers
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_driver public.drivers%rowtype;
begin
  select * into v_driver from public.drivers where id = auth.uid() for update;
  if not found then
    raise exception 'Dossier livreur introuvable.';
  end if;

  if p_online and v_driver.status <> 'valide' then
    raise exception 'Seul un livreur validé peut passer En ligne.';
  end if;

  update public.drivers
  set
    is_online = p_online,
    last_seen_at = case when p_online then now() else last_seen_at end
  where id = v_driver.id
  returning * into v_driver;

  return v_driver;
end;
$$;

create or replace function public.update_location(
  p_lat double precision,
  p_lng double precision,
  p_heading double precision default null
)
returns void
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_driver_id uuid := auth.uid();
  v_point extensions.geography(Point, 4326);
  v_active_order_id uuid;
begin
  if v_driver_id is null then
    raise exception 'Authentification requise.';
  end if;

  if p_lat is null or p_lng is null or p_lat < -90 or p_lat > 90 or p_lng < -180 or p_lng > 180 then
    raise exception 'Coordonnées GPS invalides.';
  end if;

  if not exists (
    select 1 from public.drivers where id = v_driver_id and status = 'valide'
  ) then
    raise exception 'Seul un livreur validé peut publier sa position GPS.';
  end if;

  v_point := extensions.ST_SetSRID(extensions.ST_MakePoint(p_lng, p_lat), 4326)::extensions.geography;

  update public.drivers
  set location = v_point, heading = p_heading, last_seen_at = now()
  where id = v_driver_id;

  select id into v_active_order_id
  from public.orders
  where driver_id = v_driver_id
    and status in ('livreur_trouve', 'arrive_ramassage', 'colis_recupere', 'en_route')
  order by accepted_at desc nulls last
  limit 1;

  if v_active_order_id is not null then
    insert into public.order_tracking (order_id, driver_id, point, heading, updated_at)
    values (v_active_order_id, v_driver_id, v_point, p_heading, now())
    on conflict (order_id) do update
      set point = excluded.point, heading = excluded.heading, updated_at = now();
  end if;

  insert into public.location_pings (driver_id, order_id, point, heading)
  values (v_driver_id, v_active_order_id, v_point, p_heading);
end;
$$;

revoke all on function public.nearby_drivers(extensions.geography, integer, public.vehicle_type, integer, uuid, boolean, bigint) from public;
grant execute on function public.nearby_drivers(extensions.geography, integer, public.vehicle_type, integer, uuid, boolean, bigint) to service_role;

revoke all on function public.dispatch_order(uuid, integer) from public;
grant execute on function public.dispatch_order(uuid, integer) to service_role;

revoke all on function public.dispatch_tick() from public;
grant execute on function public.dispatch_tick() to service_role;

revoke all on function public.accept_offer(uuid) from public;
grant execute on function public.accept_offer(uuid) to authenticated, service_role;

revoke all on function public.refuse_offer(uuid) from public;
grant execute on function public.refuse_offer(uuid) to authenticated, service_role;

revoke all on function public.set_online(boolean) from public;
grant execute on function public.set_online(boolean) to authenticated, service_role;

revoke all on function public.update_location(double precision, double precision, double precision) from public;
grant execute on function public.update_location(double precision, double precision, double precision) to authenticated, service_role;

-- Point d'entrée unique : crée la commande, calcule le prix côté serveur et lance immédiatement la vague 1
create or replace function public.create_and_dispatch_order(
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
set search_path = public, pg_temp
as $$
declare
  v_created jsonb;
  v_order_id uuid;
  v_offers_sent integer := 0;
begin
  v_created := public.create_order_atomic(
    p_vehicle, p_distance_m, p_duration_s, p_stops,
    p_payment_method, p_payer, p_category, p_note, p_options, p_scheduled_at, p_client_id
  );
  v_order_id := (v_created->>'id')::uuid;

  if p_scheduled_at is null or p_scheduled_at <= now() + interval '45 minutes' then
    v_offers_sent := public.dispatch_order(v_order_id, 1);
  end if;

  return v_created || jsonb_build_object('offers_sent', v_offers_sent);
end;
$$;

revoke all on function public.create_and_dispatch_order(public.vehicle_type, integer, integer, jsonb, public.payment_method, public.payer, text, text, jsonb, timestamptz, uuid) from public;
grant execute on function public.create_and_dispatch_order(public.vehicle_type, integer, integer, jsonb, public.payment_method, public.payer, text, text, jsonb, timestamptz, uuid) to authenticated, service_role;

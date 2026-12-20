-- 0011_functions_orders.sql
-- Vérité serveur du prix (compute_price), cycle de vie des commandes, annulation, réattribution et suivi public.

create or replace function public.compute_price(
  p_vehicle public.vehicle_type,
  p_distance_m integer,
  p_options jsonb default '{}'::jsonb,
  p_at timestamptz default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_rule public.pricing%rowtype;
  v_extra_stops integer;
  v_loading_help boolean;
  v_round_trip boolean;
  v_cod_amount bigint;
  v_driver_boost bigint;
  v_billed_km integer;
  v_extra_km integer;
  v_base_fcfa bigint;
  v_distance_fcfa bigint;
  v_extra_stops_fcfa bigint;
  v_loading_help_fcfa bigint;
  v_round_trip_fcfa bigint;
  v_options_fcfa bigint;
  v_subtotal_fcfa bigint;
  v_hour integer;
  v_is_night boolean := false;
  v_raw_service_total bigint;
  v_step integer;
  v_service_total_fcfa bigint;
  v_night_surcharge_fcfa bigint;
  v_commission_fcfa bigint;
  v_driver_earning_fcfa bigint;
  v_total_fcfa bigint;
  v_cod_fee_fcfa bigint;
begin
  if p_vehicle = 'camion' then
    raise exception 'Le véhicule « camion » est tarifé uniquement sur devis.';
  end if;

  if p_distance_m is null or p_distance_m < 0 then
    raise exception 'Distance invalide : % m', p_distance_m;
  end if;

  select * into v_rule from public.pricing where vehicle_type = p_vehicle;
  if not found then
    raise exception 'Tarif introuvable pour le véhicule : %', p_vehicle;
  end if;

  v_extra_stops := coalesce((p_options->>'extraStops')::integer, 0);
  if v_extra_stops < 0 then
    raise exception 'Nombre d''arrêts supplémentaires invalide : %', v_extra_stops;
  end if;

  v_loading_help := coalesce((p_options->>'loadingHelp')::boolean, false);
  v_round_trip := coalesce((p_options->>'roundTrip')::boolean, false);
  v_cod_amount := coalesce((p_options->>'codAmountFcfa')::bigint, 0);
  v_driver_boost := coalesce((p_options->>'driverBoostFcfa')::bigint, 0);

  if v_cod_amount < 0 then
    raise exception 'Montant d''encaissement négatif interdit.';
  end if;
  if v_driver_boost < 0 then
    raise exception 'Bonus livreur négatif interdit.';
  end if;

  v_billed_km := ceil(p_distance_m::numeric / 1000.0)::integer;
  v_extra_km := greatest(0, v_billed_km - v_rule.included_km);

  v_base_fcfa := v_rule.base_fcfa;
  v_distance_fcfa := v_extra_km * v_rule.per_km_fcfa;
  v_extra_stops_fcfa := v_extra_stops * v_rule.extra_stop_fcfa;

  v_loading_help_fcfa := case when v_loading_help then 2000 else 0 end;
  v_round_trip_fcfa := case
    when v_round_trip then round(((v_base_fcfa + v_distance_fcfa) * 60)::numeric / 100.0)::bigint
    else 0
  end;
  v_options_fcfa := v_loading_help_fcfa + v_round_trip_fcfa;

  v_subtotal_fcfa := v_base_fcfa + v_distance_fcfa + v_extra_stops_fcfa + v_options_fcfa;

  if p_at is not null then
    v_hour := extract(hour from (p_at at time zone 'UTC'))::integer;
    if v_rule.night_start_hour > v_rule.night_end_hour then
      v_is_night := (v_hour >= v_rule.night_start_hour or v_hour < v_rule.night_end_hour);
    else
      v_is_night := (v_hour >= v_rule.night_start_hour and v_hour < v_rule.night_end_hour);
    end if;
  end if;

  v_raw_service_total := case
    when v_is_night then round(v_subtotal_fcfa::numeric * v_rule.night_multiplier)::bigint
    else v_subtotal_fcfa
  end;

  v_step := greatest(1, v_rule.rounding_step_fcfa);
  v_service_total_fcfa := (ceil(v_raw_service_total::numeric / v_step) * v_step)::bigint;
  v_night_surcharge_fcfa := case when v_is_night then v_service_total_fcfa - v_subtotal_fcfa else 0 end;

  v_commission_fcfa := round((v_service_total_fcfa::numeric * v_rule.commission_pct) / 100.0)::bigint;
  v_driver_earning_fcfa := v_service_total_fcfa - v_commission_fcfa + v_driver_boost;
  v_total_fcfa := v_service_total_fcfa + v_driver_boost;
  v_cod_fee_fcfa := case when v_cod_amount > 0 then v_rule.cod_fee_fcfa else 0 end;

  return jsonb_build_object(
    'vehicleType', p_vehicle,
    'distanceMeters', p_distance_m,
    'billedKm', v_billed_km,
    'extraKm', v_extra_km,
    'baseFcfa', v_base_fcfa,
    'distanceFcfa', v_distance_fcfa,
    'extraStopsFcfa', v_extra_stops_fcfa,
    'optionsFcfa', v_options_fcfa,
    'subtotalFcfa', v_subtotal_fcfa,
    'isNight', v_is_night,
    'nightMultiplier', case when v_is_night then v_rule.night_multiplier else 1 end,
    'nightSurchargeFcfa', v_night_surcharge_fcfa,
    'driverBoostFcfa', v_driver_boost,
    'serviceTotalFcfa', v_service_total_fcfa,
    'totalFcfa', v_total_fcfa,
    'commissionPct', v_rule.commission_pct,
    'commissionFcfa', v_commission_fcfa,
    'driverEarningFcfa', v_driver_earning_fcfa,
    'codFeeFcfa', v_cod_fee_fcfa
  );
end;
$$;

-- Création atomique d'une commande (recalcule le prix côté serveur, hache le code PIN 4 chiffres).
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

  select active into v_rule_active from public.pricing where vehicle_type = p_vehicle;
  if not coalesce(v_rule_active, false) then
    raise exception 'Ce type de véhicule n''est pas encore actif pour la commande.';
  end if;

  -- Plancher de distance serveur calculé depuis les coordonnées PostGIS réelles (anti-falsification)
  for v_stop in select * from jsonb_array_elements(p_stops) loop
    v_curr_point := extensions.ST_SetSRID(
      extensions.ST_MakePoint(
        (v_stop->'point'->>'lng')::double precision,
        (v_stop->'point'->>'lat')::double precision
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

  v_quote := public.compute_price(p_vehicle, v_effective_distance_m, p_options, coalesce(p_scheduled_at, now()));

  -- Code PIN 4 chiffres généré via CSPRNG (gen_random_bytes)
  v_rand_bytes := extensions.gen_random_bytes(2);
  v_pin := lpad(
    (1000 + ((get_byte(v_rand_bytes, 0) * 256 + get_byte(v_rand_bytes, 1)) % 9000))::text,
    4,
    '0'
  );

  insert into public.orders (
    client_id,
    vehicle_type,
    status,
    distance_m,
    duration_s,
    price_fcfa,
    options,
    options_fcfa,
    commission_fcfa,
    driver_earning_fcfa,
    tip_fcfa,
    cod_amount_fcfa,
    cod_fee_fcfa,
    payment_method,
    payer,
    category,
    note,
    delivery_code_hash,
    scheduled_at
  ) values (
    v_client_id,
    p_vehicle,
    'en_attente',
    v_effective_distance_m,
    greatest(60, coalesce(p_duration_s, 600)),
    (v_quote->>'totalFcfa')::bigint,
    coalesce(p_options, '{}'::jsonb),
    (v_quote->>'optionsFcfa')::bigint + (v_quote->>'extraStopsFcfa')::bigint,
    (v_quote->>'commissionFcfa')::bigint,
    (v_quote->>'driverEarningFcfa')::bigint,
    (v_quote->>'driverBoostFcfa')::bigint,
    coalesce((p_options->>'codAmountFcfa')::bigint, 0),
    (v_quote->>'codFeeFcfa')::bigint,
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
      order_id,
      seq,
      kind,
      commune,
      point,
      landmark_text,
      address_text,
      contact_name,
      contact_phone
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
    'Commande créée et diffusée aux livreurs proches'
  );

  return jsonb_build_object(
    'id', v_order.id,
    'order_id', v_order.id,
    'public_ref', v_order.public_ref,
    'tracking_token', v_order.tracking_token,
    'price_fcfa', v_order.price_fcfa,
    'delivery_code', v_pin
  );
end;
$$;

-- Transitions de course strictement contrôlées côté serveur
create or replace function public.transition_order(
  p_order_id uuid,
  p_to_status public.order_status,
  p_lat double precision default null,
  p_lng double precision default null,
  p_photo_path text default null,
  p_note text default null,
  p_client_event_id text default null
)
returns public.orders
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_actor_id uuid := auth.uid();
  v_actor_role public.user_role;
  v_point extensions.geography(Point, 4326) := null;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Commande introuvable.';
  end if;

  -- Idempotence file hors ligne livreur
  if p_client_event_id is not null and exists (
    select 1 from public.order_events
    where order_id = p_order_id and client_event_id = p_client_event_id
  ) then
    return v_order;
  end if;

  if current_user in ('postgres', 'supabase_admin', 'service_role') and v_actor_id is null then
    v_actor_role := 'admin';
  else
    v_actor_role := public.current_user_role();
    if v_actor_role is null then
      raise exception 'Authentification requise.';
    end if;

    if v_actor_role = 'livreur' and v_order.driver_id is distinct from v_actor_id then
      raise exception 'Seul le livreur assigné peut faire avancer cette course.';
    elsif v_actor_role = 'client' and v_order.client_id is distinct from v_actor_id then
      raise exception 'Action interdite sur une course d''un autre client.';
    elsif v_actor_role = 'client' and p_to_status not in ('annule', 'en_attente') then
      raise exception 'Transition réservée au livreur ou à l''administration.';
    end if;
  end if;

  if not exists (
    select 1 from public.order_transitions
    where from_status = v_order.status and to_status = p_to_status
  ) then
    raise exception 'Transition de course interdite : % → %', v_order.status, p_to_status;
  end if;

  if p_to_status = 'colis_recupere' and nullif(trim(coalesce(p_photo_path, '')), '') is null then
    raise exception 'La photo du colis au ramassage est obligatoire.';
  end if;

  if p_to_status = 'echec' and nullif(trim(coalesce(p_photo_path, '')), '') is null then
    raise exception 'Une photo justificative est obligatoire pour déclarer un échec de livraison.';
  end if;

  if p_lat is not null and p_lng is not null then
    v_point := extensions.ST_SetSRID(extensions.ST_MakePoint(p_lng, p_lat), 4326)::extensions.geography;
  end if;

  update public.orders
  set
    status = p_to_status,
    picked_up_at = case when p_to_status = 'colis_recupere' then now() else picked_up_at end,
    delivered_at = case when p_to_status = 'livre' then now() else delivered_at end,
    driver_id = case when p_to_status = 'en_attente' then null else driver_id end,
    accepted_at = case when p_to_status = 'en_attente' then null else accepted_at end
  where id = p_order_id
  returning * into v_order;

  insert into public.order_events (
    order_id, status, actor_id, actor_role, point, photo_path, note, client_event_id
  ) values (
    p_order_id, p_to_status, v_actor_id, v_actor_role, v_point, p_photo_path, p_note, p_client_event_id
  );

  return v_order;
end;
$$;

-- Annulation côté client selon les règles serveur (< 2 min ou en_attente gratuit, 500 FCFA sinon, interdite dès colis_recupere).
create or replace function public.cancel_order(
  p_order_id uuid,
  p_reason text default 'Annulée par le client'
)
returns public.orders
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_actor_id uuid := auth.uid();
  v_is_admin boolean := public.is_admin();
  v_window_s integer := 120;
  v_fee_fcfa bigint := 0;
  v_default_fee bigint := 500;
  v_elapsed_s double precision;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Commande introuvable.';
  end if;

  if not v_is_admin and v_order.client_id is distinct from v_actor_id then
    raise exception 'Vous ne pouvez annuler que vos propres commandes.';
  end if;

  if v_order.status not in ('en_attente', 'livreur_trouve', 'arrive_ramassage') then
    raise exception 'Annulation impossible une fois le colis récupéré ou la course terminée.';
  end if;

  select coalesce((value)::integer, 120) into v_window_s
  from public.app_settings where key = 'free_cancel_window_s';

  select coalesce((value)::bigint, 500) into v_default_fee
  from public.app_settings where key = 'cancel_fee_fcfa';

  v_elapsed_s := extract(epoch from (now() - v_order.created_at));
  if v_order.status <> 'en_attente' and v_elapsed_s >= v_window_s and not v_is_admin then
    v_fee_fcfa := v_default_fee;
  end if;

  update public.orders
  set
    status = 'annule',
    cancel_fee_fcfa = v_fee_fcfa,
    cancel_reason = coalesce(nullif(trim(p_reason), ''), 'Annulée par le client')
  where id = p_order_id
  returning * into v_order;

  update public.offers
  set state = 'cancelled', responded_at = now()
  where order_id = p_order_id and state = 'pending';

  insert into public.order_events (order_id, status, actor_id, actor_role, note)
  values (
    p_order_id,
    'annule',
    v_actor_id,
    case when v_is_admin then 'admin'::public.user_role else 'client'::public.user_role end,
    case when v_fee_fcfa > 0 then p_reason || ' (frais ' || v_fee_fcfa || ' FCFA)' else p_reason end
  );

  return v_order;
end;
$$;

-- Changement de livreur avant arrivée au point de ramassage
create or replace function public.reassign_driver(
  p_order_id uuid,
  p_reason text default 'Changement de livreur demandé par le client'
)
returns public.orders
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_actor_id uuid := auth.uid();
  v_is_admin boolean := public.is_admin();
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Commande introuvable.';
  end if;

  if not v_is_admin and v_order.client_id is distinct from v_actor_id then
    raise exception 'Action réservée au client de la commande ou au dispatch.';
  end if;

  if v_order.status <> 'livreur_trouve' then
    raise exception 'Le changement de livreur est possible uniquement avant l''arrivée au point de ramassage.';
  end if;

  update public.orders
  set status = 'en_attente', driver_id = null, accepted_at = null
  where id = p_order_id
  returning * into v_order;

  insert into public.order_events (order_id, status, actor_id, actor_role, note)
  values (
    p_order_id,
    'en_attente',
    v_actor_id,
    case when v_is_admin then 'admin'::public.user_role else 'client'::public.user_role end,
    p_reason
  );

  insert into public.order_messages (order_id, sender_id, sender_role, sender_name, body)
  values (
    p_order_id,
    null,
    'system',
    'Bôrô',
    'Recherche d''un nouveau livreur proche en cours…'
  );

  return v_order;
end;
$$;

-- Ajout d'un pourboire / bonus volontaire (100 % versé au livreur)
create or replace function public.add_order_tip(
  p_order_id uuid,
  p_tip_fcfa bigint
)
returns public.orders
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
begin
  if p_tip_fcfa is null or p_tip_fcfa <= 0 then
    raise exception 'Le montant du pourboire doit être strictement positif.';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Commande introuvable.';
  end if;

  if v_order.client_id is distinct from auth.uid() and not public.is_admin() then
    raise exception 'Seul le client de la commande peut ajouter un pourboire.';
  end if;

  update public.orders
  set
    tip_fcfa = tip_fcfa + p_tip_fcfa,
    driver_earning_fcfa = driver_earning_fcfa + p_tip_fcfa
  where id = p_order_id
  returning * into v_order;

  return v_order;
end;
$$;

-- Vue publique réduite pour le lien de suivi WhatsApp (/suivi?t=...) : AUCUN téléphone privé exposé (ARTCI).
create or replace function public.get_tracking(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_driver_first_name text;
  v_driver_plate text;
  v_pickup jsonb;
  v_dropoff jsonb;
  v_tracking jsonb;
  v_events jsonb;
begin
  select * into v_order from public.orders where tracking_token = p_token;
  if not found then
    return null;
  end if;

  if v_order.driver_id is not null then
    select split_part(p.full_name, ' ', 1), d.plate
      into v_driver_first_name, v_driver_plate
    from public.drivers d
    join public.profiles p on p.id = d.id
    where d.id = v_order.driver_id;
  end if;

  select jsonb_build_object(
    'commune', s.commune,
    'lat', extensions.ST_Y(s.point::extensions.geometry),
    'lng', extensions.ST_X(s.point::extensions.geometry)
  ) into v_pickup
  from public.order_stops s
  where s.order_id = v_order.id and s.kind = 'pickup'
  order by s.seq asc
  limit 1;

  select jsonb_build_object(
    'commune', s.commune,
    'lat', extensions.ST_Y(s.point::extensions.geometry),
    'lng', extensions.ST_X(s.point::extensions.geometry)
  ) into v_dropoff
  from public.order_stops s
  where s.order_id = v_order.id and s.kind = 'dropoff'
  order by s.seq desc
  limit 1;

  select jsonb_build_object(
    'lat', extensions.ST_Y(t.point::extensions.geometry),
    'lng', extensions.ST_X(t.point::extensions.geometry),
    'heading', t.heading,
    'updated_at', t.updated_at
  ) into v_tracking
  from public.order_tracking t
  where t.order_id = v_order.id;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'status', e.status,
      'created_at', e.created_at
    ) order by e.created_at asc
  ), '[]'::jsonb)
  into v_events
  from public.order_events e
  where e.order_id = v_order.id;

  return jsonb_build_object(
    'public_ref', v_order.public_ref,
    'status', v_order.status,
    'vehicle_type', v_order.vehicle_type,
    'distance_m', v_order.distance_m,
    'driver_first_name', v_driver_first_name,
    'driver_plate', v_driver_plate,
    'pickup', v_pickup,
    'dropoff', v_dropoff,
    'tracking', v_tracking,
    'events', v_events
  );
end;
$$;

revoke all on function public.compute_price(public.vehicle_type, integer, jsonb, timestamptz) from public;
grant execute on function public.compute_price(public.vehicle_type, integer, jsonb, timestamptz) to anon, authenticated, service_role;

revoke all on function public.create_order_atomic(public.vehicle_type, integer, integer, jsonb, public.payment_method, public.payer, text, text, jsonb, timestamptz, uuid) from public;
grant execute on function public.create_order_atomic(public.vehicle_type, integer, integer, jsonb, public.payment_method, public.payer, text, text, jsonb, timestamptz, uuid) to authenticated, service_role;

revoke all on function public.transition_order(uuid, public.order_status, double precision, double precision, text, text, text) from public;
grant execute on function public.transition_order(uuid, public.order_status, double precision, double precision, text, text, text) to authenticated, service_role;

revoke all on function public.cancel_order(uuid, text) from public;
grant execute on function public.cancel_order(uuid, text) to authenticated, service_role;

revoke all on function public.reassign_driver(uuid, text) from public;
grant execute on function public.reassign_driver(uuid, text) to authenticated, service_role;

revoke all on function public.add_order_tip(uuid, bigint) from public;
grant execute on function public.add_order_tip(uuid, bigint) to authenticated, service_role;

revoke all on function public.get_tracking(text) from public;
grant execute on function public.get_tracking(text) to anon, authenticated, service_role;

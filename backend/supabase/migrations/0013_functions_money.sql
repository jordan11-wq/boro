-- 0013_functions_money.sql
-- Seule porte d'entrée de l'argent : grand livre en partie double idempotent (post_transaction) et règlement de course (settle_order).

create or replace function public.ensure_wallet(
  p_owner_id uuid,
  p_kind public.wallet_kind
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_wallet_id uuid;
begin
  select id into v_wallet_id
  from public.wallets
  where owner_id is not distinct from p_owner_id
    and kind = p_kind;

  if v_wallet_id is not null then
    return v_wallet_id;
  end if;

  insert into public.wallets (owner_id, kind, balance_fcfa)
  values (p_owner_id, p_kind, 0)
  on conflict (owner_id, kind) do nothing
  returning id into v_wallet_id;

  if v_wallet_id is null then
    select id into v_wallet_id
    from public.wallets
    where owner_id is not distinct from p_owner_id
      and kind = p_kind;
  end if;

  return v_wallet_id;
end;
$$;

-- Poste une transaction idempotente en partie double et met à jour les soldes en cache.
-- Format de p_lines : [{"wallet_id": "<uuid>", "amount_fcfa": 1000}, {"wallet_id": "<uuid>", "amount_fcfa": -1000}]
create or replace function public.post_transaction(
  p_kind public.txn_kind,
  p_order_id uuid,
  p_idempotency_key text,
  p_lines jsonb,
  p_memo text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_existing_id uuid;
  v_txn_id uuid;
  v_line jsonb;
  v_wallet_id uuid;
  v_amount bigint;
  v_sum bigint := 0;
begin
  if nullif(trim(coalesce(p_idempotency_key, '')), '') is null then
    raise exception 'idempotency_key obligatoire.';
  end if;

  select id into v_existing_id
  from public.transactions
  where idempotency_key = p_idempotency_key;

  if v_existing_id is not null then
    return v_existing_id;
  end if;

  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) < 2 then
    raise exception 'Une transaction requiert au moins 2 écritures (partie double).';
  end if;

  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_amount := (v_line->>'amount_fcfa')::bigint;
    if v_amount is null or v_amount = 0 then
      raise exception 'Montant de ligne invalide (doit être un entier FCFA non nul).';
    end if;
    v_sum := v_sum + v_amount;
  end loop;

  if v_sum <> 0 then
    raise exception 'Écriture rejetée : somme = % FCFA (doit être exactement 0 FCFA).', v_sum;
  end if;

  insert into public.transactions (kind, order_id, idempotency_key, created_by, memo)
  values (p_kind, p_order_id, p_idempotency_key, auth.uid(), p_memo)
  returning id into v_txn_id;

  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_wallet_id := (v_line->>'wallet_id')::uuid;
    v_amount := (v_line->>'amount_fcfa')::bigint;

    insert into public.transaction_lines (transaction_id, wallet_id, amount_fcfa)
    values (v_txn_id, v_wallet_id, v_amount);

    update public.wallets
    set balance_fcfa = balance_fcfa + v_amount
    where id = v_wallet_id;
  end loop;

  return v_txn_id;
end;
$$;

-- Règlement financier automatique à la remise du colis (prépayé, espèces, encaissement COD).
create or replace function public.settle_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_platform_cash uuid;
  v_platform_revenue uuid;
  v_driver_main uuid;
  v_driver_cod_debt uuid;
  v_seller_payable uuid;
  v_seller_net bigint;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Commande introuvable.';
  end if;

  if v_order.status <> 'livre' then
    raise exception 'Le règlement ne s''applique qu''aux courses livrées.';
  end if;

  if v_order.driver_id is null then
    raise exception 'Aucun livreur assigné à la commande %.', p_order_id;
  end if;

  v_platform_cash := public.ensure_wallet(null, 'platform_cash');
  v_platform_revenue := public.ensure_wallet(null, 'platform_revenue');
  v_driver_main := public.ensure_wallet(v_order.driver_id, 'driver_main');

  if v_order.payment_method = 'especes' then
    -- Course en espèces : le livreur garde le cash et la commission est débitée de son portefeuille crédit.
    if v_order.commission_fcfa > 0 then
      perform public.post_transaction(
        'commission_especes',
        v_order.id,
        'settle:cash:' || v_order.id::text,
        jsonb_build_array(
          jsonb_build_object('wallet_id', v_driver_main, 'amount_fcfa', -v_order.commission_fcfa),
          jsonb_build_object('wallet_id', v_platform_revenue, 'amount_fcfa', v_order.commission_fcfa)
        ),
        'Commission espèces course ' || v_order.public_ref
      );
    end if;
  else
    -- Course prépayée (Wave / Mobile Money / Portefeuille) : redistribution depuis platform_cash
    perform public.post_transaction(
      'course_prepayee',
      v_order.id,
      'settle:prepaid:' || v_order.id::text,
      jsonb_build_array(
        jsonb_build_object('wallet_id', v_platform_cash, 'amount_fcfa', -(v_order.driver_earning_fcfa + v_order.commission_fcfa)),
        jsonb_build_object('wallet_id', v_driver_main, 'amount_fcfa', v_order.driver_earning_fcfa),
        jsonb_build_object('wallet_id', v_platform_revenue, 'amount_fcfa', v_order.commission_fcfa)
      ),
      'Règlement prépayé course ' || v_order.public_ref
    );
  end if;

  -- Encaissement à la livraison (COD) pour les comptes vendeurs
  if v_order.cod_amount_fcfa > 0 then
    v_driver_cod_debt := public.ensure_wallet(v_order.driver_id, 'driver_cod_debt');
    v_seller_payable := public.ensure_wallet(v_order.client_id, 'seller_payable');
    v_seller_net := greatest(0, v_order.cod_amount_fcfa - v_order.cod_fee_fcfa);

    if v_order.cod_fee_fcfa > 0 then
      perform public.post_transaction(
        'encaissement',
        v_order.id,
        'settle:cod:' || v_order.id::text,
        jsonb_build_array(
          jsonb_build_object('wallet_id', v_driver_cod_debt, 'amount_fcfa', -v_order.cod_amount_fcfa),
          jsonb_build_object('wallet_id', v_seller_payable, 'amount_fcfa', v_seller_net),
          jsonb_build_object('wallet_id', v_platform_revenue, 'amount_fcfa', v_order.cod_fee_fcfa)
        ),
        'Encaissement COD course ' || v_order.public_ref
      );
    else
      perform public.post_transaction(
        'encaissement',
        v_order.id,
        'settle:cod:' || v_order.id::text,
        jsonb_build_array(
          jsonb_build_object('wallet_id', v_driver_cod_debt, 'amount_fcfa', -v_order.cod_amount_fcfa),
          jsonb_build_object('wallet_id', v_seller_payable, 'amount_fcfa', v_order.cod_amount_fcfa)
        ),
        'Encaissement COD course ' || v_order.public_ref
      );
    end if;
  end if;

  update public.drivers
  set deliveries_count = deliveries_count + 1
  where id = v_order.driver_id;
end;
$$;

-- Vérification du code PIN à 4 chiffres + photo de remise + règlement automatique (max 5 essais).
-- Retourne JSONB {ok, attempts, error, order_id, status} afin de COMMIT l'incrément d'essais même en cas d'échec.
create or replace function public.verify_delivery_code(
  p_order_id uuid,
  p_code text,
  p_photo_path text,
  p_cod_confirmed boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_attempts integer;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Commande introuvable.');
  end if;

  if auth.uid() is not null and v_order.driver_id is distinct from auth.uid() and not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Seul le livreur assigné peut valider la remise.');
  end if;

  if v_order.status <> 'en_route' then
    return jsonb_build_object('ok', false, 'error', 'La course doit être en statut en_route pour valider la remise.');
  end if;

  if nullif(trim(coalesce(p_photo_path, '')), '') is null then
    return jsonb_build_object('ok', false, 'error', 'La photo de remise du colis est obligatoire.');
  end if;

  if v_order.cod_amount_fcfa > 0 and not p_cod_confirmed then
    return jsonb_build_object('ok', false, 'error', 'Veuillez confirmer l''encaissement du montant en espèces.');
  end if;

  if v_order.delivery_code_attempts >= 5 then
    return jsonb_build_object(
      'ok', false,
      'attempts', v_order.delivery_code_attempts,
      'error', 'Nombre maximal de 5 essais dépassé. Contactez le support Bôrô.'
    );
  end if;

  if extensions.crypt(trim(coalesce(p_code, '')), v_order.delivery_code_hash) <> v_order.delivery_code_hash then
    update public.orders
    set delivery_code_attempts = delivery_code_attempts + 1
    where id = p_order_id
    returning delivery_code_attempts into v_attempts;

    return jsonb_build_object(
      'ok', false,
      'attempts', v_attempts,
      'error', format('Code de remise incorrect (%s / 5 essais).', v_attempts)
    );
  end if;

  update public.orders
  set status = 'livre', delivered_at = now()
  where id = p_order_id
  returning * into v_order;

  insert into public.order_events (order_id, status, actor_id, actor_role, photo_path, note)
  values (
    p_order_id,
    'livre',
    coalesce(auth.uid(), v_order.driver_id),
    'livreur',
    p_photo_path,
    'Code à 4 chiffres vérifié + photo de remise enregistrée'
  );

  perform public.settle_order(p_order_id);

  return jsonb_build_object(
    'ok', true,
    'order_id', v_order.id,
    'public_ref', v_order.public_ref,
    'status', v_order.status
  );
end;
$$;

revoke all on function public.ensure_wallet(uuid, public.wallet_kind) from public;
grant execute on function public.ensure_wallet(uuid, public.wallet_kind) to service_role;

revoke all on function public.post_transaction(public.txn_kind, uuid, text, jsonb, text) from public;
grant execute on function public.post_transaction(public.txn_kind, uuid, text, jsonb, text) to service_role;

revoke all on function public.settle_order(uuid) from public;
grant execute on function public.settle_order(uuid) to service_role;

revoke all on function public.verify_delivery_code(uuid, text, text, boolean) from public;
grant execute on function public.verify_delivery_code(uuid, text, text, boolean) to authenticated, service_role;

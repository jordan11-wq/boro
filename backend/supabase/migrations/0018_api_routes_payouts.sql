-- 0018_api_routes_payouts.sql
-- Cache Google Routes API (24 h), demandes/traitements de retraits atomiques,
-- règlement webhook CinetPay et clôture support avec remboursement idempotent.

-- 1. Cache d'itinéraires Google Routes (accessible uniquement par service_role)
create table public.route_cache (
  cache_key text primary key,
  distance_m integer not null check (distance_m >= 100),
  duration_s integer not null check (duration_s >= 60),
  source text not null default 'google_routes' check (source in ('google_routes', 'openrouteservice', 'haversine')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.route_cache enable row level security;
-- Zéro policy pour anon / authenticated : lecture/écriture réservées à service_role.

create index idx_route_cache_expires on public.route_cache (expires_at);

do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    perform cron.schedule(
      'boro-purge-route-cache',
      '30 * * * *',
      'delete from public.route_cache where expires_at < now();'
    );
  end if;
exception
  when others then
    raise notice 'pg_cron route_cache cleanup skipped: %', sqlerrm;
end;
$$;

-- 2. Demande de retrait atomique (verrouille le portefeuille pour empêcher toute double dépense)
create or replace function public.create_payout_request(
  p_amount_fcfa bigint,
  p_momo_number text default null,
  p_momo_operator text default null
)
returns public.payouts
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_driver public.drivers%rowtype;
  v_wallet_kind public.wallet_kind;
  v_beneficiary_kind text;
  v_txn_kind public.txn_kind;
  v_wallet public.wallets%rowtype;
  v_platform_cash uuid;
  v_momo_number text;
  v_momo_operator text;
  v_payout public.payouts%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentification requise.';
  end if;

  if p_amount_fcfa is null or p_amount_fcfa < 1000 or p_amount_fcfa > 5000000 then
    raise exception 'Montant de retrait invalide (minimum 1 000 FCFA).';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found then
    raise exception 'Profil introuvable.';
  end if;

  if v_profile.role = 'livreur' then
    select * into v_driver from public.drivers where id = v_uid;
    if not found or v_driver.status <> 'valide' then
      raise exception 'Seul un livreur validé peut demander un retrait.';
    end if;
    v_wallet_kind := 'driver_main';
    v_beneficiary_kind := 'driver';
    v_txn_kind := 'retrait';
    v_momo_number := coalesce(nullif(trim(coalesce(p_momo_number, '')), ''), v_driver.momo_number);
    v_momo_operator := coalesce(nullif(trim(coalesce(p_momo_operator, '')), ''), v_driver.momo_operator);
  else
    v_wallet_kind := 'seller_payable';
    v_beneficiary_kind := 'seller';
    v_txn_kind := 'reversement_vendeur';
    v_momo_number := coalesce(nullif(trim(coalesce(p_momo_number, '')), ''), v_profile.phone);
    v_momo_operator := coalesce(nullif(trim(coalesce(p_momo_operator, '')), ''), 'Wave');
  end if;

  if v_momo_number !~ '^\+225[0-9]{10}$' then
    raise exception 'Numéro Mobile Money +225 invalide.';
  end if;

  perform public.ensure_wallet(v_uid, v_wallet_kind);
  select * into v_wallet
  from public.wallets
  where owner_id = v_uid and kind = v_wallet_kind
  for update;

  if v_wallet.balance_fcfa < p_amount_fcfa then
    raise exception 'Solde insuffisant (% FCFA disponibles).', v_wallet.balance_fcfa;
  end if;

  insert into public.payouts (
    beneficiary_id,
    beneficiary_kind,
    amount_fcfa,
    momo_number,
    momo_operator,
    status
  ) values (
    v_uid,
    v_beneficiary_kind,
    p_amount_fcfa,
    v_momo_number,
    v_momo_operator,
    'demande'
  )
  returning * into v_payout;

  v_platform_cash := public.ensure_wallet(null, 'platform_cash');

  perform public.post_transaction(
    v_txn_kind,
    null,
    'payout:req:' || v_payout.id::text,
    jsonb_build_array(
      jsonb_build_object('wallet_id', v_wallet.id, 'amount_fcfa', -p_amount_fcfa),
      jsonb_build_object('wallet_id', v_platform_cash, 'amount_fcfa', p_amount_fcfa)
    ),
    'Demande de retrait ' || v_momo_operator || ' (' || v_momo_number || ')'
  );

  return v_payout;
end;
$$;

-- 3. Traitement comptable d'un retrait (envoye ou echoue avec recrédit automatique idempotent)
create or replace function public.process_payout_admin(
  p_payout_id uuid,
  p_status public.payout_status,
  p_provider_ref text default null,
  p_failure_reason text default null
)
returns public.payouts
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_payout public.payouts%rowtype;
  v_wallet_kind public.wallet_kind;
  v_beneficiary_wallet uuid;
  v_platform_cash uuid;
begin
  if auth.uid() is not null and not public.is_admin('comptable') then
    raise exception 'Permission comptable ou super_admin requise.';
  end if;

  if p_status not in ('envoye', 'echoue') then
    raise exception 'Statut final invalide (envoye ou echoue attendu).';
  end if;

  select * into v_payout from public.payouts where id = p_payout_id for update;
  if not found then
    raise exception 'Demande de retrait introuvable.';
  end if;

  if v_payout.status <> 'demande' then
    raise exception 'Cette demande de retrait a déjà été traitée (%).', v_payout.status;
  end if;

  update public.payouts
  set
    status = p_status,
    provider_ref = coalesce(nullif(trim(coalesce(p_provider_ref, '')), ''), provider_ref),
    failure_reason = case when p_status = 'echoue' then nullif(trim(coalesce(p_failure_reason, '')), '') else null end,
    processed_by = auth.uid()
  where id = p_payout_id
  returning * into v_payout;

  if p_status = 'echoue' then
    v_wallet_kind := case when v_payout.beneficiary_kind = 'driver' then 'driver_main' else 'seller_payable' end;
    v_beneficiary_wallet := public.ensure_wallet(v_payout.beneficiary_id, v_wallet_kind);
    v_platform_cash := public.ensure_wallet(null, 'platform_cash');

    perform public.post_transaction(
      'ajustement',
      null,
      'payout:revert:' || v_payout.id::text,
      jsonb_build_array(
        jsonb_build_object('wallet_id', v_beneficiary_wallet, 'amount_fcfa', v_payout.amount_fcfa),
        jsonb_build_object('wallet_id', v_platform_cash, 'amount_fcfa', -v_payout.amount_fcfa)
      ),
      'Annulation retrait échoué #' || v_payout.id::text
    );
  end if;

  return v_payout;
end;
$$;

-- 4. Règlement atomique et idempotent d'un paiement CinetPay confirmé par webhook
create or replace function public.settle_cinetpay_payment(
  p_provider_ref text,
  p_verified_amount bigint,
  p_raw jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_payment public.payments%rowtype;
  v_purpose text;
  v_role public.user_role;
  v_target_wallet uuid;
  v_platform_cash uuid;
begin
  select * into v_payment
  from public.payments
  where provider_ref = p_provider_ref
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND');
  end if;

  if v_payment.status = 'succeeded' then
    return jsonb_build_object('ok', true, 'idempotent', true, 'payment_id', v_payment.id);
  end if;

  if p_verified_amount <> v_payment.amount_fcfa then
    update public.payments
    set status = 'failed', raw = coalesce(raw, '{}'::jsonb) || jsonb_build_object('webhook_check', p_raw)
    where id = v_payment.id;
    return jsonb_build_object('ok', false, 'code', 'AMOUNT_MISMATCH');
  end if;

  update public.payments
  set status = 'succeeded', raw = coalesce(raw, '{}'::jsonb) || jsonb_build_object('webhook_check', p_raw)
  where id = v_payment.id;

  v_purpose := coalesce(v_payment.raw->>'purpose', case when v_payment.order_id is not null then 'order_payment' else 'wallet_topup' end);
  v_platform_cash := public.ensure_wallet(null, 'platform_cash');

  if v_payment.order_id is not null and v_purpose = 'order_payment' then
    update public.orders
    set paid_at = coalesce(paid_at, now())
    where id = v_payment.order_id;
  elsif v_purpose = 'cod_settlement' then
    v_target_wallet := public.ensure_wallet(v_payment.user_id, 'driver_cod_debt');
    perform public.post_transaction(
      'reversement_encaissement',
      null,
      'cinetpay:' || v_payment.provider_ref,
      jsonb_build_array(
        jsonb_build_object('wallet_id', v_target_wallet, 'amount_fcfa', v_payment.amount_fcfa),
        jsonb_build_object('wallet_id', v_platform_cash, 'amount_fcfa', -v_payment.amount_fcfa)
      ),
      'Reversement COD Mobile Money (' || v_payment.provider_ref || ')'
    );
  else
    select role into v_role from public.profiles where id = v_payment.user_id;
    v_target_wallet := public.ensure_wallet(
      v_payment.user_id,
      case when v_role = 'livreur' then 'driver_main'::public.wallet_kind else 'client_main'::public.wallet_kind end
    );
    perform public.post_transaction(
      'recharge',
      null,
      'cinetpay:' || v_payment.provider_ref,
      jsonb_build_array(
        jsonb_build_object('wallet_id', v_target_wallet, 'amount_fcfa', v_payment.amount_fcfa),
        jsonb_build_object('wallet_id', v_platform_cash, 'amount_fcfa', -v_payment.amount_fcfa)
      ),
      'Recharge Mobile Money (' || v_payment.provider_ref || ')'
    );
  end if;

  return jsonb_build_object('ok', true, 'idempotent', false, 'payment_id', v_payment.id, 'purpose', v_purpose);
end;
$$;

-- 5. Clôture d'un signalement support avec remboursement idempotent sur le portefeuille client
create or replace function public.resolve_report_admin(
  p_report_id uuid,
  p_resolution text,
  p_refund_fcfa bigint default 0
)
returns public.reports
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_report public.reports%rowtype;
  v_client_wallet uuid;
  v_platform_revenue uuid;
begin
  if auth.uid() is not null and not public.is_admin('support') then
    raise exception 'Permission support ou super_admin requise.';
  end if;

  if p_refund_fcfa is null or p_refund_fcfa < 0 or p_refund_fcfa > 500000 then
    raise exception 'Montant de remboursement invalide.';
  end if;

  select * into v_report from public.reports where id = p_report_id for update;
  if not found then
    raise exception 'Signalement introuvable.';
  end if;

  if v_report.status = 'resolu' then
    raise exception 'Ce signalement est déjà résolu.';
  end if;

  update public.reports
  set
    status = 'resolu',
    assignee_id = coalesce(assignee_id, auth.uid()),
    resolution = nullif(trim(coalesce(p_resolution, '')), ''),
    refund_fcfa = p_refund_fcfa
  where id = p_report_id
  returning * into v_report;

  if p_refund_fcfa > 0 then
    v_client_wallet := public.ensure_wallet(v_report.reporter_id, 'client_main');
    v_platform_revenue := public.ensure_wallet(null, 'platform_revenue');

    perform public.post_transaction(
      'remboursement',
      v_report.order_id,
      'refund:report:' || v_report.id::text,
      jsonb_build_array(
        jsonb_build_object('wallet_id', v_client_wallet, 'amount_fcfa', p_refund_fcfa),
        jsonb_build_object('wallet_id', v_platform_revenue, 'amount_fcfa', -p_refund_fcfa)
      ),
      'Remboursement support ticket #' || v_report.id::text
    );
  end if;

  return v_report;
end;
$$;

revoke all on function public.create_payout_request(bigint, text, text) from public;
grant execute on function public.create_payout_request(bigint, text, text) to authenticated, service_role;

revoke all on function public.process_payout_admin(uuid, public.payout_status, text, text) from public;
grant execute on function public.process_payout_admin(uuid, public.payout_status, text, text) to authenticated, service_role;

revoke all on function public.settle_cinetpay_payment(text, bigint, jsonb) from public;
grant execute on function public.settle_cinetpay_payment(text, bigint, jsonb) to service_role;

revoke all on function public.resolve_report_admin(uuid, text, bigint) from public;
grant execute on function public.resolve_report_admin(uuid, text, bigint) to authenticated, service_role;

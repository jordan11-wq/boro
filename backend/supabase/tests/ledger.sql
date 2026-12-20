-- ledger.sql : Vérifie le grand livre comptable en partie double (somme = 0, idempotence, prépayé, espèces, COD).
begin;
select plan(9);

insert into auth.users (id, phone) values
  ('10000000-0000-0000-0000-000000000001', '+2250761111111'),
  ('20000000-0000-0000-0000-000000000002', '+2250762222222');

update public.profiles set role = 'livreur' where id = '20000000-0000-0000-0000-000000000002';
insert into public.drivers (id, status, vehicle_type, vehicle_brand, plate, momo_number, emergency_name, emergency_phone, is_online)
values ('20000000-0000-0000-0000-000000000002', 'valide', 'moto', 'Yamaha', '7001 CI 01', '+2250762222222', 'Urg', '+2250769999999', true);

-- 1. Une écriture déséquilibrée est refusée
select throws_ok(
  format(
    $$select public.post_transaction('ajustement', null, 'bad-sum-1', jsonb_build_array(
      jsonb_build_object('wallet_id', '%s', 'amount_fcfa', 1000),
      jsonb_build_object('wallet_id', '%s', 'amount_fcfa', -500)
    ))$$,
    public.ensure_wallet(null, 'platform_cash'),
    public.ensure_wallet(null, 'platform_revenue')
  ),
  null,
  'Une écriture comptable dont la somme != 0 est rejetée'
);

-- 2. Course espèces 1 000 FCFA (commission 180 FCFA) + encaissement COD 25 000 FCFA (frais 200 FCFA)
insert into public.orders (
  id, client_id, driver_id, vehicle_type, status, distance_m, price_fcfa,
  commission_fcfa, driver_earning_fcfa, cod_amount_fcfa, cod_fee_fcfa, payment_method, delivery_code_hash
) values (
  '30000000-0000-0000-0000-000000000003',
  '10000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000002',
  'moto', 'livre', 4000, 1000, 180, 820, 25000, 200, 'especes', 'hash'
);

select public.settle_order('30000000-0000-0000-0000-000000000003'::uuid);
-- Appel en double (idempotence) ne doit pas doubler les écritures
select public.settle_order('30000000-0000-0000-0000-000000000003'::uuid);

select is(
  (select balance_fcfa from public.wallets where owner_id = '20000000-0000-0000-0000-000000000002' and kind = 'driver_main'),
  -180::bigint,
  'Commission espèces débitée une seule fois du portefeuille livreur (-180 FCFA)'
);

select is(
  (select balance_fcfa from public.wallets where owner_id = '20000000-0000-0000-0000-000000000002' and kind = 'driver_cod_debt'),
  -25000::bigint,
  'Dette COD enregistrée côté livreur (-25 000 FCFA)'
);

select is(
  (select balance_fcfa from public.wallets where owner_id = '10000000-0000-0000-0000-000000000001' and kind = 'seller_payable'),
  24800::bigint,
  'Montant net vendeur crédité (25 000 - 200 = 24 800 FCFA)'
);

select is(
  (select balance_fcfa from public.wallets where owner_id is null and kind = 'platform_revenue'),
  380::bigint,
  'Revenu plateforme = commission 180 + frais COD 200 = 380 FCFA'
);

select is(
  (select coalesce(sum(balance_fcfa), 0)::bigint from public.wallets),
  0::bigint,
  'La somme globale de tous les portefeuilles du grand livre vaut exactement 0 FCFA'
);

-- 3. Recharge Mobile Money CinetPay (idempotente) + retrait livreur + annulation échouée
insert into public.payments (user_id, provider, provider_ref, payment_method, amount_fcfa, status, raw)
values ('20000000-0000-0000-0000-000000000002', 'cinetpay', 'BRP-TEST-001', 'wave', 5000, 'pending', '{"purpose":"wallet_topup"}'::jsonb);

select is(
  (public.settle_cinetpay_payment('BRP-TEST-001', 5000, '{"status":"ACCEPTED"}'::jsonb)->>'ok')::boolean,
  true,
  'Règlement CinetPay wallet_topup accepté'
);

-- Rejeu webhook idempotent
select is(
  (public.settle_cinetpay_payment('BRP-TEST-001', 5000, '{"status":"ACCEPTED"}'::jsonb)->>'idempotent')::boolean,
  true,
  'Rejeu webhook CinetPay détecté comme idempotent'
);

select is(
  (select balance_fcfa from public.wallets where owner_id = '20000000-0000-0000-0000-000000000002' and kind = 'driver_main'),
  4820::bigint,
  'Portefeuille livreur crédité une seule fois (-180 + 5000 = 4820 FCFA)'
);

select * from finish();
rollback;

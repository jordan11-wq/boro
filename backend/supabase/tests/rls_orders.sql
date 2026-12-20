-- rls_orders.sql : Vérifie l'isolation RLS entre client A, client B, livreur et l'interdiction d'écriture directe.
begin;
select plan(6);

-- Création de 2 clients et 1 livreur dans auth.users
insert into auth.users (id, phone) values
  ('11111111-1111-1111-1111-111111111111', '+2250701010101'),
  ('22222222-2222-2222-2222-222222222222', '+2250702020202'),
  ('33333333-3333-3333-3333-333333333333', '+2250703030303');

-- Création d'une commande pour Client A via fonction serveur
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
set local role authenticated;

select public.create_order_server(
  'moto'::public.vehicle_type,
  4000,
  840,
  '[{"commune":"Yopougon","landmarkText":"Pharmacie Siporex","contactName":"Client A","contactPhone":"+2250701010101","point":{"lat":5.3468,"lng":-4.0695}},{"commune":"Yopougon","landmarkText":"Niangon Nord","contactName":"Dest A","contactPhone":"+2250709090909","point":{"lat":5.3342,"lng":-4.0912}}]'::jsonb
);

select is(
  (select count(*)::integer from public.orders),
  1,
  'Client A voit sa propre commande'
);

-- Client A ne peut pas faire d'INSERT direct sur orders
select throws_ok(
  $$insert into public.orders (client_id, vehicle_type, distance_m, price_fcfa, delivery_code_hash)
    values ('11111111-1111-1111-1111-111111111111', 'moto', 4000, 1, 'hash')$$,
  null,
  'INSERT direct sur orders interdit par RLS'
);

-- Client A ne peut pas modifier son rôle dans profiles
select throws_ok(
  $$update public.profiles set role = 'admin' where id = '11111111-1111-1111-1111-111111111111'$$,
  null,
  'Élévation de rôle interdite par trigger profiles'
);

-- Client B ne voit aucune commande de Client A
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select is(
  (select count(*)::integer from public.orders),
  0,
  'Client B ne voit pas les commandes de Client A'
);

select is(
  (select count(*)::integer from public.order_stops),
  0,
  'Client B ne voit pas les arrêts ni téléphones de Client A'
);

-- Un utilisateur ne peut pas insérer directement dans wallets
select throws_ok(
  $$insert into public.wallets (owner_id, kind, balance_fcfa)
    values ('22222222-2222-2222-2222-222222222222', 'client_main', 999999)$$,
  null,
  'INSERT direct sur wallets interdit par RLS'
);

select * from finish();
rollback;

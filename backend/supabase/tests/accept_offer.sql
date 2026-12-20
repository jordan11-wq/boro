-- accept_offer.sql : Vérifie le blocage set_online avant validation et l'atomicité de accept_offer (1 seul gagnant).
begin;
select plan(4);

insert into auth.users (id, phone) values
  ('c1111111-1111-1111-1111-111111111111', '+2250751111111'),
  ('d1111111-1111-1111-1111-111111111111', '+2250752222222'),
  ('d2222222-2222-2222-2222-222222222222', '+2250753333333'),
  ('d3333333-3333-3333-3333-333333333333', '+2250754444444');

update public.profiles set role = 'livreur'
where id in (
  'd1111111-1111-1111-1111-111111111111',
  'd2222222-2222-2222-2222-222222222222',
  'd3333333-3333-3333-3333-333333333333'
);

insert into public.drivers (id, status, vehicle_type, vehicle_brand, plate, momo_number, emergency_name, emergency_phone, is_online) values
  ('d1111111-1111-1111-1111-111111111111', 'valide', 'moto', 'Yamaha', '1001 CI 01', '+2250752222222', 'Urg 1', '+2250759999991', true),
  ('d2222222-2222-2222-2222-222222222222', 'valide', 'moto', 'Honda',  '1002 CI 01', '+2250753333333', 'Urg 2', '+2250759999992', true),
  ('d3333333-3333-3333-3333-333333333333', 'en_attente', 'moto', 'TVS', '1003 CI 01', '+2250754444444', 'Urg 3', '+2250759999993', false);

-- Un livreur en_attente ne peut pas passer En ligne
select set_config('request.jwt.claims', '{"sub":"d3333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
set local role authenticated;

select throws_ok(
  $$select public.set_online(true)$$,
  null,
  'Un livreur non validé ne peut pas passer En ligne'
);

-- Création d'une commande et de deux offres concurrentes
reset role;
insert into public.orders (id, client_id, vehicle_type, status, distance_m, price_fcfa, delivery_code_hash)
values ('e1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'moto', 'en_attente', 4000, 1000, 'hash');

insert into public.offers (id, order_id, driver_id, wave, expires_at, state) values
  ('f1111111-1111-1111-1111-111111111111', 'e1111111-1111-1111-1111-111111111111', 'd1111111-1111-1111-1111-111111111111', 1, now() + interval '20 seconds', 'pending'),
  ('f2222222-2222-2222-2222-222222222222', 'e1111111-1111-1111-1111-111111111111', 'd2222222-2222-2222-2222-222222222222', 1, now() + interval '20 seconds', 'pending');

-- Livreur 1 accepte en premier : il gagne
select set_config('request.jwt.claims', '{"sub":"d1111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
set local role authenticated;

select is(
  (public.accept_offer('f1111111-1111-1111-1111-111111111111'::uuid)).driver_id,
  'd1111111-1111-1111-1111-111111111111'::uuid,
  'Le premier livreur qui accepte remporte la course'
);

-- Livreur 2 tente d'accepter ensuite : refusé et son offre est annulée
select set_config('request.jwt.claims', '{"sub":"d2222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select throws_ok(
  $$select public.accept_offer('f2222222-2222-2222-2222-222222222222'::uuid)$$,
  null,
  'Le second livreur reçoit une erreur car la course est déjà prise'
);

reset role;
select is(
  (select state from public.offers where id = 'f2222222-2222-2222-2222-222222222222'),
  'cancelled'::public.offer_state,
  'L''offre concurrente est automatiquement annulée'
);

select * from finish();
rollback;

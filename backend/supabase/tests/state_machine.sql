-- state_machine.sql : Vérifie les transitions autorisées/interdites, la photo obligatoire et les frais d'annulation.
begin;
select plan(7);

insert into auth.users (id, phone) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '+2250710101010'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '+2250720202020');

update public.profiles set role = 'livreur' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
insert into public.drivers (id, status, vehicle_type, vehicle_brand, plate, momo_number, emergency_name, emergency_phone, is_online)
values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'valide', 'moto', 'Yamaha', '4821 CI 01', '+2250720202020', 'Contact', '+2250730303030', true);

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
set local role authenticated;

-- Création commande
with created as (
  select (public.create_order_server(
    'moto'::public.vehicle_type,
    8000,
    1320,
    '[{"commune":"Yopougon","landmarkText":"Siporex","contactName":"Exp","contactPhone":"+2250710101010","point":{"lat":5.3468,"lng":-4.0695}},{"commune":"Adjamé","landmarkText":"Liberté","contactName":"Dest","contactPhone":"+2250740404040","point":{"lat":5.3536,"lng":-4.0229}}]'::jsonb
  )->>'order_id')::uuid as id
)
select set_config('boro.test_order_id', id::text, true) from created;

-- Annulation gratuite en statut en_attente
select is(
  (public.cancel_order(current_setting('boro.test_order_id')::uuid, 'Test annulation')).cancel_fee_fcfa,
  0::bigint,
  'Annulation gratuite quand la course est encore en_attente'
);

-- Nouvelle course assignée pour tester les transitions livreur
with created2 as (
  select (public.create_order_server(
    'moto'::public.vehicle_type,
    4000,
    840,
    '[{"commune":"Yopougon","landmarkText":"Siporex","contactName":"Exp","contactPhone":"+2250710101010","point":{"lat":5.3468,"lng":-4.0695}},{"commune":"Yopougon","landmarkText":"Niangon","contactName":"Dest","contactPhone":"+2250740404040","point":{"lat":5.3342,"lng":-4.0912}}]'::jsonb
  )->>'order_id')::uuid as id
)
select set_config('boro.test_order_id_2', id::text, true) from created2;

reset role;
update public.orders
set status = 'livreur_trouve', driver_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', accepted_at = now()
where id = current_setting('boro.test_order_id_2')::uuid;

select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
set local role authenticated;

-- Saut direct livreur_trouve -> en_route interdit
select throws_ok(
  $$select public.transition_order(current_setting('boro.test_order_id_2')::uuid, 'en_route'::public.order_status)$$,
  null,
  'Transition illégale livreur_trouve → en_route rejetée'
);

-- Arrivé au ramassage OK
select is(
  (public.transition_order(current_setting('boro.test_order_id_2')::uuid, 'arrive_ramassage'::public.order_status)).status,
  'arrive_ramassage'::public.order_status,
  'Transition livreur_trouve → arrive_ramassage acceptée'
);

-- Colis récupéré sans photo interdit
select throws_ok(
  $$select public.transition_order(current_setting('boro.test_order_id_2')::uuid, 'colis_recupere'::public.order_status)$$,
  null,
  'Colis récupéré exige une photo obligatoire'
);

-- Colis récupéré avec photo OK
select is(
  (public.transition_order(current_setting('boro.test_order_id_2')::uuid, 'colis_recupere'::public.order_status, 5.3468, -4.0695, 'uid/pickup.jpg', 'Photo OK')).status,
  'colis_recupere'::public.order_status,
  'Transition arrive_ramassage → colis_recupere acceptée avec photo'
);

-- Passage en_route puis test d'un mauvais code PIN : l'incrément d'essais doit persister (pas de rollback)
select public.transition_order(current_setting('boro.test_order_id_2')::uuid, 'en_route'::public.order_status);

select is(
  (public.verify_delivery_code(current_setting('boro.test_order_id_2')::uuid, '0000', 'uid/delivery.jpg', false)->>'ok')::boolean,
  false,
  'Un mauvais code PIN renvoie ok = false'
);

select is(
  (select delivery_code_attempts from public.orders where id = current_setting('boro.test_order_id_2')::uuid),
  1,
  'Le compteur delivery_code_attempts est persisté (non annulé par rollback)'
);

select * from finish();
rollback;

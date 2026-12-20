-- FICHIER GÉNÉRÉ AUTOMATIQUEMENT PAR `pnpm gen:pricing-tests` — NE PAS ÉDITER À LA MAIN.
-- Source unique : packages/core/src/domain/status.ts
begin;
select plan(2);

select is(
  (select count(*)::integer from public.order_transitions),
  10,
  'Le nombre de transitions SQL correspond exactement à ORDER_TRANSITIONS (@boro/core)'
);

select set_eq(
  'select from_status, to_status from public.order_transitions',
  $$values
  ('en_attente'::public.order_status, 'livreur_trouve'::public.order_status),
  ('en_attente'::public.order_status, 'annule'::public.order_status),
  ('livreur_trouve'::public.order_status, 'arrive_ramassage'::public.order_status),
  ('livreur_trouve'::public.order_status, 'annule'::public.order_status),
  ('livreur_trouve'::public.order_status, 'en_attente'::public.order_status),
  ('arrive_ramassage'::public.order_status, 'colis_recupere'::public.order_status),
  ('arrive_ramassage'::public.order_status, 'annule'::public.order_status),
  ('colis_recupere'::public.order_status, 'en_route'::public.order_status),
  ('en_route'::public.order_status, 'livre'::public.order_status),
  ('en_route'::public.order_status, 'echec'::public.order_status)
  $$,
  'La table SQL order_transitions est strictement identique à ORDER_TRANSITIONS (@boro/core)'
);

select * from finish();
rollback;

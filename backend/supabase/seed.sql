-- seed.sql
-- Données initiales de référence Bôrô (grille Abidjan 1 000 FCFA / 5 km, réglages plateforme, comptes système).
-- Note : aucun compte démo n'est injecté en production ; ce seed est idempotent et réexécutable en local.

insert into public.pricing (
  vehicle_type, base_fcfa, included_km, per_km_fcfa, rounding_step_fcfa,
  extra_stop_fcfa, commission_pct, night_multiplier, night_start_hour, night_end_hour, cod_fee_fcfa, active
) values
  ('moto',     1000,  5,  50, 100,  300, 18.00, 1.20, 21, 6, 200, true),
  ('tricycle', 2500,  3, 250,   1,  500, 18.00, 1.20, 21, 6, 200, false),
  ('voiture',  3000,  3, 300,   1,  600, 18.00, 1.20, 21, 6, 200, false),
  ('bachee',  10000,  3, 500,   1, 1000, 18.00, 1.20, 21, 6, 200, false)
on conflict (vehicle_type) do update set
  base_fcfa = excluded.base_fcfa,
  included_km = excluded.included_km,
  per_km_fcfa = excluded.per_km_fcfa,
  rounding_step_fcfa = excluded.rounding_step_fcfa,
  extra_stop_fcfa = excluded.extra_stop_fcfa,
  commission_pct = excluded.commission_pct,
  night_multiplier = excluded.night_multiplier,
  night_start_hour = excluded.night_start_hour,
  night_end_hour = excluded.night_end_hour,
  cod_fee_fcfa = excluded.cod_fee_fcfa,
  active = excluded.active;

insert into public.app_settings (key, value) values
  ('dispatch_waves', '{"wave1":{"radius_m":3000,"limit":3,"ttl_s":20},"wave2":{"radius_m":6000,"limit":5,"ttl_s":20},"wave3":{"radius_m":10000,"limit":8,"ttl_s":25}}'::jsonb),
  ('manual_dispatch_timeout_s', '300'::jsonb),
  ('min_cash_wallet_fcfa', '2000'::jsonb),
  ('free_cancel_window_s', '120'::jsonb),
  ('cancel_fee_fcfa', '500'::jsonb),
  ('cod_fee_fcfa', '200'::jsonb)
on conflict (key) do update set value = excluded.value;

insert into public.wallets (owner_id, kind, balance_fcfa) values
  (null, 'platform_revenue', 0),
  (null, 'platform_cash', 0)
on conflict (owner_id, kind) do nothing;

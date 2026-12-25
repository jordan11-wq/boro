-- 0022_abidjan_launch_pricing.sql
-- Grille tarifaire de lancement Abidjan : accessible et compétitive dès le jour 1
-- (Moto : 1 000 F pour 5 km inclus puis 50 F/km, soit ~2 100 à 2 450 F sur Yopougon -> Bingerville / Gonzagueville).
-- 100 % modifiable à tout moment depuis le back-office Admin (/tarifs).

update public.vehicle_types
set
  base_price_fcfa = v.base_price_fcfa,
  included_km = v.included_km,
  price_per_km_fcfa = v.price_per_km_fcfa,
  min_price_fcfa = v.min_price_fcfa
from (
  values
    ('moto',         1000::bigint, 5::numeric,  50::bigint,  1000::bigint),
    ('tricycle',     2000::bigint, 5::numeric, 100::bigint,  2000::bigint),
    ('voiture',      2000::bigint, 5::numeric, 100::bigint,  2000::bigint),
    ('bachee',       5000::bigint, 5::numeric, 200::bigint,  5000::bigint),
    ('fourgonnette', 7000::bigint, 5::numeric, 250::bigint,  7000::bigint),
    ('camion',      15000::bigint, 5::numeric, 400::bigint, 15000::bigint)
) as v(code, base_price_fcfa, included_km, price_per_km_fcfa, min_price_fcfa)
where public.vehicle_types.code = v.code;

update public.pricing
set
  base_fcfa = v.base_fcfa,
  included_km = v.included_km,
  per_km_fcfa = v.per_km_fcfa
from (
  values
    ('moto'::public.vehicle_type,          1000::bigint, 5,  50::bigint),
    ('tricycle'::public.vehicle_type,      2000::bigint, 5, 100::bigint),
    ('voiture'::public.vehicle_type,       2000::bigint, 5, 100::bigint),
    ('bachee'::public.vehicle_type,        5000::bigint, 5, 200::bigint),
    ('fourgonnette'::public.vehicle_type,  7000::bigint, 5, 250::bigint),
    ('camion'::public.vehicle_type,       15000::bigint, 5, 400::bigint)
) as v(vehicle_type, base_fcfa, included_km, per_km_fcfa)
where public.pricing.vehicle_type = v.vehicle_type;

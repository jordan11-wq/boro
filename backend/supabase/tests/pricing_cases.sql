-- FICHIER GÉNÉRÉ AUTOMATIQUEMENT PAR `pnpm gen:pricing-tests` — NE PAS ÉDITER À LA MAIN.
-- Source unique : packages/core/test/fixtures/pricing_cases.json
begin;
select plan(60);

-- Moto même commune (Yopougon Siporex → Niangon Nord, 4 km = 1 000 FCFA)
select is((public.compute_price('moto'::public.vehicle_type, 4000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'billedKm')::integer, 4, 'Moto même commune (Yopougon Siporex → Niangon Nord, 4 km = 1 000 FCFA) — billedKm');
select is((public.compute_price('moto'::public.vehicle_type, 4000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'extraKm')::integer, 0, 'Moto même commune (Yopougon Siporex → Niangon Nord, 4 km = 1 000 FCFA) — extraKm');
select is((public.compute_price('moto'::public.vehicle_type, 4000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'totalFcfa')::bigint, 1000::bigint, 'Moto même commune (Yopougon Siporex → Niangon Nord, 4 km = 1 000 FCFA) — totalFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 4000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'commissionFcfa')::bigint, 180::bigint, 'Moto même commune (Yopougon Siporex → Niangon Nord, 4 km = 1 000 FCFA) — commissionFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 4000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'driverEarningFcfa')::bigint, 820::bigint, 'Moto même commune (Yopougon Siporex → Niangon Nord, 4 km = 1 000 FCFA) — driverEarningFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 4000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'codFeeFcfa')::bigint, 0::bigint, 'Moto même commune (Yopougon Siporex → Niangon Nord, 4 km = 1 000 FCFA) — codFeeFcfa');

-- Moto dans le forfait de 5 km exact
select is((public.compute_price('moto'::public.vehicle_type, 5000, '{}'::jsonb, '2026-12-11T10:00:00Z'::timestamptz)->>'billedKm')::integer, 5, 'Moto dans le forfait de 5 km exact — billedKm');
select is((public.compute_price('moto'::public.vehicle_type, 5000, '{}'::jsonb, '2026-12-11T10:00:00Z'::timestamptz)->>'extraKm')::integer, 0, 'Moto dans le forfait de 5 km exact — extraKm');
select is((public.compute_price('moto'::public.vehicle_type, 5000, '{}'::jsonb, '2026-12-11T10:00:00Z'::timestamptz)->>'totalFcfa')::bigint, 1000::bigint, 'Moto dans le forfait de 5 km exact — totalFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 5000, '{}'::jsonb, '2026-12-11T10:00:00Z'::timestamptz)->>'commissionFcfa')::bigint, 180::bigint, 'Moto dans le forfait de 5 km exact — commissionFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 5000, '{}'::jsonb, '2026-12-11T10:00:00Z'::timestamptz)->>'driverEarningFcfa')::bigint, 820::bigint, 'Moto dans le forfait de 5 km exact — driverEarningFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 5000, '{}'::jsonb, '2026-12-11T10:00:00Z'::timestamptz)->>'codFeeFcfa')::bigint, 0::bigint, 'Moto dans le forfait de 5 km exact — codFeeFcfa');

-- Moto 5,001 km arrondi au km supérieur (6 km → 1 100 FCFA)
select is((public.compute_price('moto'::public.vehicle_type, 5001, '{}'::jsonb, '2026-12-11T10:00:00Z'::timestamptz)->>'billedKm')::integer, 6, 'Moto 5,001 km arrondi au km supérieur (6 km → 1 100 FCFA) — billedKm');
select is((public.compute_price('moto'::public.vehicle_type, 5001, '{}'::jsonb, '2026-12-11T10:00:00Z'::timestamptz)->>'extraKm')::integer, 1, 'Moto 5,001 km arrondi au km supérieur (6 km → 1 100 FCFA) — extraKm');
select is((public.compute_price('moto'::public.vehicle_type, 5001, '{}'::jsonb, '2026-12-11T10:00:00Z'::timestamptz)->>'totalFcfa')::bigint, 1100::bigint, 'Moto 5,001 km arrondi au km supérieur (6 km → 1 100 FCFA) — totalFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 5001, '{}'::jsonb, '2026-12-11T10:00:00Z'::timestamptz)->>'commissionFcfa')::bigint, 198::bigint, 'Moto 5,001 km arrondi au km supérieur (6 km → 1 100 FCFA) — commissionFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 5001, '{}'::jsonb, '2026-12-11T10:00:00Z'::timestamptz)->>'driverEarningFcfa')::bigint, 902::bigint, 'Moto 5,001 km arrondi au km supérieur (6 km → 1 100 FCFA) — driverEarningFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 5001, '{}'::jsonb, '2026-12-11T10:00:00Z'::timestamptz)->>'codFeeFcfa')::bigint, 0::bigint, 'Moto 5,001 km arrondi au km supérieur (6 km → 1 100 FCFA) — codFeeFcfa');

-- Moto commune voisine (Yopougon → Adjamé, 8 km = 1 200 FCFA)
select is((public.compute_price('moto'::public.vehicle_type, 8000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'billedKm')::integer, 8, 'Moto commune voisine (Yopougon → Adjamé, 8 km = 1 200 FCFA) — billedKm');
select is((public.compute_price('moto'::public.vehicle_type, 8000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'extraKm')::integer, 3, 'Moto commune voisine (Yopougon → Adjamé, 8 km = 1 200 FCFA) — extraKm');
select is((public.compute_price('moto'::public.vehicle_type, 8000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'totalFcfa')::bigint, 1200::bigint, 'Moto commune voisine (Yopougon → Adjamé, 8 km = 1 200 FCFA) — totalFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 8000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'commissionFcfa')::bigint, 216::bigint, 'Moto commune voisine (Yopougon → Adjamé, 8 km = 1 200 FCFA) — commissionFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 8000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'driverEarningFcfa')::bigint, 984::bigint, 'Moto commune voisine (Yopougon → Adjamé, 8 km = 1 200 FCFA) — driverEarningFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 8000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'codFeeFcfa')::bigint, 0::bigint, 'Moto commune voisine (Yopougon → Adjamé, 8 km = 1 200 FCFA) — codFeeFcfa');

-- Moto 10 km en journée (Marcory → Cocody Angré = 1 300 FCFA)
select is((public.compute_price('moto'::public.vehicle_type, 10000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'billedKm')::integer, 10, 'Moto 10 km en journée (Marcory → Cocody Angré = 1 300 FCFA) — billedKm');
select is((public.compute_price('moto'::public.vehicle_type, 10000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'extraKm')::integer, 5, 'Moto 10 km en journée (Marcory → Cocody Angré = 1 300 FCFA) — extraKm');
select is((public.compute_price('moto'::public.vehicle_type, 10000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'totalFcfa')::bigint, 1300::bigint, 'Moto 10 km en journée (Marcory → Cocody Angré = 1 300 FCFA) — totalFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 10000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'commissionFcfa')::bigint, 234::bigint, 'Moto 10 km en journée (Marcory → Cocody Angré = 1 300 FCFA) — commissionFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 10000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'driverEarningFcfa')::bigint, 1066::bigint, 'Moto 10 km en journée (Marcory → Cocody Angré = 1 300 FCFA) — driverEarningFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 10000, '{}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'codFeeFcfa')::bigint, 0::bigint, 'Moto 10 km en journée (Marcory → Cocody Angré = 1 300 FCFA) — codFeeFcfa');

-- Moto Yopougon → Adjamé (8 km) avec bonus volontaire +200 FCFA (100 % livreur)
select is((public.compute_price('moto'::public.vehicle_type, 8000, '{"driverBoostFcfa":200}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'billedKm')::integer, 8, 'Moto Yopougon → Adjamé (8 km) avec bonus volontaire +200 FCFA (100 % livreur) — billedKm');
select is((public.compute_price('moto'::public.vehicle_type, 8000, '{"driverBoostFcfa":200}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'extraKm')::integer, 3, 'Moto Yopougon → Adjamé (8 km) avec bonus volontaire +200 FCFA (100 % livreur) — extraKm');
select is((public.compute_price('moto'::public.vehicle_type, 8000, '{"driverBoostFcfa":200}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'totalFcfa')::bigint, 1400::bigint, 'Moto Yopougon → Adjamé (8 km) avec bonus volontaire +200 FCFA (100 % livreur) — totalFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 8000, '{"driverBoostFcfa":200}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'commissionFcfa')::bigint, 216::bigint, 'Moto Yopougon → Adjamé (8 km) avec bonus volontaire +200 FCFA (100 % livreur) — commissionFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 8000, '{"driverBoostFcfa":200}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'driverEarningFcfa')::bigint, 1184::bigint, 'Moto Yopougon → Adjamé (8 km) avec bonus volontaire +200 FCFA (100 % livreur) — driverEarningFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 8000, '{"driverBoostFcfa":200}'::jsonb, '2026-12-11T14:00:00Z'::timestamptz)->>'codFeeFcfa')::bigint, 0::bigint, 'Moto Yopougon → Adjamé (8 km) avec bonus volontaire +200 FCFA (100 % livreur) — codFeeFcfa');

-- Moto 10 km de nuit après 21h (× 1,2)
select is((public.compute_price('moto'::public.vehicle_type, 10000, '{}'::jsonb, '2026-12-11T21:30:00Z'::timestamptz)->>'billedKm')::integer, 10, 'Moto 10 km de nuit après 21h (× 1,2) — billedKm');
select is((public.compute_price('moto'::public.vehicle_type, 10000, '{}'::jsonb, '2026-12-11T21:30:00Z'::timestamptz)->>'extraKm')::integer, 5, 'Moto 10 km de nuit après 21h (× 1,2) — extraKm');
select is((public.compute_price('moto'::public.vehicle_type, 10000, '{}'::jsonb, '2026-12-11T21:30:00Z'::timestamptz)->>'totalFcfa')::bigint, 1500::bigint, 'Moto 10 km de nuit après 21h (× 1,2) — totalFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 10000, '{}'::jsonb, '2026-12-11T21:30:00Z'::timestamptz)->>'commissionFcfa')::bigint, 270::bigint, 'Moto 10 km de nuit après 21h (× 1,2) — commissionFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 10000, '{}'::jsonb, '2026-12-11T21:30:00Z'::timestamptz)->>'driverEarningFcfa')::bigint, 1230::bigint, 'Moto 10 km de nuit après 21h (× 1,2) — driverEarningFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 10000, '{}'::jsonb, '2026-12-11T21:30:00Z'::timestamptz)->>'codFeeFcfa')::bigint, 0::bigint, 'Moto 10 km de nuit après 21h (× 1,2) — codFeeFcfa');

-- Moto 6 km avec 2 arrêts supplémentaires et encaissement
select is((public.compute_price('moto'::public.vehicle_type, 5400, '{"extraStops":2,"codAmountFcfa":25000}'::jsonb, '2026-12-11T15:00:00Z'::timestamptz)->>'billedKm')::integer, 6, 'Moto 6 km avec 2 arrêts supplémentaires et encaissement — billedKm');
select is((public.compute_price('moto'::public.vehicle_type, 5400, '{"extraStops":2,"codAmountFcfa":25000}'::jsonb, '2026-12-11T15:00:00Z'::timestamptz)->>'extraKm')::integer, 1, 'Moto 6 km avec 2 arrêts supplémentaires et encaissement — extraKm');
select is((public.compute_price('moto'::public.vehicle_type, 5400, '{"extraStops":2,"codAmountFcfa":25000}'::jsonb, '2026-12-11T15:00:00Z'::timestamptz)->>'totalFcfa')::bigint, 1700::bigint, 'Moto 6 km avec 2 arrêts supplémentaires et encaissement — totalFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 5400, '{"extraStops":2,"codAmountFcfa":25000}'::jsonb, '2026-12-11T15:00:00Z'::timestamptz)->>'commissionFcfa')::bigint, 306::bigint, 'Moto 6 km avec 2 arrêts supplémentaires et encaissement — commissionFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 5400, '{"extraStops":2,"codAmountFcfa":25000}'::jsonb, '2026-12-11T15:00:00Z'::timestamptz)->>'driverEarningFcfa')::bigint, 1394::bigint, 'Moto 6 km avec 2 arrêts supplémentaires et encaissement — driverEarningFcfa');
select is((public.compute_price('moto'::public.vehicle_type, 5400, '{"extraStops":2,"codAmountFcfa":25000}'::jsonb, '2026-12-11T15:00:00Z'::timestamptz)->>'codFeeFcfa')::bigint, 200::bigint, 'Moto 6 km avec 2 arrêts supplémentaires et encaissement — codFeeFcfa');

-- Tricycle 8 km avec aide au chargement
select is((public.compute_price('tricycle'::public.vehicle_type, 8000, '{"loadingHelp":true}'::jsonb, '2026-12-11T11:00:00Z'::timestamptz)->>'billedKm')::integer, 8, 'Tricycle 8 km avec aide au chargement — billedKm');
select is((public.compute_price('tricycle'::public.vehicle_type, 8000, '{"loadingHelp":true}'::jsonb, '2026-12-11T11:00:00Z'::timestamptz)->>'extraKm')::integer, 5, 'Tricycle 8 km avec aide au chargement — extraKm');
select is((public.compute_price('tricycle'::public.vehicle_type, 8000, '{"loadingHelp":true}'::jsonb, '2026-12-11T11:00:00Z'::timestamptz)->>'totalFcfa')::bigint, 5750::bigint, 'Tricycle 8 km avec aide au chargement — totalFcfa');
select is((public.compute_price('tricycle'::public.vehicle_type, 8000, '{"loadingHelp":true}'::jsonb, '2026-12-11T11:00:00Z'::timestamptz)->>'commissionFcfa')::bigint, 1035::bigint, 'Tricycle 8 km avec aide au chargement — commissionFcfa');
select is((public.compute_price('tricycle'::public.vehicle_type, 8000, '{"loadingHelp":true}'::jsonb, '2026-12-11T11:00:00Z'::timestamptz)->>'driverEarningFcfa')::bigint, 4715::bigint, 'Tricycle 8 km avec aide au chargement — driverEarningFcfa');
select is((public.compute_price('tricycle'::public.vehicle_type, 8000, '{"loadingHelp":true}'::jsonb, '2026-12-11T11:00:00Z'::timestamptz)->>'codFeeFcfa')::bigint, 0::bigint, 'Tricycle 8 km avec aide au chargement — codFeeFcfa');

-- Voiture 10 km aller-retour (+60%)
select is((public.compute_price('voiture'::public.vehicle_type, 10000, '{"roundTrip":true}'::jsonb, '2026-12-11T16:00:00Z'::timestamptz)->>'billedKm')::integer, 10, 'Voiture 10 km aller-retour (+60%) — billedKm');
select is((public.compute_price('voiture'::public.vehicle_type, 10000, '{"roundTrip":true}'::jsonb, '2026-12-11T16:00:00Z'::timestamptz)->>'extraKm')::integer, 7, 'Voiture 10 km aller-retour (+60%) — extraKm');
select is((public.compute_price('voiture'::public.vehicle_type, 10000, '{"roundTrip":true}'::jsonb, '2026-12-11T16:00:00Z'::timestamptz)->>'totalFcfa')::bigint, 8160::bigint, 'Voiture 10 km aller-retour (+60%) — totalFcfa');
select is((public.compute_price('voiture'::public.vehicle_type, 10000, '{"roundTrip":true}'::jsonb, '2026-12-11T16:00:00Z'::timestamptz)->>'commissionFcfa')::bigint, 1469::bigint, 'Voiture 10 km aller-retour (+60%) — commissionFcfa');
select is((public.compute_price('voiture'::public.vehicle_type, 10000, '{"roundTrip":true}'::jsonb, '2026-12-11T16:00:00Z'::timestamptz)->>'driverEarningFcfa')::bigint, 6691::bigint, 'Voiture 10 km aller-retour (+60%) — driverEarningFcfa');
select is((public.compute_price('voiture'::public.vehicle_type, 10000, '{"roundTrip":true}'::jsonb, '2026-12-11T16:00:00Z'::timestamptz)->>'codFeeFcfa')::bigint, 0::bigint, 'Voiture 10 km aller-retour (+60%) — codFeeFcfa');

select * from finish();
rollback;

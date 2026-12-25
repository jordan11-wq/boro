-- 0002_enums.sql
-- Types énumérés canoniques Bôrô (parité stricte vérifiée avec @boro/core).

create type public.order_status as enum (
  'en_attente',
  'livreur_trouve',
  'arrive_ramassage',
  'colis_recupere',
  'en_route',
  'livre',
  'annule',
  'echec'
);

create type public.user_role as enum (
  'client',
  'livreur',
  'admin'
);

create type public.staff_permission as enum (
  'super_admin',
  'dispatch',
  'support',
  'comptable'
);

create type public.account_type as enum (
  'particulier',
  'professionnel'
);

create type public.vehicle_type as enum (
  'moto',
  'tricycle',
  'voiture',
  'bachee',
  'fourgonnette',
  'camion'
);

create type public.driver_status as enum (
  'en_attente',
  'valide',
  'refuse',
  'suspendu'
);

create type public.offer_state as enum (
  'pending',
  'accepted',
  'refused',
  'expired',
  'cancelled'
);

create type public.payment_method as enum (
  'especes',
  'wave',
  'orange_money',
  'mtn_momo',
  'moov_money',
  'portefeuille'
);

create type public.payer as enum (
  'expediteur',
  'destinataire'
);

create type public.stop_kind as enum (
  'pickup',
  'dropoff'
);

create type public.wallet_kind as enum (
  'driver_main',
  'driver_cod_debt',
  'client_main',
  'platform_revenue',
  'platform_cash',
  'seller_payable'
);

create type public.txn_kind as enum (
  'course_prepayee',
  'commission_especes',
  'encaissement',
  'reversement_encaissement',
  'reversement_vendeur',
  'retrait',
  'recharge',
  'frais_annulation',
  'pourboire',
  'remboursement',
  'ajustement'
);

create type public.payment_status as enum (
  'pending',
  'succeeded',
  'failed',
  'cancelled'
);

create type public.payout_status as enum (
  'demande',
  'envoye',
  'echoue'
);

create type public.report_status as enum (
  'ouvert',
  'en_cours',
  'resolu'
);

-- 0008_payments_payouts.sql
-- Paiements Mobile Money (CinetPay : Wave, Orange Money, MTN MoMo, Moov Money) et retraits/reversements.

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  order_id uuid null references public.orders(id) on delete restrict,
  provider text not null default 'cinetpay',
  provider_ref text unique not null,
  payment_method public.payment_method not null,
  amount_fcfa bigint not null check (amount_fcfa > 0),
  status public.payment_status not null default 'pending',
  raw jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_payments_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

create index idx_payments_user_created on public.payments (user_id, created_at desc);
create index idx_payments_order on public.payments (order_id) where order_id is not null;

create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  beneficiary_id uuid not null references public.profiles(id) on delete restrict,
  beneficiary_kind text not null check (beneficiary_kind in ('driver', 'seller')),
  amount_fcfa bigint not null check (amount_fcfa > 0),
  momo_number text not null check (momo_number ~ '^\+225[0-9]{10}$'),
  momo_operator text not null default 'Wave',
  status public.payout_status not null default 'demande',
  provider_ref text null unique,
  processed_by uuid null references public.profiles(id) on delete set null,
  failure_reason text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_payouts_updated_at
  before update on public.payouts
  for each row execute function public.set_updated_at();

create index idx_payouts_beneficiary on public.payouts (beneficiary_id, created_at desc);
create index idx_payouts_status on public.payouts (status, created_at desc);

-- 0007_wallets_ledger.sql
-- Grand livre comptable en partie double : toute écriture est idempotente et sa somme doit être = 0.

create table public.wallets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid null references public.profiles(id) on delete restrict,
  kind public.wallet_kind not null,
  balance_fcfa bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (owner_id, kind),
  constraint platform_wallets_have_null_owner check (
    (kind in ('platform_revenue', 'platform_cash') and owner_id is null)
    or (kind not in ('platform_revenue', 'platform_cash') and owner_id is not null)
  )
);

create trigger trg_wallets_updated_at
  before update on public.wallets
  for each row execute function public.set_updated_at();

create index idx_wallets_owner_kind on public.wallets (owner_id, kind);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  kind public.txn_kind not null,
  order_id uuid null references public.orders(id) on delete restrict,
  idempotency_key text unique not null,
  created_by uuid null references public.profiles(id) on delete set null,
  memo text null,
  created_at timestamptz not null default now()
);

create index idx_transactions_order on public.transactions (order_id) where order_id is not null;
create index idx_transactions_created on public.transactions (created_at desc);

create table public.transaction_lines (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  wallet_id uuid not null references public.wallets(id) on delete restrict,
  amount_fcfa bigint not null check (amount_fcfa <> 0),
  created_at timestamptz not null default now()
);

create index idx_transaction_lines_txn on public.transaction_lines (transaction_id);
create index idx_transaction_lines_wallet on public.transaction_lines (wallet_id, created_at desc);

-- Trigger contraint différé : vérifie à la fin de chaque transaction SQL que la somme des lignes = 0.
create or replace function public.assert_transaction_balanced()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_txn_id uuid;
  v_line_count integer;
  v_sum bigint;
begin
  v_txn_id := coalesce(new.transaction_id, old.transaction_id);
  select count(*), coalesce(sum(amount_fcfa), 0)
    into v_line_count, v_sum
  from public.transaction_lines
  where transaction_id = v_txn_id;

  if v_line_count < 2 then
    raise exception 'Transaction % invalide : au moins 2 écritures requises (partie double).', v_txn_id;
  end if;

  if v_sum <> 0 then
    raise exception 'Transaction % déséquilibrée : somme = % FCFA (doit être 0).', v_txn_id, v_sum;
  end if;

  return null;
end;
$$;

create constraint trigger trg_transaction_lines_zero_sum
  after insert or update or delete on public.transaction_lines
  deferrable initially deferred
  for each row execute function public.assert_transaction_balanced();

-- Création des comptes système plateforme (owner_id IS NULL)
insert into public.wallets (owner_id, kind, balance_fcfa) values
  (null, 'platform_revenue', 0),
  (null, 'platform_cash', 0)
on conflict (owner_id, kind) do nothing;

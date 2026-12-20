-- 0017_security_rate_limits.sql
-- Limitation de débit distribuée côté PostgreSQL (persiste entre redémarrages serverless Deno / Vercel).

create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 1 check (hits >= 1)
);

alter table public.rate_limits enable row level security;
-- Zéro policy pour anon / authenticated : accessible uniquement via check_rate_limit (service_role).

create or replace function public.check_rate_limit(
  p_key text,
  p_limit integer,
  p_window_s integer
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_row public.rate_limits%rowtype;
  v_now timestamptz := now();
begin
  if nullif(trim(coalesce(p_key, '')), '') is null or p_limit <= 0 or p_window_s <= 0 then
    return false;
  end if;

  insert into public.rate_limits (key, window_start, hits)
  values (p_key, v_now, 1)
  on conflict (key) do update
  set
    window_start = case
      when public.rate_limits.window_start + make_interval(secs => p_window_s) <= v_now
        then v_now
      else public.rate_limits.window_start
    end,
    hits = case
      when public.rate_limits.window_start + make_interval(secs => p_window_s) <= v_now
        then 1
      else public.rate_limits.hits + 1
    end
  returning * into v_row;

  return v_row.hits <= p_limit;
end;
$$;

revoke all on function public.check_rate_limit(text, integer, integer) from public;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

-- Nettoyage périodique des fenêtres expirées si pg_cron est disponible
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    perform cron.schedule(
      'boro-purge-rate-limits',
      '15 * * * *',
      'delete from public.rate_limits where window_start < now() - interval ''1 day'';'
    );
  end if;
exception
  when others then
    raise notice 'pg_cron rate_limits cleanup skipped: %', sqlerrm;
end;
$$;

-- 0001_extensions.sql
-- Extensions PostgreSQL nécessaires pour Bôrô (géolocalisation PostGIS, hachage pgcrypto, cron, webhooks).

create schema if not exists extensions;

create extension if not exists postgis with schema extensions;
create extension if not exists pgcrypto with schema extensions;

do $$
begin
  create extension if not exists pg_cron with schema pg_catalog;
exception
  when others then
    raise notice 'pg_cron extension skipped: %', sqlerrm;
end;
$$;

do $$
begin
  create extension if not exists pg_net with schema extensions;
exception
  when others then
    raise notice 'pg_net extension skipped: %', sqlerrm;
end;
$$;

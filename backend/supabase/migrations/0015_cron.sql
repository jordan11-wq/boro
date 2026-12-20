-- 0015_cron.sql
-- Tâches planifiées pg_cron : dispatch_tick() toutes les 5 s et purge des location_pings > 30 jours (ARTCI).

do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    perform cron.schedule(
      'boro-dispatch-tick',
      '5 seconds',
      'select public.dispatch_tick();'
    );

    perform cron.schedule(
      'boro-purge-location-pings-30d',
      '0 3 * * *',
      'delete from public.location_pings where recorded_at < now() - interval ''30 days'';'
    );
  end if;
exception
  when others then
    raise notice 'pg_cron scheduling skipped: %', sqlerrm;
end;
$$;

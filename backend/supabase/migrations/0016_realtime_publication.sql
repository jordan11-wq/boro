-- 0016_realtime_publication.sql
-- Active Supabase Realtime pour le suivi de commande, le GPS en direct, les offres livreurs et le chat.

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
    ) then
      alter publication supabase_realtime add table public.orders;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'order_tracking'
    ) then
      alter publication supabase_realtime add table public.order_tracking;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'offers'
    ) then
      alter publication supabase_realtime add table public.offers;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'order_messages'
    ) then
      alter publication supabase_realtime add table public.order_messages;
    end if;
  end if;
end;
$$;

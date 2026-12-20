-- 0014_storage.sql
-- Buckets Storage privés (driver-docs, order-photos, avatars) avec politiques par propriétaire ({uid}/...).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('driver-docs', 'driver-docs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('order-photos', 'order-photos', false, 3145728, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Propriétaire : lecture & téléversement uniquement sous son propre préfixe {auth.uid()}/...
create policy storage_driver_docs_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'driver-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy storage_driver_docs_owner_or_admin_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'driver-docs'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin('dispatch')
      or public.is_admin('super_admin')
    )
  );

create policy storage_order_photos_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'order-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy storage_order_photos_participants_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'order-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

create policy storage_avatars_owner_all on storage.objects
  for all to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

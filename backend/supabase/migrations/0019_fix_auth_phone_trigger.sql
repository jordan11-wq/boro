-- 0019_fix_auth_phone_trigger.sql
-- Corrige handle_new_auth_user() : Supabase Auth (GoTrue) stocke auth.users.phone sans le '+'
-- initial (ex. '2250779528330'), alors que public.profiles impose le format '+225XXXXXXXXXX'.
-- Normalise le '+' automatiquement et rattrape tout compte auth.users sans profil.

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_raw_phone text;
  v_phone text;
  v_full_name text;
  v_commune text;
begin
  v_raw_phone := regexp_replace(coalesce(new.phone, new.raw_user_meta_data->>'phone', ''), '[^0-9+]', '', 'g');

  if v_raw_phone ~ '^225[0-9]{10}$' then
    v_phone := '+' || v_raw_phone;
  elsif v_raw_phone ~ '^\+225[0-9]{10}$' then
    v_phone := v_raw_phone;
  elsif v_raw_phone ~ '^[0-9]{10}$' then
    v_phone := '+225' || v_raw_phone;
  else
    return new;
  end if;

  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'Client Bôrô');
  v_commune := coalesce(nullif(trim(new.raw_user_meta_data->>'commune'), ''), 'Yopougon');

  insert into public.profiles (id, phone, full_name, role, account_type, commune)
  values (new.id, v_phone, v_full_name, 'client', 'particulier', v_commune)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Rattrapage immédiat des comptes auth.users déjà créés sans ligne dans public.profiles
insert into public.profiles (id, phone, full_name, role, account_type, commune)
select
  u.id,
  case
    when regexp_replace(coalesce(u.phone, ''), '[^0-9+]', '', 'g') ~ '^\+225[0-9]{10}$'
      then regexp_replace(u.phone, '[^0-9+]', '', 'g')
    when regexp_replace(coalesce(u.phone, ''), '[^0-9+]', '', 'g') ~ '^225[0-9]{10}$'
      then '+' || regexp_replace(u.phone, '[^0-9+]', '', 'g')
    when regexp_replace(coalesce(u.phone, ''), '[^0-9+]', '', 'g') ~ '^[0-9]{10}$'
      then '+225' || regexp_replace(u.phone, '[^0-9+]', '', 'g')
  end as phone,
  coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), 'Client Bôrô'),
  'client'::public.user_role,
  'particulier'::public.account_type,
  coalesce(nullif(trim(u.raw_user_meta_data->>'commune'), ''), 'Yopougon')
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
  and regexp_replace(coalesce(u.phone, ''), '[^0-9+]', '', 'g') ~ '^(\+?225)?[0-9]{10}$'
on conflict (id) do nothing;

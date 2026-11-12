-- =============================================================================
-- Migration: profiles.phone + public platform stats
-- Run in Supabase Dashboard -> SQL Editor (safe to run more than once).
-- Already included in supabase_schema.sql for fresh installs.
-- =============================================================================

-- 1. Optional mobile number on profiles ---------------------------------------
alter table public.profiles
  add column if not exists phone text;

alter table public.profiles
  drop constraint if exists profiles_phone_format;
alter table public.profiles
  add constraint profiles_phone_format
  check (phone is null or phone ~ '^\+?[0-9 ()-]{7,20}$');

-- 2. Copy phone (and role/full name) from signup metadata ----------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
  raw_phone      text := nullif(trim(new.raw_user_meta_data ->> 'phone'), '');
begin
  insert into public.profiles (id, full_name, email, role, avatar_url, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.email,
    case when requested_role = 'expert' then 'expert'::public.user_role
         else 'student'::public.user_role end,
    new.raw_user_meta_data ->> 'avatar_url',
    -- Ignore malformed numbers instead of failing the whole signup.
    case when raw_phone ~ '^\+?[0-9 ()-]{7,20}$' then raw_phone else null end
  );
  return new;
end;
$$;

-- 3. Aggregate, anonymous-safe stats for the landing page ----------------------
--    Returns counts only (no personal data), so it is granted to anon.
create or replace function public.platform_stats()
returns json
language sql stable security definer set search_path = ''
as $$
  select json_build_object(
    'students',          (select count(*) from public.profiles where role = 'student'),
    'experts',           (select count(*) from public.profiles where role = 'expert'),
    'requests',          (select count(*) from public.requests),
    'completed',         (select count(*) from public.requests where status = 'completed'),
    'subjects',          (select count(distinct lower(subject)) from public.requests)
  );
$$;

revoke all on function public.platform_stats() from public;
grant execute on function public.platform_stats() to anon, authenticated;

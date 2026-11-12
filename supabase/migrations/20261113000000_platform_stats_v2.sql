-- =============================================================================
-- Migration: platform_stats() v2 — adds `cancelled` so the landing page can
-- compute a success rate (completed ÷ (completed + cancelled)).
-- Run in Supabase Dashboard -> SQL Editor (safe to run more than once).
-- =============================================================================

create or replace function public.platform_stats()
returns json
language sql stable security definer set search_path = ''
as $$
  select json_build_object(
    'students',  (select count(*) from public.profiles where role = 'student'),
    'experts',   (select count(*) from public.profiles where role = 'expert'),
    'requests',  (select count(*) from public.requests),
    'completed', (select count(*) from public.requests where status = 'completed'),
    'cancelled', (select count(*) from public.requests where status = 'cancelled'),
    'subjects',  (select count(distinct lower(subject)) from public.requests)
  );
$$;

revoke all on function public.platform_stats() from public;
grant execute on function public.platform_stats() to anon, authenticated;

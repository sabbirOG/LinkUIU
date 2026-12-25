-- The few facts the public home page may show. Tables stay closed to signed-out visitors:
-- this returns upcoming events and totals only, never a member's details.
create or replace function public.public_home() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'members', (select count(*) from public.profiles),
    'alumni', (select count(*) from public.profiles where user_type = 'alumni' and verified),
    'jobs', (select count(*) from public.jobs),
    'events', (select coalesce(jsonb_agg(e order by e.event_date), '[]') from (
      select id, title, description, event_date, time, location, category from public.events
      where event_date >= current_date order by event_date limit 3) e));
$$;
revoke execute on function public.public_home() from public;
grant execute on function public.public_home() to anon, authenticated;

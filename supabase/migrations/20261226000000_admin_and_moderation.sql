-- Staff administration, moderation, error log and account deletion.
-- Run after 20261225000000_production_schema.sql. Safe to run again.
-- The first admin is added by hand in the SQL editor; see docs/HANDOVER.md.

-- ───────────────────────── TABLES ─────────────────────────
create table if not exists public.admins (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  added_at timestamptz not null default now()
);
create table if not exists public.suspensions (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 500),
  created_at timestamptz not null default now()
);
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  item_type text not null check (item_type in ('post', 'comment', 'job', 'member')),
  item_id uuid not null,
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  unique (reporter_id, item_type, item_id)
);
create index if not exists idx_reports_open on public.reports (created_at desc) where not resolved;
create table if not exists public.admin_log (
  id bigint generated always as identity primary key,
  admin_id uuid references public.profiles(id) on delete set null,
  action text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_admin_log_time on public.admin_log (created_at desc);
create index if not exists idx_admin_log_admin on public.admin_log (admin_id);
create table if not exists public.client_errors (
  fingerprint text primary key,
  message text not null,
  path text not null,
  times int not null default 1,
  last_seen timestamptz not null default now()
);
create index if not exists idx_profiles_waiting on public.profiles (created_at) where user_type = 'alumni' and not verified;

-- ───────────────────────── WHO IS WHO ─────────────────────────
-- False for suspended members, and for older accounts that do not use a UIU email address.
create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.suspensions where user_id = auth.uid())
    and exists (select 1 from auth.users u where u.id = auth.uid() and public.is_uiu_email(u.email));
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
    and public.is_active();
$$;
create or replace function public.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only staff can do that.' using errcode = '42501'; end if;
end $$;
create or replace function public.log_admin(what text) returns void
language sql security definer set search_path = '' as $$
  insert into public.admin_log (admin_id, action) values (auth.uid(), left(what, 500));
$$;

-- ───────────────────────── MEMBER FUNCTIONS ─────────────────────────
-- Everything the app needs at sign-in, in one request instead of four.
create or replace function public.bootstrap() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case
    when auth.uid() is null then null
    when not public.is_active() then jsonb_build_object('suspended', true)
    else jsonb_build_object(
      'suspended', false,
      'is_admin', public.is_admin(),
      'profile', (select to_jsonb(p) from public.profiles p where p.id = auth.uid()),
      'links', (select coalesce(jsonb_agg(l), '[]') from (
        select id, status, user_id, friend_id from public.connections
        where auth.uid() in (user_id, friend_id) order by created_at desc limit 1000) l),
      'saved', (select coalesce(jsonb_agg(s.key), '[]') from (
        select item_type || ':' || item_id as key from public.saved_items
        where user_id = auth.uid() order by created_at desc limit 500) s))
  end;
$$;

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- Same error from many members becomes one row with a count.
create or replace function public.log_client_error(message text, path text) returns void
language plpgsql security definer set search_path = '' as $$
declare msg text := left(coalesce(message, ''), 500); at_path text := left(coalesce(path, ''), 200);
begin
  if auth.uid() is null or msg = '' then return; end if;
  perform public.rate_limit(auth.uid(), 'client_errors', 20, '1 hour');
  delete from public.client_errors where last_seen < now() - interval '30 days';
  -- A fixed ceiling, so nobody can fill the database with invented errors.
  if (select count(*) from public.client_errors) >= 1000
     and not exists (select 1 from public.client_errors c where c.fingerprint = md5(at_path || msg)) then return; end if;
  insert into public.client_errors as c (fingerprint, message, path) values (md5(at_path || msg), msg, at_path)
    on conflict (fingerprint) do update set times = c.times + 1, last_seen = now();
end $$;

-- ───────────────────────── STAFF FUNCTIONS ─────────────────────────
create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return jsonb_build_object(
    'members', (select count(*) from public.profiles),
    'joined_week', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'waiting', (select count(*) from public.profiles where user_type = 'alumni' and not verified),
    'suspended', (select count(*) from public.suspensions),
    'jobs', (select count(*) from public.jobs),
    'applications', (select count(*) from public.job_applications),
    'events', (select count(*) from public.events where event_date >= current_date),
    'reports', (select count(*) from public.reports where not resolved));
end $$;

create or replace function public.admin_members(search text, filter text, page int)
returns table (id uuid, name text, user_type text, dept text, batch text, verified boolean, email text, student_id text,
               id_shared boolean, suspended boolean, admin boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare term text := '%' || replace(replace(replace(lower(left(btrim(coalesce(search, '')), 60)), '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  perform public.require_admin();
  return query
    select p.id, p.name, p.user_type, p.dept, p.batch, coalesce(p.verified, false), v.email, v.student_id,
      v.student_id is not null and exists (
        select 1 from public.profile_private o where o.student_id = v.student_id and o.id <> p.id),
      s.user_id is not null, a.user_id is not null, p.created_at
    from public.profiles p
    left join public.profile_private v on v.id = p.id
    left join public.suspensions s on s.user_id = p.id
    left join public.admins a on a.user_id = p.id
    where (term = '%%' or p.search_text like term or lower(v.email) like term or v.student_id like term)
      and case filter
        when 'waiting' then p.user_type = 'alumni' and not coalesce(p.verified, false)
        when 'suspended' then s.user_id is not null
        when 'staff' then a.user_id is not null
        else true end
    order by p.created_at desc, p.id
    limit 20 offset greatest(coalesce(page, 0), 0) * 20;
end $$;

create or replace function public.admin_update_member(member uuid, make_verified boolean, new_type text) returns void
language plpgsql security definer set search_path = '' as $$
declare before public.profiles;
begin
  perform public.require_admin();
  if new_type is null or new_type not in ('alumni', 'student') or make_verified is null then
    raise exception 'That change is not valid.' using errcode = 'P0001';
  end if;
  select * into before from public.profiles p where p.id = member for update;
  if not found then raise exception 'That member does not exist.' using errcode = 'P0001'; end if;
  update public.profiles p set verified = make_verified, user_type = new_type where p.id = member;
  if make_verified and not coalesce(before.verified, false) then
    perform public.notify_member(member, 'Your profile has been verified by the LinkedUIU team.', 'system');
  end if;
  perform public.log_admin(format('Set %s to %s, %s', before.name, new_type, case when make_verified then 'verified' else 'not verified' end));
end $$;

create or replace function public.admin_suspend(member uuid, suspend boolean, why text) returns void
language plpgsql security definer set search_path = '' as $$
declare who text;
begin
  perform public.require_admin();
  select name into who from public.profiles where id = member;
  if who is null then raise exception 'That member does not exist.' using errcode = 'P0001'; end if;
  if exists (select 1 from public.admins where user_id = member) then
    raise exception 'Staff accounts cannot be suspended here.' using errcode = 'P0001';
  end if;
  if suspend then
    insert into public.suspensions (user_id, reason) values (member, left(coalesce(why, ''), 500)) on conflict do nothing;
  else
    delete from public.suspensions where user_id = member;
  end if;
  perform public.log_admin(format('%s %s. %s', case when suspend then 'Suspended' else 'Restored' end, who, coalesce(why, '')));
end $$;

create or replace function public.admin_reports(page int)
returns table (id uuid, item_type text, item_id uuid, reason text, reporter text, author_id uuid, author text, preview text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query
    select r.id, r.item_type, r.item_id, r.reason, me.name, au.id, au.name, left(x.body, 500), r.created_at
    from public.reports r
    join public.profiles me on me.id = r.reporter_id
    left join lateral (
      select t.author_id as who, t.content as body from public.posts t where r.item_type = 'post' and t.id = r.item_id
      union all select t.author_id, t.content from public.post_comments t where r.item_type = 'comment' and t.id = r.item_id
      union all select t.posted_by, t.title || ' at ' || t.company || E'\n' || coalesce(t.description, '') from public.jobs t where r.item_type = 'job' and t.id = r.item_id
      union all select t.id, coalesce(t.bio, '') from public.profiles t where r.item_type = 'member' and t.id = r.item_id) x on true
    left join public.profiles au on au.id = x.who
    where not r.resolved
    order by r.created_at desc, r.id
    limit 20 offset greatest(coalesce(page, 0), 0) * 20;
end $$;

-- Closes every report about the same item; optionally removes the item. Members are suspended, never deleted, here.
create or replace function public.admin_resolve_report(report uuid, remove_item boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.reports;
begin
  perform public.require_admin();
  select * into r from public.reports where id = report;
  if not found then raise exception 'That report no longer exists.' using errcode = 'P0001'; end if;
  if remove_item then
    if r.item_type = 'post' then delete from public.posts where id = r.item_id;
    elsif r.item_type = 'comment' then delete from public.post_comments where id = r.item_id;
    elsif r.item_type = 'job' then delete from public.jobs where id = r.item_id;
    else raise exception 'Suspend the member instead.' using errcode = 'P0001'; end if;
  end if;
  update public.reports set resolved = true where item_type = r.item_type and item_id = r.item_id;
  perform public.log_admin(format('%s a reported %s (%s)', case when remove_item then 'Removed' else 'Kept' end, r.item_type, r.reason));
end $$;

create or replace function public.on_event_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and tg_op = 'UPDATE' and new.attendees_count is distinct from old.attendees_count then return null; end if;
  if auth.uid() is not null then
    perform public.log_admin(format('Event %s: %s', case tg_op when 'INSERT' then 'created' when 'UPDATE' then 'updated' else 'deleted' end,
                                    case when tg_op = 'DELETE' then old.title else new.title end));
  end if;
  return null;
end $$;
create or replace trigger events_log after insert or update or delete on public.events
  for each row execute function public.on_event_change();

create or replace function public.block_suspended() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_active() then raise exception 'Your account is suspended.' using errcode = '42501'; end if;
  return new;
end $$;
create or replace trigger conversations_block_suspended before insert on public.conversations
  for each row execute function public.block_suspended();
create or replace trigger rate_limit_insert before insert on public.reports
  for each row execute function public.enforce_rate_limit('20', '1 hour');

-- ───────────────────────── ACCESS ─────────────────────────
do $$
declare t text; f regprocedure;
begin
  foreach t in array array['admins', 'suspensions', 'reports', 'admin_log', 'client_errors'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  foreach f in array array[
    'public.is_admin()', 'public.is_active()', 'public.require_admin()', 'public.log_admin(text)', 'public.bootstrap()',
    'public.delete_my_account()', 'public.log_client_error(text, text)', 'public.admin_stats()',
    'public.admin_members(text, text, int)', 'public.admin_update_member(uuid, boolean, text)',
    'public.admin_suspend(uuid, boolean, text)', 'public.admin_reports(int)', 'public.admin_resolve_report(uuid, boolean)',
    'public.on_event_change()', 'public.block_suspended()']::regprocedure[] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'public.is_admin()', 'public.is_active()', 'public.bootstrap()', 'public.delete_my_account()',
    'public.log_client_error(text, text)', 'public.admin_stats()', 'public.admin_members(text, text, int)',
    'public.admin_update_member(uuid, boolean, text)', 'public.admin_suspend(uuid, boolean, text)',
    'public.admin_reports(int)', 'public.admin_resolve_report(uuid, boolean)']::regprocedure[] loop
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

grant insert (reporter_id, item_type, item_id, reason) on public.reports to authenticated;
drop policy if exists "report as yourself" on public.reports;
create policy "report as yourself" on public.reports for insert to authenticated with check (reporter_id = (select auth.uid()));

grant select on public.admin_log, public.client_errors to authenticated;
drop policy if exists "staff read log" on public.admin_log;
create policy "staff read log" on public.admin_log for select to authenticated using ((select public.is_admin()));
drop policy if exists "staff read errors" on public.client_errors;
create policy "staff read errors" on public.client_errors for select to authenticated using ((select public.is_admin()));

grant insert (title, description, event_date, time, location, category), delete,
  update (title, description, event_date, day, month, time, location, category) on public.events to authenticated;
drop policy if exists "staff create events" on public.events;
create policy "staff create events" on public.events for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "staff edit events" on public.events;
create policy "staff edit events" on public.events for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "staff delete events" on public.events;
create policy "staff delete events" on public.events for delete to authenticated using ((select public.is_admin()));

-- Restrictive: applies on top of every other rule, so a suspended member can neither read nor write.
do $$
declare t text;
begin
  foreach t in array array['profiles', 'profile_private', 'jobs', 'job_applications', 'events', 'event_attendance', 'posts',
                           'post_comments', 'saved_items', 'connections', 'conversations', 'messages', 'notifications', 'reports'] loop
    execute format('drop policy if exists "not suspended" on public.%I', t);
    execute format('create policy "not suspended" on public.%I as restrictive for all to authenticated
      using ((select public.is_active())) with check ((select public.is_active()))', t);
  end loop;
end $$;
drop policy if exists "linkeduiu not suspended" on storage.objects;
create policy "linkeduiu not suspended" on storage.objects as restrictive for all to authenticated
  using (bucket_id not in ('profiles', 'resumes') or (select public.is_active()))
  with check (bucket_id not in ('profiles', 'resumes') or (select public.is_active()));

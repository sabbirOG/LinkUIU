-- LinkedUIU production schema.
-- Works on an empty Supabase project AND as an upgrade of the old database/schema.sql.
-- Access model: signed-out visitors can read nothing; signed-in users get only the
-- columns granted below, and row level security decides which rows.

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
set search_path = public, extensions;

-- ───────────────────────── TABLES ─────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null
);
alter table public.profiles
  add column if not exists user_type text default 'student',
  add column if not exists dept text,
  add column if not exists batch text,
  add column if not exists job_title text,
  add column if not exists company text,
  add column if not exists location text,
  add column if not exists bio text,
  add column if not exists skills text[] default '{}',
  add column if not exists experience jsonb default '[]',
  add column if not exists education jsonb default '[]',
  add column if not exists achievements text[] default '{}',
  add column if not exists links jsonb default '{}',
  add column if not exists profile_photo text,
  add column if not exists verified boolean default false,
  add column if not exists connections_count int default 0,
  add column if not exists created_at timestamptz default now(),
  add column if not exists updated_at timestamptz default now();

-- Contact details live apart from the public profile, readable by their owner only.
create table if not exists public.profile_private (
  id uuid primary key references public.profiles(id) on delete cascade,
  email text,
  phone text check (char_length(phone) <= 30),
  student_id text check (char_length(student_id) <= 30)
);

-- Self-declared, so not unique: otherwise anyone could block a student by claiming their ID first.
alter table public.profile_private drop constraint if exists profile_private_student_id_key;
create index if not exists idx_private_student_id on public.profile_private (student_id);

do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'profiles' and column_name = 'student_id') then
    insert into public.profile_private (id, email, phone, student_id)
      select id, email, left(phone, 30), left(student_id, 30) from public.profiles
      on conflict (id) do nothing;
    alter table public.profiles drop column email, drop column phone, drop column student_id;
  end if;
end $$;

-- Signup used to store names the directory filters do not know.
update public.profiles set dept = case dept
  when 'Civil' then 'CE' when 'Pharmacy' then 'B. Pharm.' when 'Economics' then 'BS in Economics' end
  where dept in ('Civil', 'Pharmacy', 'Economics');
update public.profiles set user_type = 'student' where user_type is null;

alter table public.profiles add column if not exists search_text text
  generated always as (lower(name || ' ' || coalesce(company, '') || ' ' || coalesce(job_title, ''))) stored;

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  posted_by uuid references public.profiles(id) on delete cascade,
  title text not null,
  company text not null,
  location text not null,
  job_type text default 'Full-time',
  category text,
  salary text,
  description text,
  posted_at timestamptz default now()
);
alter table public.jobs drop constraint if exists jobs_job_type_check;
alter table public.jobs add constraint jobs_job_type_check
  check (job_type in ('Full-time', 'Part-time', 'Hybrid', 'Remote', 'Contract', 'Internship'));

create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.jobs(id) on delete cascade,
  applicant_id uuid references public.profiles(id) on delete cascade,
  cover_letter text,
  resume_url text,
  status text check (status in ('Applied', 'Hired', 'Rejected')) default 'Applied',
  applied_at timestamptz default now(),
  unique (job_id, applicant_id)
);
-- The old app stored full public links; keep only the path inside the bucket.
update public.job_applications set resume_url = regexp_replace(resume_url, '^https?://.*/resumes/', '') where resume_url like 'http%/resumes/%';
comment on column public.job_applications.resume_url is 'Path inside the private "resumes" bucket.';

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_date date not null,
  day text,
  month text,
  time text,
  location text,
  attendees_count int default 0,
  category text,
  status text check (status in ('upcoming', 'past')) default 'upcoming',
  created_at timestamptz default now()
);

create table if not exists public.event_attendance (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete cascade,
  unique (event_id, profile_id)
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete cascade,
  content text not null,
  media_url text,
  likes_count int default 0,
  created_at timestamptz default now()
);
alter table public.posts add column if not exists comments_count int not null default 0;

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.saved_items (
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_type text not null check (item_type in ('post', 'job', 'event')),
  item_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, item_type, item_id)
);

-- user_id asked, friend_id answers.
create table if not exists public.connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  friend_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending'
);
alter table public.connections add column if not exists created_at timestamptz not null default now();
delete from public.connections where user_id = friend_id;
delete from public.connections a using public.connections b
  where least(a.user_id, a.friend_id) = least(b.user_id, b.friend_id)
    and greatest(a.user_id, a.friend_id) = greatest(b.user_id, b.friend_id)
    and a.ctid > b.ctid;
alter table public.connections drop constraint if exists connections_status_check;
alter table public.connections add constraint connections_status_check check (status in ('pending', 'accepted'));
alter table public.connections drop constraint if exists connections_not_self;
alter table public.connections add constraint connections_not_self check (user_id <> friend_id);
alter table public.connections alter column status set default 'pending';
update public.profiles p set connections_count = (
  select count(*) from public.connections c where c.status = 'accepted' and p.id in (c.user_id, c.friend_id));
create unique index if not exists connections_pair_key
  on public.connections (least(user_id, friend_id), greatest(user_id, friend_id));

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_1_id uuid references public.profiles(id) on delete cascade,
  user_2_id uuid references public.profiles(id) on delete cascade,
  last_message text,
  updated_at timestamptz default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references public.conversations(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete cascade,
  content text not null,
  is_read boolean default false,
  created_at timestamptz default now()
);
alter table public.messages
  add column if not exists conversation_id uuid references public.conversations(id) on delete cascade,
  add column if not exists is_read boolean default false;

-- Merge duplicate conversations, then move old sender/receiver messages into conversations.
with ranked as (
  select id, first_value(id) over (
    partition by least(user_1_id, user_2_id), greatest(user_1_id, user_2_id) order by updated_at desc, id) keep
  from public.conversations)
update public.messages m set conversation_id = r.keep from ranked r
  where m.conversation_id = r.id and r.id <> r.keep;
delete from public.conversations c using (
  select id, first_value(id) over (
    partition by least(user_1_id, user_2_id), greatest(user_1_id, user_2_id) order by updated_at desc, id) keep
  from public.conversations) r
  where c.id = r.id and r.id <> r.keep;
create unique index if not exists conversations_pair_key
  on public.conversations (least(user_1_id, user_2_id), greatest(user_1_id, user_2_id));

do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'messages' and column_name = 'receiver_id') then
    insert into public.conversations (user_1_id, user_2_id, last_message, updated_at)
      select distinct on (least(sender_id, receiver_id), greatest(sender_id, receiver_id))
             least(sender_id, receiver_id), greatest(sender_id, receiver_id), left(content, 200), created_at
      from public.messages
      where conversation_id is null and sender_id <> receiver_id
      order by least(sender_id, receiver_id), greatest(sender_id, receiver_id), created_at desc
      on conflict do nothing;
    update public.messages m set conversation_id = c.id from public.conversations c
      where m.conversation_id is null
        and least(c.user_1_id, c.user_2_id) = least(m.sender_id, m.receiver_id)
        and greatest(c.user_1_id, c.user_2_id) = greatest(m.sender_id, m.receiver_id);
  end if;
end $$;

update public.conversations c set last_message = left(m.content, 200), updated_at = m.created_at
  from (select distinct on (conversation_id) conversation_id, content, created_at
        from public.messages order by conversation_id, created_at desc) m
  where m.conversation_id = c.id;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  type text default 'system',
  is_read boolean default false,
  created_at timestamptz default now()
);
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('job', 'system', 'connection', 'comment', 'like', 'message'));

-- Bring old rows inside the limits below; otherwise their next update would fail.
update public.profiles set
  name = coalesce(nullif(left(btrim(name), 100), ''), 'UIU Member'),
  dept = left(dept, 60), batch = left(batch, 10), job_title = left(job_title, 120), company = left(company, 120),
  location = left(location, 120), bio = left(bio, 2000),
  skills = (array_remove(skills, null))[1:100], achievements = (array_remove(achievements, null))[1:100],
  experience = case when jsonb_typeof(experience) = 'array' then experience else '[]' end,
  education = case when jsonb_typeof(education) = 'array' then education else '[]' end,
  links = case when jsonb_typeof(links) = 'object' then links else '{}' end;

-- ───────────────────────── SIZE LIMITS ─────────────────────────
-- NOT VALID: enforced for every new write without rejecting rows that already exist.
do $$
declare c record;
begin
  for c in select * from (values
    ('profiles', 'profiles_limits', $c$char_length(btrim(name)) between 1 and 100
      and user_type in ('alumni', 'student')
      and coalesce(char_length(dept), 0) <= 60 and coalesce(char_length(batch), 0) <= 10
      and coalesce(char_length(job_title), 0) <= 120 and coalesce(char_length(company), 0) <= 120
      and coalesce(char_length(location), 0) <= 120 and coalesce(char_length(bio), 0) <= 2000
      and coalesce(char_length(profile_photo), 0) <= 500
      and coalesce(cardinality(skills), 0) <= 100 and array_position(skills, null) is null
      and coalesce(cardinality(achievements), 0) <= 100 and array_position(achievements, null) is null
      and coalesce(char_length(array_to_string_safe(skills)), 0) <= 2000
      and coalesce(char_length(array_to_string_safe(achievements)), 0) <= 4000
      and coalesce(jsonb_typeof(experience), 'array') = 'array' and coalesce(char_length(experience::text), 0) <= 20000
      and coalesce(jsonb_typeof(education), 'array') = 'array' and coalesce(char_length(education::text), 0) <= 20000
      and coalesce(jsonb_typeof(links), 'object') = 'object' and coalesce(char_length(links::text), 0) <= 1000$c$),
    ('jobs', 'jobs_limits', $c$char_length(btrim(title)) between 1 and 150 and char_length(btrim(company)) between 1 and 120
      and char_length(location) <= 120 and coalesce(char_length(salary), 0) <= 60
      and coalesce(char_length(category), 0) <= 60 and coalesce(char_length(description), 0) <= 10000$c$),
    ('posts', 'posts_limits', $c$char_length(btrim(content)) between 1 and 20000$c$),
    ('messages', 'messages_limits', $c$char_length(btrim(content)) between 1 and 20000 and conversation_id is not null$c$),
    ('job_applications', 'job_applications_limits', $c$coalesce(char_length(cover_letter), 0) <= 5000
      and coalesce(char_length(resume_url), 0) <= 300$c$)
  ) v(tbl, con, expr)
  loop
    if c.tbl = 'profiles' then
      -- array_to_string is only STABLE for generic arrays; for text[] it is safe in a check.
      create or replace function public.array_to_string_safe(text[]) returns text
        language sql immutable set search_path = '' as 'select pg_catalog.array_to_string($1, '','')';
    end if;
    execute format('alter table public.%I drop constraint if exists %I', c.tbl, c.con);
    execute format('alter table public.%I add constraint %I check (%s) not valid', c.tbl, c.con, c.expr);
  end loop;
end $$;

-- ───────────────────────── INDEXES ─────────────────────────
create index if not exists idx_profiles_search on public.profiles using gin (search_text gin_trgm_ops);
create index if not exists idx_profiles_dept_batch on public.profiles (dept, batch text_pattern_ops);
create index if not exists idx_profiles_name on public.profiles (name, id);
create index if not exists idx_profiles_updated on public.profiles (updated_at desc, id);
create index if not exists idx_jobs_posted_at on public.jobs (posted_at desc);
create index if not exists idx_jobs_posted_by on public.jobs (posted_by, posted_at desc);
create index if not exists idx_applications_applicant on public.job_applications (applicant_id, applied_at desc);
create index if not exists idx_applications_resume on public.job_applications (resume_url);
create index if not exists idx_events_date on public.events (event_date desc);
create index if not exists idx_attendance_profile on public.event_attendance (profile_id);
create index if not exists idx_posts_created_at on public.posts (created_at desc);
create index if not exists idx_posts_author on public.posts (author_id, created_at desc);
create index if not exists idx_comments_post on public.post_comments (post_id, created_at);
create index if not exists idx_comments_author on public.post_comments (author_id, created_at desc);
create index if not exists idx_connections_user on public.connections (user_id, created_at desc);
create index if not exists idx_connections_friend on public.connections (friend_id, status);
create index if not exists idx_conversations_1 on public.conversations (user_1_id, updated_at desc);
create index if not exists idx_conversations_2 on public.conversations (user_2_id, updated_at desc);
create index if not exists idx_messages_conversation on public.messages (conversation_id, created_at desc);
create index if not exists idx_messages_sender on public.messages (sender_id, created_at desc);
create index if not exists idx_notifications_profile on public.notifications (profile_id, created_at desc);

-- ───────────────────────── AUTOMATION ─────────────────────────
-- Any UIU address: name@uiu.ac.bd, name@bscse.uiu.ac.bd and so on. A lookalike such as uiu.ac.bd.example.com fails.
create or replace function public.is_uiu_email(mail text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(lower(mail) ~ '^[^@[:space:]]+@([a-z0-9-]+\.)*uiu\.ac\.bd$', false);
$$;

create or replace function public.create_profile(uid uuid, mail text, meta jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare kind text;
begin
  meta := coalesce(meta, '{}'::jsonb);
  kind := case when meta->>'user_type' in ('alumni', 'student') then meta->>'user_type' else 'student' end;
  insert into public.profiles (id, name, user_type, dept, batch, education)
  values (
    uid,
    left(coalesce(nullif(btrim(meta->>'full_name'), ''), nullif(btrim(meta->>'name'), ''),
                  nullif(split_part(coalesce(mail, ''), '@', 1), ''), 'UIU Member'), 100),
    kind,
    left(nullif(btrim(meta->>'dept'), ''), 60),
    left(nullif(btrim(meta->>'batch'), ''), 10),
    case when kind = 'student'
      then '[{"school": "United International University", "degree": "Undergraduate", "period": "Present", "grade": "Active"}]'::jsonb
      else '[]'::jsonb end)
  on conflict (id) do nothing;
  insert into public.profile_private (id, email, student_id)
  values (uid, mail, left(nullif(regexp_replace(coalesce(meta->>'student_id', ''), '[^0-9A-Za-z]', '', 'g'), ''), 30))
  on conflict (id) do nothing;
end $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Covers the sign-up form, Google and the API: no other address can have an account.
  if not public.is_uiu_email(new.email) then
    raise exception 'A UIU email address is required.' using errcode = 'P0001';
  end if;
  perform public.create_profile(new.id, new.email, new.raw_user_meta_data);
  return new;
end $$;
create or replace trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts created while the old trigger was missing, and the batch it never saved.
do $$
declare u record;
begin
  for u in select * from auth.users a where not exists (select 1 from public.profile_private p where p.id = a.id) loop
    perform public.create_profile(u.id, u.email, u.raw_user_meta_data);
  end loop;
end $$;
update public.profiles p set batch = left(btrim(u.raw_user_meta_data->>'batch'), 10)
  from auth.users u where u.id = p.id and p.batch is null and btrim(u.raw_user_meta_data->>'batch') <> '';

-- Google sign-ups arrive without these details. Works once: after that only staff can change them.
create or replace function public.complete_profile(kind text, department text, batch_code text, sid text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if kind is null or kind not in ('alumni', 'student') or coalesce(btrim(department), '') = ''
     or coalesce(batch_code, '') !~ '^[0-9]{3}$' or char_length(coalesce(sid, '')) > 30 then
    raise exception 'Please fill in every field.' using errcode = 'P0001';
  end if;
  -- Staff verified the member's type, so a verified member keeps it.
  update public.profiles set user_type = case when verified then user_type else kind end,
      dept = left(btrim(department), 60), batch = batch_code
    where id = auth.uid() and coalesce(dept, '') = '';
  if not found then raise exception 'Your profile is already complete.' using errcode = 'P0001'; end if;
  update public.profile_private set student_id = nullif(regexp_replace(coalesce(sid, ''), '[^0-9A-Za-z]', '', 'g'), '')
    where id = auth.uid() and student_id is null;
end $$;

create or replace function public.handle_user_email_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_uiu_email(new.email) then
    raise exception 'A UIU email address is required.' using errcode = 'P0001';
  end if;
  update public.profile_private set email = new.email where id = new.id;
  return new;
end $$;
create or replace trigger on_auth_user_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email) execute function public.handle_user_email_change();

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Skips a notification the member already has unread, so repeating an action cannot flood them.
create or replace function public.notify_member(member uuid, message text, kind text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (profile_id, title, type)
  select member, message, kind where member is not null and not exists (
    select 1 from public.notifications n
    where n.profile_id = member and n.title = message and n.type = kind and not n.is_read);
$$;

create or replace function public.on_event_attendance() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.events set attendees_count = coalesce(attendees_count, 0) + 1 where id = new.event_id;
  else
    update public.events set attendees_count = greatest(coalesce(attendees_count, 0) - 1, 0) where id = old.event_id;
  end if;
  return null;
end $$;
drop trigger if exists event_attendance_count on public.event_attendance;
create trigger event_attendance_count after insert or delete on public.event_attendance
  for each row execute function public.on_event_attendance();

create or replace function public.on_post_comment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    update public.posts set comments_count = greatest(comments_count - 1, 0) where id = old.post_id;
    return null;
  end if;
  update public.posts set comments_count = comments_count + 1 where id = new.post_id;
  perform public.notify_member(p.author_id, a.name || ' commented on your post', 'comment')
    from public.posts p join public.profiles a on a.id = new.author_id
    where p.id = new.post_id and p.author_id <> new.author_id;
  return null;
end $$;
drop trigger if exists post_comments_sync on public.post_comments;
create trigger post_comments_sync after insert or delete on public.post_comments
  for each row execute function public.on_post_comment();

create or replace function public.on_connection_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and new.status = 'pending' then
    perform public.notify_member(new.friend_id, name || ' wants to connect with you', 'connection') from public.profiles where id = new.user_id;
  elsif (tg_op = 'INSERT' or old.status <> 'accepted') and new.status = 'accepted' then
    update public.profiles set connections_count = coalesce(connections_count, 0) + 1
      where id in (new.user_id, new.friend_id);
    perform public.notify_member(new.user_id, name || ' accepted your connection request', 'connection') from public.profiles where id = new.friend_id;
  end if;
  return null;
end $$;
create or replace function public.on_connection_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'accepted' then
    update public.profiles set connections_count = greatest(coalesce(connections_count, 0) - 1, 0)
      where id in (old.user_id, old.friend_id);
  end if;
  return null;
end $$;
drop trigger if exists connections_sync on public.connections;
create trigger connections_sync after insert or update on public.connections
  for each row execute function public.on_connection_change();
drop trigger if exists connections_removed on public.connections;
create trigger connections_removed after delete on public.connections
  for each row execute function public.on_connection_delete();

create or replace function public.on_job_application() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform public.notify_member(j.posted_by, a.name || ' applied to your job: ' || j.title, 'job')
      from public.jobs j join public.profiles a on a.id = new.applicant_id
      where j.id = new.job_id and j.posted_by is not null;
  elsif new.status is distinct from old.status then
    perform public.notify_member(new.applicant_id, 'Your application for ' || j.title || ' is now: ' || new.status, 'job')
      from public.jobs j where j.id = new.job_id;
  end if;
  return null;
end $$;
drop trigger if exists job_applications_notify on public.job_applications;
create trigger job_applications_notify after insert or update of status on public.job_applications
  for each row execute function public.on_job_application();

create or replace function public.on_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations set last_message = left(new.content, 200), updated_at = new.created_at
    where id = new.conversation_id;
  return null;
end $$;
drop trigger if exists messages_touch_conversation on public.messages;
create trigger messages_touch_conversation after insert on public.messages
  for each row execute function public.on_message();

-- Abuse guard. Actions are logged separately, so deleting the result does not reset the limit.
create table if not exists public.rate_events (
  actor uuid not null references auth.users(id) on delete cascade,
  action text not null,
  at timestamptz not null default clock_timestamp()
);
create index if not exists idx_rate_events on public.rate_events (actor, action, at);

create or replace function public.rate_limit(who uuid, what text, max_count int, period interval) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if who is null then return; end if;
  -- One at a time per member and action, so parallel requests cannot slip past the count.
  perform pg_advisory_xact_lock(hashtextextended(who::text || what, 0));
  delete from public.rate_events where actor = who and action = what and at < clock_timestamp() - period;
  if (select count(*) from public.rate_events where actor = who and action = what) >= max_count then
    raise exception 'You are doing that too often. Please wait a little and try again.' using errcode = 'P0001';
  end if;
  insert into public.rate_events (actor, action) values (who, what);
end $$;

create or replace function public.enforce_rate_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- auth.uid() is null for staff working in the dashboard; they are not limited.
  perform public.rate_limit(auth.uid(), tg_table_name || ':' || tg_op, tg_argv[0]::int, tg_argv[1]::interval);
  return new;
end $$;
do $$
declare r record;
begin
  for r in select * from (values
    ('posts', 'insert', '10', '5 minutes'),
    ('post_comments', 'insert', '20', '1 minute'),
    ('messages', 'insert', '60', '1 minute'),
    ('jobs', 'insert', '20', '1 day'),
    ('job_applications', 'insert', '30', '1 hour'),
    ('job_applications', 'update', '200', '1 hour'),
    ('connections', 'insert', '50', '1 hour'),
    ('saved_items', 'insert', '200', '1 hour'),
    ('event_attendance', 'insert', '60', '1 hour')
  ) v(tbl, op, max, win)
  loop
    execute format('create or replace trigger %I before %s on public.%I for each row
      execute function public.enforce_rate_limit(%L, %L)', 'rate_limit_' || r.op, r.op, r.tbl, r.max, r.win);
  end loop;
end $$;

-- The only way to open a conversation; returns the existing one if there is one.
create or replace function public.get_or_create_conversation(other_user uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); found_id uuid;
begin
  if me is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if other_user is null or other_user = me
     or not exists (select 1 from public.profiles where id = other_user) then
    raise exception 'That member does not exist' using errcode = 'P0001';
  end if;
  select id into found_id from public.conversations
    where least(user_1_id, user_2_id) = least(me, other_user)
      and greatest(user_1_id, user_2_id) = greatest(me, other_user);
  if found_id is not null then return found_id; end if;
  perform public.rate_limit(me, 'conversations', 30, '1 hour');
  insert into public.conversations (user_1_id, user_2_id)
    values (least(me, other_user), greatest(me, other_user)) on conflict do nothing;
  select id into found_id from public.conversations
    where least(user_1_id, user_2_id) = least(me, other_user)
      and greatest(user_1_id, user_2_id) = greatest(me, other_user);
  return found_id;
end $$;

-- ───────────────────────── ROW LEVEL SECURITY ─────────────────────────
-- Start clean: remove every earlier policy and grant, including unknown ones.
do $$
declare p record; t text;
begin
  for p in select tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

grant select on public.profiles to authenticated;
grant update (name, job_title, company, location, bio, skills, experience, education, achievements, links, profile_photo)
  on public.profiles to authenticated;
create policy "members read profiles" on public.profiles for select to authenticated using (true);
create policy "owner edits profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select, update (phone) on public.profile_private to authenticated;
create policy "owner reads contact details" on public.profile_private for select to authenticated
  using (id = (select auth.uid()));
create policy "owner edits phone" on public.profile_private for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select, delete, insert (posted_by, title, company, location, job_type, category, salary, description),
  update (title, company, location, job_type, category, salary, description) on public.jobs to authenticated;
create policy "members read jobs" on public.jobs for select to authenticated using (true);
-- Applicants hand over their CV, so only alumni that staff have verified may collect them.
create policy "verified alumni post own jobs" on public.jobs for insert to authenticated with check (
  posted_by = (select auth.uid())
  and exists (select 1 from public.profiles where id = (select auth.uid()) and user_type = 'alumni' and verified));
create policy "poster edits job" on public.jobs for update to authenticated
  using (posted_by = (select auth.uid())) with check (posted_by = (select auth.uid()));
create policy "poster deletes job" on public.jobs for delete to authenticated using (posted_by = (select auth.uid()));

grant select, insert (job_id, applicant_id, cover_letter, resume_url), update (status)
  on public.job_applications to authenticated;
create policy "applicant and poster read application" on public.job_applications for select to authenticated using (
  applicant_id = (select auth.uid())
  or exists (select 1 from public.jobs j where j.id = job_id and j.posted_by = (select auth.uid())));
create policy "apply as yourself" on public.job_applications for insert to authenticated with check (
  applicant_id = (select auth.uid())
  and (coalesce(resume_url, '') = '' or resume_url like (select auth.uid())::text || '/%')
  and not exists (select 1 from public.jobs j where j.id = job_id and j.posted_by = (select auth.uid())));
create policy "poster sets status" on public.job_applications for update to authenticated
  using (exists (select 1 from public.jobs j where j.id = job_id and j.posted_by = (select auth.uid())))
  with check (exists (select 1 from public.jobs j where j.id = job_id and j.posted_by = (select auth.uid())));

-- Events are created by university staff in the Supabase dashboard.
grant select on public.events to authenticated;
create policy "members read events" on public.events for select to authenticated using (true);

grant select, delete, insert (event_id, profile_id) on public.event_attendance to authenticated;
create policy "own attendance" on public.event_attendance for select to authenticated using (profile_id = (select auth.uid()));
create policy "join open events" on public.event_attendance for insert to authenticated with check (
  profile_id = (select auth.uid())
  and exists (select 1 from public.events e where e.id = event_id and e.event_date >= current_date - 1));
create policy "leave event" on public.event_attendance for delete to authenticated using (profile_id = (select auth.uid()));

grant select, delete, insert (author_id, content) on public.posts to authenticated;
create policy "members read posts" on public.posts for select to authenticated using (true);
create policy "post as yourself" on public.posts for insert to authenticated with check (author_id = (select auth.uid()));
create policy "author deletes post" on public.posts for delete to authenticated using (author_id = (select auth.uid()));

grant select, delete, insert (post_id, author_id, content) on public.post_comments to authenticated;
create policy "members read comments" on public.post_comments for select to authenticated using (true);
create policy "comment as yourself" on public.post_comments for insert to authenticated with check (author_id = (select auth.uid()));
create policy "author deletes comment" on public.post_comments for delete to authenticated using (author_id = (select auth.uid()));

grant select, delete, insert (user_id, item_type, item_id) on public.saved_items to authenticated;
create policy "own saved items" on public.saved_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, delete, insert (user_id, friend_id), update (status) on public.connections to authenticated;
create policy "own connections" on public.connections for select to authenticated
  using ((select auth.uid()) in (user_id, friend_id));
create policy "request connection" on public.connections for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');
create policy "answer request" on public.connections for update to authenticated
  using (friend_id = (select auth.uid()) and status = 'pending')
  with check (friend_id = (select auth.uid()) and status = 'accepted');
create policy "remove connection" on public.connections for delete to authenticated
  using ((select auth.uid()) in (user_id, friend_id));

grant select on public.conversations to authenticated;
create policy "own conversations" on public.conversations for select to authenticated
  using ((select auth.uid()) in (user_1_id, user_2_id));

grant select, insert (conversation_id, sender_id, content), update (is_read) on public.messages to authenticated;
create policy "read own conversations" on public.messages for select to authenticated using (
  exists (select 1 from public.conversations c where c.id = conversation_id
          and (select auth.uid()) in (c.user_1_id, c.user_2_id)));
create policy "send in own conversations" on public.messages for insert to authenticated with check (
  sender_id = (select auth.uid())
  and exists (select 1 from public.conversations c where c.id = conversation_id
              and (select auth.uid()) in (c.user_1_id, c.user_2_id)));
create policy "receiver marks read" on public.messages for update to authenticated
  using (sender_id <> (select auth.uid())
    and exists (select 1 from public.conversations c where c.id = conversation_id
                and (select auth.uid()) in (c.user_1_id, c.user_2_id)))
  with check (sender_id <> (select auth.uid()));

grant select, update (is_read) on public.notifications to authenticated;
create policy "own notifications" on public.notifications for select to authenticated using (profile_id = (select auth.uid()));
create policy "mark own read" on public.notifications for update to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

-- Trigger functions must not be callable through the API.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p
           where p.pronamespace = 'public'::regnamespace and p.prosecdef loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.get_or_create_conversation(uuid) to authenticated;
grant execute on function public.complete_profile(text, text, text, text) to authenticated;

-- New tables are private until someone grants access on purpose.
alter default privileges in schema public revoke all on tables from anon, authenticated;

-- ───────────────────────── FILE STORAGE ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('profiles', 'profiles', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('resumes', 'resumes', false, 5242880, array['application/pdf', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Policies add up, so one broad leftover would reopen these files. Remove every earlier policy that
-- names these buckets or is not tied to any bucket; policies for other buckets are kept.
do $$
declare p record;
begin
  for p in select policyname, coalesce(qual, '') || ' ' || coalesce(with_check, '') rule
           from pg_policies where schemaname = 'storage' and tablename = 'objects' loop
    if p.rule ~ '''(profiles|resumes)''' or p.rule !~ 'bucket_id' then
      execute format('drop policy %I on storage.objects', p.policyname);
    end if;
  end loop;
end $$;

create or replace function public.can_add_resume() returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) < 50 from storage.objects
  where bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text;
$$;
revoke execute on function public.can_add_resume() from public, anon;
grant execute on function public.can_add_resume() to authenticated;

create policy "linkeduiu upload own files" on storage.objects for insert to authenticated with check (
  (bucket_id = 'profiles' and name = (select auth.uid())::text || '/profile.jpg')
  or (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text and public.can_add_resume()));
create policy "linkeduiu replace own photo" on storage.objects for update to authenticated
  using (bucket_id = 'profiles' and name = (select auth.uid())::text || '/profile.jpg')
  with check (bucket_id = 'profiles' and name = (select auth.uid())::text || '/profile.jpg');
create policy "linkeduiu delete own files" on storage.objects for delete to authenticated using (
  bucket_id in ('profiles', 'resumes') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "linkeduiu read files" on storage.objects for select to authenticated using (
  (bucket_id in ('profiles', 'resumes') and (storage.foldername(name))[1] = (select auth.uid())::text)
  or (bucket_id = 'resumes' and exists (
    select 1 from public.job_applications a left join public.jobs j on j.id = a.job_id
    where a.resume_url = objects.name and (select auth.uid()) in (a.applicant_id, j.posted_by))));

-- ───────────────────────── REALTIME ─────────────────────────
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['messages', 'conversations', 'notifications'] loop
      if not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;

reset search_path;

-- =============================================================================
-- University Guidance - Supabase schema
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- The script is re-runnable: types/tables are created only if missing,
-- functions are replaced, and triggers/policies are dropped and recreated.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Enum types
-- -----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('student', 'expert', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  -- open        : posted by student, waiting for an expert
  -- assigned    : an expert has been assigned
  -- in_progress : expert is working on it
  -- delivered   : expert has submitted a delivery
  -- revision    : student requested changes to the delivery
  -- completed   : student accepted the delivery
  -- cancelled   : withdrawn by student or admin
  create type public.request_status as enum
    ('open', 'assigned', 'in_progress', 'delivered', 'revision', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

-- Upgrade databases created before 'revision' existed.
alter type public.request_status add value if not exists 'revision' after 'delivered';

do $$ begin
  create type public.assignment_status as enum ('active', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.delivery_status as enum ('submitted', 'accepted', 'revision_requested');
exception when duplicate_object then null; end $$;


-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------

-- Columns added after the first release (no-op on fresh installs).
do $$ begin
  if to_regclass('public.profiles') is not null then
    alter table public.profiles add column if not exists phone text;
    if not exists (select 1 from pg_constraint where conname = 'profiles_phone_format') then
      alter table public.profiles add constraint profiles_phone_format
        check (phone is null or phone ~ '^\+?[0-9 ()-]{7,20}$');
    end if;
  end if;
end $$;

-- profiles: one row per auth user (created automatically by trigger below)
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  email       text not null,
  role        public.user_role not null default 'student',
  avatar_url  text,
  phone       text constraint profiles_phone_format
                check (phone is null or phone ~ '^\+?[0-9 ()-]{7,20}$'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- requests: help requests posted by students
create table if not exists public.requests (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title        text not null check (char_length(title) between 3 and 200),
  subject      text not null check (char_length(subject) between 2 and 100),
  description  text not null,
  budget       numeric(10, 2) check (budget is null or budget >= 0),
  deadline     timestamptz,
  status       public.request_status not null default 'open',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- request_attachments: files uploaded with a request (stored in Storage bucket "attachments")
create table if not exists public.request_attachments (
  id           uuid primary key default gen_random_uuid(),
  request_id   uuid not null references public.requests (id) on delete cascade,
  uploaded_by  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  file_name    text not null,
  file_path    text not null unique,        -- path inside the bucket: <request_id>/<file>
  file_size    bigint check (file_size is null or file_size >= 0),
  mime_type    text,
  created_at   timestamptz not null default now()
);

-- assignments: links a request to the expert working on it (one per request)
create table if not exists public.assignments (
  id            uuid primary key default gen_random_uuid(),
  request_id    uuid not null unique references public.requests (id) on delete cascade,
  expert_id     uuid not null references public.profiles (id) on delete cascade,
  assigned_by   uuid default auth.uid() references public.profiles (id) on delete set null,
  status        public.assignment_status not null default 'active',
  agreed_price  numeric(10, 2) check (agreed_price is null or agreed_price >= 0),
  assigned_at   timestamptz not null default now(),
  completed_at  timestamptz,
  updated_at    timestamptz not null default now()
);

-- chat_messages: private chat per request between student, assigned expert and admins
create table if not exists public.chat_messages (
  id          uuid primary key default gen_random_uuid(),
  request_id  uuid not null references public.requests (id) on delete cascade,
  sender_id   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  content     text not null check (char_length(content) between 1 and 5000),
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);

-- deliveries: work submitted by the expert for an assignment
create table if not exists public.deliveries (
  id             uuid primary key default gen_random_uuid(),
  assignment_id  uuid not null references public.assignments (id) on delete cascade,
  request_id     uuid not null references public.requests (id) on delete cascade,
  submitted_by   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  message        text,
  file_name      text,
  file_path      text,                       -- path inside the "deliveries" bucket: <request_id>/<file>
  status         public.delivery_status not null default 'submitted',
  feedback       text,                       -- student's feedback when requesting a revision
  created_at     timestamptz not null default now(),
  reviewed_at    timestamptz
);


-- -----------------------------------------------------------------------------
-- 3. Indexes
-- -----------------------------------------------------------------------------
create index if not exists requests_student_id_idx        on public.requests (student_id);
create index if not exists requests_status_idx            on public.requests (status);
create index if not exists request_attachments_request_idx on public.request_attachments (request_id);
create index if not exists assignments_expert_id_idx      on public.assignments (expert_id);
create index if not exists chat_messages_request_idx      on public.chat_messages (request_id, created_at);
create index if not exists deliveries_assignment_idx      on public.deliveries (assignment_id);
create index if not exists deliveries_request_idx         on public.deliveries (request_id);


-- -----------------------------------------------------------------------------
-- 4. Helper functions
--    SECURITY DEFINER so they can read tables without triggering RLS recursion.
-- -----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.current_user_role()
returns public.user_role
language sql stable security definer set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Student who owns the request, its assigned expert, or an admin.
create or replace function public.is_request_participant(p_request_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_admin()
    or exists (
      select 1 from public.requests r
      where r.id = p_request_id and r.student_id = auth.uid()
    )
    or exists (
      select 1 from public.assignments a
      where a.request_id = p_request_id
        and a.expert_id = auth.uid()
        and a.status <> 'cancelled'
    );
$$;

-- Participants, plus any expert while the request is still open (so they can review it).
create or replace function public.can_view_request(p_request_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_request_participant(p_request_id)
    or (
      public.current_user_role() = 'expert'
      and exists (
        select 1 from public.requests r
        where r.id = p_request_id and r.status = 'open'
      )
    );
$$;

-- A user can see another user's profile if they share a request (student <-> expert).
create or replace function public.shares_request_with(p_user_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.requests r
    join public.assignments a on a.request_id = r.id
    where (r.student_id = auth.uid() and a.expert_id = p_user_id)
       or (a.expert_id = auth.uid() and r.student_id = p_user_id)
  );
$$;

-- Safely turn the first folder of a storage path into a uuid (null if invalid).
create or replace function public.storage_request_id(p_name text)
returns uuid
language plpgsql immutable set search_path = ''
as $$
begin
  return (storage.foldername(p_name))[1]::uuid;
exception when others then
  return null;
end;
$$;


-- -----------------------------------------------------------------------------
-- 5. Trigger functions
-- -----------------------------------------------------------------------------

-- 5a. Create a profile row whenever a new auth user signs up.
--     Role may be passed in signUp options.data.role as 'student' or 'expert';
--     'admin' can never be self-assigned.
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5b. Keep profiles.email in sync when the auth email changes.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- 5c. Generic updated_at maintenance.
create or replace function public.set_updated_at()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists requests_set_updated_at on public.requests;
create trigger requests_set_updated_at
  before update on public.requests
  for each row execute function public.set_updated_at();

drop trigger if exists assignments_set_updated_at on public.assignments;
create trigger assignments_set_updated_at
  before update on public.assignments
  for each row execute function public.set_updated_at();

-- 5d. Users may edit their own profile, but only admins may change role/email.
--     (auth.uid() is null for SQL editor / service role, which is allowed.)
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Only admins can change user roles';
    end if;
    -- Auth's own email sync runs with auth.uid() = null, so it is not blocked here.
    if new.email is distinct from old.email then
      raise exception 'Email is managed by authentication and cannot be edited directly';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_fields on public.profiles;
create trigger profiles_protect_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- 5e. When an expert is assigned, move the request to "assigned".
create or replace function public.handle_assignment_created()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select role from public.profiles where id = new.expert_id) is distinct from 'expert' then
    raise exception 'Assigned user must have the expert role';
  end if;
  update public.requests set status = 'assigned'
  where id = new.request_id and status = 'open';
  return new;
end;
$$;

drop trigger if exists on_assignment_created on public.assignments;
create trigger on_assignment_created
  after insert on public.assignments
  for each row execute function public.handle_assignment_created();

-- 5f. When a delivery is submitted, move the request to "delivered".
--     When the student accepts it, complete the request and the assignment.
--     When the student asks for a revision, move the request to "revision".
create or replace function public.handle_delivery_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.requests set status = 'delivered' where id = new.request_id;
  elsif new.status is distinct from old.status then
    if new.status = 'accepted' then
      update public.requests set status = 'completed' where id = new.request_id;
      update public.assignments
        set status = 'completed', completed_at = now()
        where id = new.assignment_id;
    elsif new.status = 'revision_requested' then
      update public.requests set status = 'revision' where id = new.request_id;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists on_delivery_change on public.deliveries;
create trigger on_delivery_change
  after insert or update of status on public.deliveries
  for each row execute function public.handle_delivery_change();

-- 5g. Deliveries: request_id must match the assignment, and only the
--     student/admin may change review fields (status/feedback/reviewed_at).
create or replace function public.validate_delivery()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not exists (
      select 1 from public.assignments
      where id = new.assignment_id and request_id = new.request_id
    ) then
      raise exception 'Delivery request_id does not match the assignment';
    end if;
    new.status := 'submitted';
    new.reviewed_at := null;
  else
    -- Core delivery content is immutable once submitted.
    new.assignment_id := old.assignment_id;
    new.request_id    := old.request_id;
    new.submitted_by  := old.submitted_by;
    if not public.is_admin() then
      new.message   := old.message;
      new.file_name := old.file_name;
      new.file_path := old.file_path;
    end if;
    if new.status is distinct from old.status then
      new.reviewed_at := now();
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists deliveries_validate on public.deliveries;
create trigger deliveries_validate
  before insert or update on public.deliveries
  for each row execute function public.validate_delivery();


-- 5h. Chat messages are immutable; recipients may only set read_at.
create or replace function public.protect_chat_message()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.request_id := old.request_id;
    new.sender_id  := old.sender_id;
    new.content    := old.content;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

drop trigger if exists chat_messages_protect on public.chat_messages;
create trigger chat_messages_protect
  before update on public.chat_messages
  for each row execute function public.protect_chat_message();


-- -----------------------------------------------------------------------------
-- 6. Row Level Security
-- -----------------------------------------------------------------------------
alter table public.profiles            enable row level security;
alter table public.requests            enable row level security;
alter table public.request_attachments enable row level security;
alter table public.assignments         enable row level security;
alter table public.chat_messages       enable row level security;
alter table public.deliveries          enable row level security;

-- ---------- profiles ----------
drop policy if exists "profiles: read own"                on public.profiles;
drop policy if exists "profiles: read counterpart"        on public.profiles;
drop policy if exists "profiles: admin read all"          on public.profiles;
drop policy if exists "profiles: update own"              on public.profiles;
drop policy if exists "profiles: admin update all"        on public.profiles;
drop policy if exists "profiles: admin delete"            on public.profiles;

create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = auth.uid());

create policy "profiles: read counterpart" on public.profiles
  for select to authenticated using (public.shares_request_with(id));

create policy "profiles: admin read all" on public.profiles
  for select to authenticated using (public.is_admin());

create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "profiles: admin update all" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "profiles: admin delete" on public.profiles
  for delete to authenticated using (public.is_admin());
-- No INSERT policy: rows are created only by the handle_new_user trigger.

-- ---------- requests ----------
drop policy if exists "requests: view"                  on public.requests;
drop policy if exists "requests: student insert"        on public.requests;
drop policy if exists "requests: student update own"    on public.requests;
drop policy if exists "requests: student delete open"   on public.requests;
drop policy if exists "requests: expert update status"  on public.requests;
drop policy if exists "requests: admin all"             on public.requests;

create policy "requests: view" on public.requests
  for select to authenticated using (public.can_view_request(id));

create policy "requests: student insert" on public.requests
  for insert to authenticated
  with check (
    student_id = auth.uid()
    and status = 'open'
    and public.current_user_role() = 'student'
  );

-- Students can edit their own request and may only set it to open/cancelled/completed.
-- (assigned/in_progress/delivered are set by triggers or the expert.)
create policy "requests: student update own" on public.requests
  for update to authenticated
  using (student_id = auth.uid())
  with check (
    student_id = auth.uid()
    and status in ('open', 'cancelled', 'completed')
  );

create policy "requests: student delete open" on public.requests
  for delete to authenticated
  using (student_id = auth.uid() and status = 'open');

-- Assigned expert can move the request to in_progress.
create policy "requests: expert update status" on public.requests
  for update to authenticated
  using (
    exists (
      select 1 from public.assignments a
      where a.request_id = requests.id
        and a.expert_id = auth.uid()
        and a.status = 'active'
    )
  )
  with check (status in ('assigned', 'in_progress'));

create policy "requests: admin all" on public.requests
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- request_attachments ----------
drop policy if exists "attachments: view"        on public.request_attachments;
drop policy if exists "attachments: insert"      on public.request_attachments;
drop policy if exists "attachments: delete own"  on public.request_attachments;

create policy "attachments: view" on public.request_attachments
  for select to authenticated using (public.can_view_request(request_id));

create policy "attachments: insert" on public.request_attachments
  for insert to authenticated
  with check (
    uploaded_by = auth.uid()
    and public.is_request_participant(request_id)
  );

create policy "attachments: delete own" on public.request_attachments
  for delete to authenticated
  using (uploaded_by = auth.uid() or public.is_admin());

-- ---------- assignments ----------
drop policy if exists "assignments: view"               on public.assignments;
drop policy if exists "assignments: expert update own"  on public.assignments;
drop policy if exists "assignments: admin all"          on public.assignments;

create policy "assignments: view" on public.assignments
  for select to authenticated
  using (
    expert_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.requests r
      where r.id = assignments.request_id and r.student_id = auth.uid()
    )
  );

-- Experts may update their own active assignment (e.g. cancel it); admins manage the rest.
create policy "assignments: expert update own" on public.assignments
  for update to authenticated
  using (expert_id = auth.uid() and status = 'active')
  with check (expert_id = auth.uid() and status in ('active', 'cancelled'));

-- Only admins create / reassign / delete assignments.
create policy "assignments: admin all" on public.assignments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- chat_messages ----------
drop policy if exists "chat: view"          on public.chat_messages;
drop policy if exists "chat: send"          on public.chat_messages;
drop policy if exists "chat: mark read"     on public.chat_messages;
drop policy if exists "chat: admin delete"  on public.chat_messages;

create policy "chat: view" on public.chat_messages
  for select to authenticated using (public.is_request_participant(request_id));

create policy "chat: send" on public.chat_messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_request_participant(request_id)
  );

-- Recipients can mark messages as read (sets read_at).
create policy "chat: mark read" on public.chat_messages
  for update to authenticated
  using (sender_id <> auth.uid() and public.is_request_participant(request_id))
  with check (sender_id <> auth.uid() and public.is_request_participant(request_id));

create policy "chat: admin delete" on public.chat_messages
  for delete to authenticated using (public.is_admin());

-- ---------- deliveries ----------
drop policy if exists "deliveries: view"            on public.deliveries;
drop policy if exists "deliveries: expert submit"   on public.deliveries;
drop policy if exists "deliveries: student review"  on public.deliveries;
drop policy if exists "deliveries: admin all"       on public.deliveries;

create policy "deliveries: view" on public.deliveries
  for select to authenticated using (public.is_request_participant(request_id));

create policy "deliveries: expert submit" on public.deliveries
  for insert to authenticated
  with check (
    submitted_by = auth.uid()
    and exists (
      select 1 from public.assignments a
      where a.id = deliveries.assignment_id
        and a.expert_id = auth.uid()
        and a.status = 'active'
    )
  );

-- Student who owns the request accepts or requests a revision.
create policy "deliveries: student review" on public.deliveries
  for update to authenticated
  using (
    exists (
      select 1 from public.requests r
      where r.id = deliveries.request_id and r.student_id = auth.uid()
    )
  )
  with check (status in ('accepted', 'revision_requested'));

create policy "deliveries: admin all" on public.deliveries
  for all to authenticated using (public.is_admin()) with check (public.is_admin());


-- -----------------------------------------------------------------------------
-- 7. Storage buckets (private) + policies
--    File paths must start with the request id:  <request_id>/<filename>
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', false),
       ('deliveries',  'deliveries',  false)
on conflict (id) do nothing;

drop policy if exists "attachments bucket: read"    on storage.objects;
drop policy if exists "attachments bucket: upload"  on storage.objects;
drop policy if exists "attachments bucket: delete"  on storage.objects;
drop policy if exists "deliveries bucket: read"     on storage.objects;
drop policy if exists "deliveries bucket: upload"   on storage.objects;

create policy "attachments bucket: read" on storage.objects
  for select to authenticated
  using (bucket_id = 'attachments' and public.can_view_request(public.storage_request_id(name)));

create policy "attachments bucket: upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'attachments' and public.is_request_participant(public.storage_request_id(name)));

create policy "attachments bucket: delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'attachments' and (owner_id = auth.uid()::text or public.is_admin()));

create policy "deliveries bucket: read" on storage.objects
  for select to authenticated
  using (bucket_id = 'deliveries' and public.is_request_participant(public.storage_request_id(name)));

create policy "deliveries bucket: upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'deliveries'
    and exists (
      select 1 from public.assignments a
      where a.request_id = public.storage_request_id(name)
        and a.expert_id = auth.uid()
        and a.status = 'active'
    )
  );


-- -----------------------------------------------------------------------------
-- 8. Realtime: chat messages + live status on requests and deliveries
--    (Realtime respects the RLS policies above.)
-- -----------------------------------------------------------------------------
do $$ begin
  alter publication supabase_realtime add table public.chat_messages;
exception when duplicate_object or undefined_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.requests;
exception when duplicate_object or undefined_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.deliveries;
exception when duplicate_object or undefined_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.assignments;
exception when duplicate_object or undefined_object then null; end $$;


-- -----------------------------------------------------------------------------
-- 8b. Aggregate, anonymous-safe stats for the landing page (counts only)
-- -----------------------------------------------------------------------------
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


-- -----------------------------------------------------------------------------
-- 9. Backfill profiles for users who signed up before this script was run
-- -----------------------------------------------------------------------------
insert into public.profiles (id, full_name, email)
select u.id, u.raw_user_meta_data ->> 'full_name', u.email
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);


-- -----------------------------------------------------------------------------
-- Make yourself an admin (run separately, replace the email):
--   update public.profiles set role = 'admin' where email = 'you@example.com';
-- -----------------------------------------------------------------------------

-- Quraani: three things.
--   1. A day's entry recorded in time but reaching the account late (offline) is taken.
--   2. Crash reports from the app.
--   3. A khatma shared by a halaqa: its thirty juz' taken by those in it.
--
-- Run once in the Supabase SQL Editor, after 20261113090000_closed_sessions.sql.

-- 1. Late entries ----------------------------------------------------------------------------------

-- A closed day (20261113090000_closed_sessions.sql) keeps its entry as it was, unless the phone
-- says the change was made while the day was still open: `editedAt` (ms), later than the entry the
-- account has and no later than the day's last open moment. The phone doesn't let a closed session
-- change, so an entry recorded offline in time arrives with a time that is; an older version of
-- the app sends none, and is refused as before.
create or replace function private.keep_closed_entry() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_new numeric := case when jsonb_typeof(new.data -> 'editedAt') = 'number' then (new.data ->> 'editedAt')::numeric end;
  v_old numeric := case when jsonb_typeof(old.data -> 'editedAt') = 'number' then (old.data ->> 'editedAt')::numeric else 0 end;
  -- The start of the day it closes, and a day more: phones count the week in their own calendar.
  v_closes numeric := extract(epoch from ((old.date + 8)::timestamp at time zone 'UTC')) * 1000;
begin
  if old.date > current_date - 8 then return new; end if;
  if not new.deleted and v_new > v_old and v_new < v_closes then return new; end if;
  if new.deleted and not old.deleted and exists (
    select 1 from public.halaqa_students s where s.halaqa = old.halaqa and s.id = old.student and s.deleted
  ) then
    return new;
  end if;
  -- As it was: the triggers after this one then see no change, and count none.
  return old;
end $$;

-- 2. Crash reports ---------------------------------------------------------------------------------

-- What went wrong in the app, where, and on what kind of phone; never whose it is: no account, and
-- the app takes addresses, numbers and links out of the message first. Sent only through
-- `report_crash`, read only here (the Table Editor, or the `private.crash_summary` view).
create table public.crash_reports (
  id bigint generated always as identity primary key,
  received_at timestamptz not null default now(),
  happened_at timestamptz,
  -- A random id made by the app for this, to tell one phone failing often from many failing once.
  install text not null check (install ~ '^[a-z0-9-]{8,64}$'),
  version text not null,
  build integer not null,
  platform text not null,
  os text not null,
  device text not null,
  screen text not null,
  -- The app closed (or a screen couldn't be shown); otherwise something failed quietly.
  fatal boolean not null,
  name text not null,
  message text not null,
  stack text not null,
  -- The same failure has the same signature, whatever the phone.
  signature text generated always as (md5(name || '|' || left(message, 200) || '|' || left(stack, 300))) stored
);
create index crash_reports_received on public.crash_reports (received_at);
create index crash_reports_install on public.crash_reports (install, received_at);
alter table public.crash_reports enable row level security;
revoke all on public.crash_reports from public, anon, authenticated;

-- Takes one report, signed in or not. At most 20 a day from one phone and 3000 a day in all;
-- reports are kept for 90 days. True when it was kept (or is not wanted): the app forgets it.
create function public.report_crash(p_report jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_install text := lower(left(coalesce(p_report ->> 'install', ''), 64));
begin
  if jsonb_typeof(p_report) is distinct from 'object' or v_install !~ '^[a-z0-9-]{8,64}$' then
    raise exception 'invalid_report' using errcode = 'P0001';
  end if;
  delete from public.crash_reports c where c.received_at < now() - interval '90 days';
  if (select count(*) from public.crash_reports c where c.install = v_install and c.received_at > now() - interval '1 day') >= 20
    or (select count(*) from public.crash_reports c where c.received_at > now() - interval '1 day') >= 3000 then
    return true;
  end if;
  insert into public.crash_reports (happened_at, install, version, build, platform, os, device, screen, fatal, name, message, stack)
  values (
    case when jsonb_typeof(p_report -> 'at') = 'number' and (p_report ->> 'at')::numeric between 0 and 4102444800000
      then to_timestamp((p_report ->> 'at')::numeric / 1000) end,
    v_install,
    left(coalesce(p_report ->> 'version', ''), 40),
    case when coalesce(p_report ->> 'build', '') ~ '^\d{1,9}$' then (p_report ->> 'build')::integer else 0 end,
    left(coalesce(p_report ->> 'platform', ''), 20),
    left(coalesce(p_report ->> 'os', ''), 40),
    left(coalesce(p_report ->> 'device', ''), 80),
    left(coalesce(p_report ->> 'screen', ''), 120),
    coalesce(p_report -> 'fatal' = 'true'::jsonb, false),
    left(coalesce(p_report ->> 'name', ''), 80),
    left(coalesce(p_report ->> 'message', ''), 1000),
    left(coalesce(p_report ->> 'stack', ''), 8000));
  return true;
end $$;

-- Each failure once, the most widespread first: `select * from private.crash_summary;`
create view private.crash_summary as
  select signature, count(*) as times, count(distinct install) as phones, bool_or(fatal) as fatal,
    max(name || ': ' || left(message, 200)) as error, max(version) as latest_version,
    string_agg(distinct version, ', ') as versions, string_agg(distinct screen, ', ') as screens,
    min(received_at) as first_seen, max(received_at) as last_seen, (array_agg(stack order by received_at desc))[1] as stack
  from public.crash_reports
  group by signature
  order by count(distinct install) desc, count(*) desc;
revoke all on private.crash_summary from public, anon, authenticated;

-- 3. The halaqa's khatma ----------------------------------------------------------------------------

-- One under way at a time; those finished stay, to count them.
create table public.halaqa_khatmas (
  id uuid primary key default gen_random_uuid(),
  halaqa text not null references public.halaqat (id) on delete cascade,
  number integer not null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  -- Stopped by a supervisor before it was finished.
  stopped_at timestamptz,
  unique (halaqa, number)
);
create unique index halaqa_khatmas_open on public.halaqa_khatmas (halaqa) where completed_at is null and stopped_at is null;

-- A juz' someone took: a participant (`student`), or a supervisor who isn't one. `user_id` is the
-- account that took it or was given it, if they have one.
create table public.halaqa_khatma_parts (
  khatma uuid not null references public.halaqa_khatmas (id) on delete cascade,
  juz smallint not null check (juz between 1 and 30),
  student text,
  user_id uuid references auth.users (id) on delete set null,
  taken_at timestamptz not null default now(),
  done_at timestamptz,
  primary key (khatma, juz)
);
create index halaqa_khatma_parts_user on public.halaqa_khatma_parts (user_id);
alter table public.halaqa_khatmas enable row level security;
alter table public.halaqa_khatma_parts enable row level security;
revoke all on public.halaqa_khatmas, public.halaqa_khatma_parts from public, anon, authenticated;

-- The participant the signed-in user is: a member's own, or the one a supervisor marked as
-- themselves (`account`, as the app keeps it).
create function private.my_student(p_halaqa text) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(private.halaqa_student(p_halaqa), (
    select s.id from public.halaqa_students s
    where s.halaqa = p_halaqa and not s.deleted and not s.data ? 'leftOn' and s.data ->> 'account' = (select auth.uid())::text
    order by s.id limit 1))
$$;

-- The signed-in user's role, when they are in the halaqa and it is still there.
create function private.khatma_role(p_halaqa text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_role text := private.halaqa_role(p_halaqa);
begin
  if v_role is null then raise exception 'not_in_halaqa' using errcode = 'P0001'; end if;
  if exists (select 1 from public.halaqat h where h.id = p_halaqa and h.deleted) then raise exception 'halaqa_deleted' using errcode = 'P0001'; end if;
  return v_role;
end $$;

-- The khatma under way, held for a change; another one than the phone shows is refused.
create function private.open_khatma(p_halaqa text, p_khatma uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  select k.id into v_id from public.halaqa_khatmas k
  where k.id = p_khatma and k.halaqa = p_halaqa and k.completed_at is null and k.stopped_at is null for update;
  if v_id is null then raise exception 'khatma_closed' using errcode = 'P0001'; end if;
  return v_id;
end $$;

-- The halaqa's khatma as everyone in it sees it: the latest one, unless it was stopped, with who
-- took each juz' and whether it is read; and how many the halaqa has finished.
create function public.halaqa_khatma(p_halaqa text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_role text := private.khatma_role(p_halaqa);
  v_user uuid := (select auth.uid());
  v_student text := private.my_student(p_halaqa);
begin
  return jsonb_build_object(
    'role', v_role,
    'finished', (select count(*) from public.halaqa_khatmas k where k.halaqa = p_halaqa and k.completed_at is not null),
    'khatma', (select jsonb_build_object(
        'id', k.id, 'number', k.number, 'started_at', k.started_at, 'completed_at', k.completed_at,
        'parts', coalesce((select jsonb_agg(jsonb_build_object(
            'juz', p.juz, 'student', p.student,
            'name', coalesce(s.data ->> 'name', f.full_name, ''),
            'avatar', f.avatar,
            'mine', coalesce(p.user_id = v_user, false) or coalesce(p.student = v_student, false),
            'done', p.done_at is not null) order by p.juz)
          from public.halaqa_khatma_parts p
          left join public.halaqa_students s on s.halaqa = k.halaqa and s.id = p.student
          left join public.profiles f on f.user_id = p.user_id
          where p.khatma = k.id), '[]'::jsonb))
      from public.halaqa_khatmas k
      where k.halaqa = p_halaqa and k.stopped_at is null
      order by k.number desc limit 1));
end $$;

-- A supervisor starts one, when none is under way.
create function public.start_halaqa_khatma(p_halaqa text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if private.khatma_role(p_halaqa) <> 'teacher' then raise exception 'not_teacher' using errcode = 'P0001'; end if;
  -- One at a time, in turn: two supervisors starting together get the same one.
  perform 1 from public.halaqat h where h.id = p_halaqa for update;
  if not exists (select 1 from public.halaqa_khatmas k where k.halaqa = p_halaqa and k.completed_at is null and k.stopped_at is null) then
    -- (Those stopped were numbered below zero, out of the way: the next one takes their number.)
    insert into public.halaqa_khatmas (halaqa, number)
    values (p_halaqa, (select count(*) + 1 from public.halaqa_khatmas k where k.halaqa = p_halaqa and k.stopped_at is null));
  end if;
  return public.halaqa_khatma(p_halaqa);
end $$;

-- A supervisor stops the one under way; what was read in it isn't counted.
create function public.stop_halaqa_khatma(p_halaqa text, p_khatma uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if private.khatma_role(p_halaqa) <> 'teacher' then raise exception 'not_teacher' using errcode = 'P0001'; end if;
  v_id := private.open_khatma(p_halaqa, p_khatma);
  update public.halaqa_khatmas k set stopped_at = now(),
    number = least(0, (select min(x.number) from public.halaqa_khatmas x where x.halaqa = p_halaqa)) - 1
  where k.id = v_id;
  return public.halaqa_khatma(p_halaqa);
end $$;

-- Takes a juz' no one has: for oneself, or, a supervisor, for a participant (`p_student`), with or
-- without a phone of their own.
create function public.take_khatma_juz(p_halaqa text, p_khatma uuid, p_juz integer, p_student text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_role text := private.khatma_role(p_halaqa);
  v_khatma uuid;
  v_student text;
  v_user uuid;
begin
  if p_juz is null or p_juz not between 1 and 30 then raise exception 'invalid_juz' using errcode = 'P0001'; end if;
  if p_student is null then
    v_student := private.my_student(p_halaqa);
    v_user := (select auth.uid());
  else
    if v_role <> 'teacher' then raise exception 'not_teacher' using errcode = 'P0001'; end if;
    select s.id into v_student from public.halaqa_students s
    where s.halaqa = p_halaqa and s.id = p_student and not s.deleted and not s.data ? 'leftOn';
    if v_student is null then raise exception 'not_participant' using errcode = 'P0001'; end if;
    select m.user_id into v_user from public.halaqa_members m where m.halaqa = p_halaqa and m.student = v_student;
  end if;
  v_khatma := private.open_khatma(p_halaqa, p_khatma);
  insert into public.halaqa_khatma_parts (khatma, juz, student, user_id) values (v_khatma, p_juz, v_student, v_user)
  on conflict (khatma, juz) do nothing;
  if not found then raise exception 'juz_taken' using errcode = 'P0001'; end if;
  return public.halaqa_khatma(p_halaqa);
end $$;

-- Whether a juz' is the signed-in user's to change: their own, or any for a supervisor.
create function private.own_part(p_halaqa text, p_khatma uuid, p_juz integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_part public.halaqa_khatma_parts;
begin
  select * into v_part from public.halaqa_khatma_parts p where p.khatma = p_khatma and p.juz = p_juz;
  if v_part.khatma is null then raise exception 'juz_free' using errcode = 'P0001'; end if;
  if private.halaqa_role(p_halaqa) is distinct from 'teacher' and v_part.user_id is distinct from (select auth.uid())
    and v_part.student is distinct from private.my_student(p_halaqa) then
    raise exception 'not_yours' using errcode = 'P0001';
  end if;
end $$;

-- Gives a juz' back, for someone else to take.
create function public.leave_khatma_juz(p_halaqa text, p_khatma uuid, p_juz integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_khatma uuid;
begin
  perform private.khatma_role(p_halaqa);
  v_khatma := private.open_khatma(p_halaqa, p_khatma);
  perform private.own_part(p_halaqa, v_khatma, p_juz);
  delete from public.halaqa_khatma_parts p where p.khatma = v_khatma and p.juz = p_juz;
  return public.halaqa_khatma(p_halaqa);
end $$;

-- Marks a juz' read (or not, after all). The thirtieth finishes the khatma, for good.
create function public.finish_khatma_juz(p_halaqa text, p_khatma uuid, p_juz integer, p_done boolean default true) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_khatma uuid;
begin
  perform private.khatma_role(p_halaqa);
  v_khatma := private.open_khatma(p_halaqa, p_khatma);
  perform private.own_part(p_halaqa, v_khatma, p_juz);
  update public.halaqa_khatma_parts p set done_at = case when p_done then coalesce(p.done_at, now()) end
  where p.khatma = v_khatma and p.juz = p_juz;
  if (select count(*) from public.halaqa_khatma_parts p where p.khatma = v_khatma and p.done_at is not null) = 30 then
    update public.halaqa_khatmas k set completed_at = now() where k.id = v_khatma;
  end if;
  return public.halaqa_khatma(p_halaqa);
end $$;

-- Someone who leaves the halaqa (or is taken out) gives back what they hadn't read yet.
create function private.free_khatma_parts() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'halaqa_members' then
    delete from public.halaqa_khatma_parts p using public.halaqa_khatmas k
    where k.id = p.khatma and k.halaqa = old.halaqa and k.completed_at is null and k.stopped_at is null and p.done_at is null
      and (p.user_id = old.user_id or p.student = old.student);
  elsif (new.deleted and not old.deleted) or (new.data ? 'leftOn' and not old.data ? 'leftOn') then
    delete from public.halaqa_khatma_parts p using public.halaqa_khatmas k
    where k.id = p.khatma and k.halaqa = new.halaqa and k.completed_at is null and k.stopped_at is null and p.done_at is null
      and p.student = new.id;
  end if;
  return null;
end $$;
create trigger halaqa_members_khatma after delete on public.halaqa_members
  for each row execute function private.free_khatma_parts();
create trigger halaqa_students_khatma after update on public.halaqa_students
  for each row execute function private.free_khatma_parts();

-- Grants -------------------------------------------------------------------------------------------

revoke all on function private.keep_closed_entry(), private.my_student(text), private.khatma_role(text), private.open_khatma(text, uuid),
  private.own_part(text, uuid, integer), private.free_khatma_parts() from public, anon, authenticated;

revoke all on function public.report_crash(jsonb), public.halaqa_khatma(text), public.start_halaqa_khatma(text), public.stop_halaqa_khatma(text, uuid),
  public.take_khatma_juz(text, uuid, integer, text), public.leave_khatma_juz(text, uuid, integer), public.finish_khatma_juz(text, uuid, integer, boolean)
  from public, anon, authenticated;
-- A crash can come before anyone signs in.
grant execute on function public.report_crash(jsonb) to anon, authenticated;
grant execute on function public.halaqa_khatma(text), public.start_halaqa_khatma(text), public.stop_halaqa_khatma(text, uuid),
  public.take_khatma_juz(text, uuid, integer, text), public.leave_khatma_juz(text, uuid, integer), public.finish_khatma_juz(text, uuid, integer, boolean)
  to authenticated;

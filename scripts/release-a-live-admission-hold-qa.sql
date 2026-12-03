\set ON_ERROR_STOP on
-- Run only against an isolated Supabase-compatible ALS restore. The fixture
-- and migration installation both roll back.
begin;

insert into public.live_sessions (id, faculty_id, title, provider, status)
select 'c0000000-0000-4000-8000-000000000001', faculty_id, 'Release A synthetic drain', 'cloudflare', 'live'
from public.live_sessions limit 1;

insert into public.live_media_connections (id, session_id, user_id, provider_session_id)
select 'c0000000-0000-4000-8000-000000000002', id, faculty_id, 'synthetic-provider-session'
from public.live_sessions where id = 'c0000000-0000-4000-8000-000000000001';

insert into public.live_attendance_intervals (session_id, user_id, connection_id)
select session_id, user_id, id from public.live_media_connections
where id = 'c0000000-0000-4000-8000-000000000002';

insert into public.live_published_tracks
  (id, session_id, connection_id, owner_id, kind, provider_track_name, provider_mid)
select 'c0000000-0000-4000-8000-000000000003', session_id, id, user_id, 'camera', 'synthetic-track', '0'
from public.live_media_connections where id = 'c0000000-0000-4000-8000-000000000002';

\ir ../supabase/migrations/20261203030440_release_a_live_admission_hold.sql

do $$
declare
  operation text;
  affected integer;
begin
  foreach operation in array array[
    'insert into public.live_sessions default values',
    'insert into public.live_media_connections default values',
    'insert into public.live_published_tracks default values',
    'insert into public.live_track_subscriptions default values',
    'insert into public.live_attendance_intervals default values',
    'insert into public.class_recordings default values',
    'insert into public.live_recording_segments default values',
    'update public.live_media_connections set status = ''reconnecting'' where provider_session_id = ''synthetic-provider-session''',
    'update public.live_media_connections set provider_session_id = ''replacement'' where provider_session_id = ''synthetic-provider-session'''
  ] loop
    begin
      execute operation;
      raise exception 'Expected admission hold to deny operation: %', operation;
    exception when insufficient_privilege then
      if sqlerrm <> 'New live class activity is paused for Release A' then raise; end if;
    end;
  end loop;

  update public.live_sessions set status = 'completed', ended_at = now()
  where id = 'c0000000-0000-4000-8000-000000000001';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Class end did not persist'; end if;

  update public.live_attendance_intervals set ended_at = now(), ended_reason = 'ended'
  where connection_id = 'c0000000-0000-4000-8000-000000000002';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Attendance completion did not persist'; end if;

  update public.live_published_tracks set status = 'closed', closed_at = now()
  where id = 'c0000000-0000-4000-8000-000000000003';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Track closure did not persist'; end if;

  update public.live_media_connections set status = 'closed', closed_at = now()
  where id = 'c0000000-0000-4000-8000-000000000002'
    and provider_session_id = 'synthetic-provider-session';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Closure did not preserve the provider identifier'; end if;

  begin
    update public.live_sessions set status = 'live'
    where id = 'c0000000-0000-4000-8000-000000000001';
    raise exception 'Expected the hold to reject a class restart';
  exception when insufficient_privilege then
    if sqlerrm <> 'New live class activity is paused for Release A' then raise; end if;
  end;
end $$;

set local role authenticated;
do $$
begin
  begin
    insert into public.live_sessions default values;
    raise exception 'A direct authenticated scheduling request was not blocked';
  exception when insufficient_privilege then
    if sqlerrm <> 'New live class activity is paused for Release A' then raise; end if;
  end;
end $$;
reset role;

rollback;
select 'release-a live admission and drain database regression passed';

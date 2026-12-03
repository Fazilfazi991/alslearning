-- Release A stops admission at the database boundary as well as at the web
-- routes. Apply after draining old media writers. Keep existing evidence and
-- end/cleanup updates available, and lift the hold only in a reviewed migration.
create function private.reject_release_a_live_admission()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'New live class activity is paused for Release A'
    using errcode = '42501';
end;
$$;

revoke all on function private.reject_release_a_live_admission()
  from public, anon, authenticated, service_role;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'live_sessions', 'live_media_connections', 'live_published_tracks',
    'live_track_subscriptions', 'live_attendance_intervals', 'class_recordings',
    'live_recording_segments'
  ] loop
    execute format(
      'create trigger release_a_hold_insert before insert on public.%I
       for each statement execute function private.reject_release_a_live_admission()',
      table_name
    );
  end loop;
end;
$$;

create trigger release_a_hold_class_start
before update on public.live_sessions for each row
when (new.status is distinct from old.status and new.status in ('draft', 'scheduled', 'live'))
execute function private.reject_release_a_live_admission();

create trigger release_a_hold_connection_binding
before update on public.live_media_connections for each row
when (
  new.provider_session_id is distinct from old.provider_session_id
  or new.publisher_provider_session_id is distinct from old.publisher_provider_session_id
  or new.session_id is distinct from old.session_id
  or new.user_id is distinct from old.user_id
  or (new.status = 'reconnecting' and old.status <> 'reconnecting')
  or (new.status = 'active' and old.status not in ('active', 'reconnecting'))
)
execute function private.reject_release_a_live_admission();

create trigger release_a_hold_publication_binding
before update on public.live_published_tracks for each row
when (
  new.connection_id is distinct from old.connection_id
  or new.provider_track_name is distinct from old.provider_track_name
  or new.provider_mid is distinct from old.provider_mid
  or (new.status = 'active' and old.status <> 'active')
  or (new.discovery_ready and not old.discovery_ready)
)
execute function private.reject_release_a_live_admission();

create trigger release_a_hold_subscription_binding
before update on public.live_track_subscriptions for each row
when (
  new.connection_id is distinct from old.connection_id
  or new.track_id is distinct from old.track_id
  or new.provider_mid is distinct from old.provider_mid
  or (new.status = 'active' and old.status <> 'active')
)
execute function private.reject_release_a_live_admission();

create trigger release_a_hold_recording_restart
before update on public.class_recordings for each row
when (new.status = 'recording' and old.status <> 'recording')
execute function private.reject_release_a_live_admission();

create trigger release_a_hold_segment_restart
before update on public.live_recording_segments for each row
when (
  new.upload_id is distinct from old.upload_id
  or new.object_key is distinct from old.object_key
  or (new.status = 'recording' and old.status <> 'recording')
)
execute function private.reject_release_a_live_admission();

-- DRAFT ONLY: reviewed production definitions must match exactly; staging drift
-- is not understood. Requires inactive_session_rls_guard first. The Auth hook
-- is not enabled here and other SECURITY DEFINER functions remain unaudited.
do $$ begin
 if pg_catalog.md5(pg_catalog.replace(pg_catalog.pg_get_functiondef(pg_catalog.to_regprocedure('public.close_stale_live_attendance(uuid)')), pg_catalog.chr(13)||pg_catalog.chr(10), pg_catalog.chr(10))) is distinct from '763a4756debf050a04a75a9326807aa7'
   or pg_catalog.md5(pg_catalog.replace(pg_catalog.pg_get_functiondef(pg_catalog.to_regprocedure('public.live_participant_roster(uuid)')), pg_catalog.chr(13)||pg_catalog.chr(10), pg_catalog.chr(10))) is distinct from '6b68c368a7d53618538392b932887c5c'
   or exists (select 1 from pg_catalog.pg_proc p where p.oid in (pg_catalog.to_regprocedure('public.close_stale_live_attendance(uuid)'),pg_catalog.to_regprocedure('public.live_participant_roster(uuid)')) and (
     not p.prosecdef or pg_catalog.pg_get_userbyid(p.proowner) <> 'postgres'
     or not pg_catalog.has_function_privilege('authenticated',p.oid,'EXECUTE')
     or pg_catalog.has_function_privilege('anon',p.oid,'EXECUTE')
     or exists (select 1 from pg_catalog.aclexplode(coalesce(p.proacl,pg_catalog.acldefault('f',p.proowner))) a
       where a.privilege_type <> 'EXECUTE' or a.grantee not in (p.proowner,(select oid from pg_catalog.pg_roles where rolname='authenticated')))
   )) then
   raise exception 'Live class function definitions differ from reviewed production';
 end if;
end $$;
-- DRAFT RESEARCH: not a migration and not safe to apply without verifying the
-- current deployed function definitions, owners, ACLs and all call sites.
-- Depends on the separately reviewed account/session guard and its locking.
-- Addresses only these two entry points, not the complete definer surface.
create or replace function public.close_stale_live_attendance(target_session uuid)
returns integer language plpgsql volatile security definer set search_path='' as $$
declare changed integer;
begin
  if private.account_session_allowed() is distinct from true then
    raise exception 'Active authenticated session required' using errcode='42501';
  end if;
  if not exists(select 1 from public.live_sessions s where s.id=target_session and (public.is_admin() or s.faculty_id=(select auth.uid()))) then
    raise exception 'Classroom management required' using errcode='42501';
  end if;
  update public.live_attendance_intervals a set ended_at=a.heartbeat_at+interval '45 seconds',ended_reason='stale'
    where a.session_id=target_session and a.ended_at is null and a.heartbeat_at < now()-interval '45 seconds';
  get diagnostics changed=row_count;
  update public.live_media_connections c set status='stale',closed_at=now()
    where c.session_id=target_session and c.status in ('active','reconnecting') and c.last_seen_at < now()-interval '45 seconds';
  return changed;
end $$;

create or replace function public.live_participant_roster(target_session uuid)
returns table(
  user_id uuid, full_name text, presenter boolean, audio_publish_allowed boolean,
  screen_publish_allowed boolean, raised_hand boolean, joined_at timestamptz,
  left_at timestamptz, heartbeat_at timestamptz, attendance_seconds bigint
) language plpgsql volatile security definer set search_path='' as $$
begin
  if private.account_session_allowed() is distinct from true then
    raise exception 'Active authenticated session required' using errcode='42501';
  end if;
  return query
    select lp.user_id,p.full_name,lp.presenter,lp.audio_publish_allowed,lp.screen_publish_allowed,
      lp.raised_hand,lp.joined_at,lp.left_at,lp.heartbeat_at,lp.attendance_seconds
    from public.live_participants lp
    join public.profiles p on p.id=lp.user_id
    where lp.session_id=target_session and lp.removed_at is null and p.role='student' and p.is_active
      and (public.is_admin() or exists(select 1 from public.live_sessions s
        where s.id=target_session and s.faculty_id=(select auth.uid())))
    order by lp.joined_at;
end $$;

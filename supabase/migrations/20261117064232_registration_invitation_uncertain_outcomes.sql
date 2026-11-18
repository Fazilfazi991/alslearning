-- A failed response is not evidence that a dispatched email was not sent.
alter table public.student_registrations drop constraint student_registrations_invitation_status_check;
alter table public.student_registrations add constraint student_registrations_invitation_status_check
  check(invitation_status in ('not_sent','sending','sent','failed','unknown','not_required'));
-- Earlier versions did not distinguish pre-dispatch failures from lost
-- responses, so historical failures cannot be assumed safe to retry.
update public.student_registrations set invitation_status='unknown' where invitation_status='failed';

create or replace function private.claim_registration_invitation(p_registration_id uuid,p_attempt_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if p_attempt_id is null then return false; end if;
 update public.student_registrations set invitation_status='sending',invitation_attempted_at=now(),invitation_attempt_id=p_attempt_id,updated_at=now()
 where id=p_registration_id and status='approved' and student_id is not null
   and (invitation_status in ('not_sent','failed') or (invitation_status='sent' and invitation_attempted_at<now()-interval '1 hour'));
 return found;
end $$;

create or replace function private.complete_registration_invitation(p_registration_id uuid,p_attempt_id uuid,p_succeeded boolean)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 -- Old application versions reported all provider errors as false, so their
 -- false value is not proof of non-dispatch. Quarantine it conservatively.
 update public.student_registrations set invitation_status=case when p_succeeded is true then 'sent' else 'unknown' end,updated_at=now()
 where id=p_registration_id and status='approved' and invitation_status='sending' and invitation_attempt_id=p_attempt_id;
 return found;
end $$;

-- The v2 interface is required by the new application. It cannot dispatch
-- against an old database, where these signatures are absent. Only v2
-- callers may record false after establishing that dispatch never began.
create function public.registration_invitation_safety_ready() returns boolean
language sql stable security invoker set search_path='' as $$
 select public.registration_invitation_ready()
   and to_regprocedure('public.claim_registration_invitation_v2(uuid,uuid)') is not null
   and to_regprocedure('public.complete_registration_invitation_v2(uuid,uuid,boolean)') is not null
$$;
create function public.claim_registration_invitation_v2(p_registration_id uuid,p_attempt_id uuid)
returns boolean language sql security invoker set search_path='' as $$
 select private.claim_registration_invitation(p_registration_id,p_attempt_id)
$$;
create function private.complete_registration_invitation_v2(p_registration_id uuid,p_attempt_id uuid,p_succeeded boolean)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 update public.student_registrations set invitation_status=case when p_succeeded is null then 'unknown' when p_succeeded then 'sent' else 'failed' end,updated_at=now()
 where id=p_registration_id and status='approved' and invitation_status='sending' and invitation_attempt_id=p_attempt_id;
 return found;
end $$;
create function public.complete_registration_invitation_v2(p_registration_id uuid,p_attempt_id uuid,p_succeeded boolean)
returns boolean language sql security invoker set search_path='' as $$
 select private.complete_registration_invitation_v2(p_registration_id,p_attempt_id,p_succeeded)
$$;
revoke all on function private.complete_registration_invitation_v2(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function private.complete_registration_invitation_v2(uuid,uuid,boolean) to service_role;
revoke all on function public.registration_invitation_safety_ready(),public.claim_registration_invitation_v2(uuid,uuid),public.complete_registration_invitation_v2(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.registration_invitation_safety_ready(),public.claim_registration_invitation_v2(uuid,uuid),public.complete_registration_invitation_v2(uuid,uuid,boolean) to service_role;

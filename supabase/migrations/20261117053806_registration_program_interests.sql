-- Applicant interests are distinct from the one program an administrator
-- chooses for enrollment. Keep the legacy program_id for existing approval.
create table public.student_registration_program_interests (
  registration_id uuid not null references public.student_registrations(id) on delete cascade,
  program_id uuid not null references public.programs(id),
  primary key (registration_id, program_id)
);
alter table public.student_registration_program_interests enable row level security;
create policy account_session_guard on public.student_registration_program_interests
  as restrictive for all to authenticated
  using ((select private.account_session_allowed()))
  with check ((select private.account_session_allowed()));
revoke all on public.student_registration_program_interests from public, anon, authenticated;
grant select on public.student_registration_program_interests to authenticated;
create policy registration_program_interests_admin_read on public.student_registration_program_interests
  for select to authenticated using (private.registration_admin());

insert into public.student_registration_program_interests(registration_id, program_id)
select id, program_id from public.student_registrations where program_id is not null;

-- Preserve the interest for old single-program clients as well.
create function private.record_registration_primary_interest() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into public.student_registration_program_interests(registration_id, program_id)
  values (new.id, new.program_id) on conflict do nothing;
  return new;
end $$;
revoke all on function private.record_registration_primary_interest() from public, anon, authenticated;
create trigger registration_primary_interest after insert on public.student_registrations
for each row execute function private.record_registration_primary_interest();

-- An approval can only use one of the applicant's recorded interests. This
-- guards the existing review RPC and direct writes independently of the UI.
create function private.guard_registration_enrollment_interest() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.program_id is distinct from old.program_id or (new.status='approved' and old.status is distinct from 'approved') then
    if not exists (select 1 from public.student_registration_program_interests
      where registration_id=new.id and program_id=new.program_id) then
      raise exception 'Enrollment program must be an applicant interest';
    end if;
  end if;
  return new;
end $$;
revoke all on function private.guard_registration_enrollment_interest() from public,anon,authenticated;
create trigger registration_enrollment_interest_guard before update of program_id,status on public.student_registrations
for each row execute function private.guard_registration_enrollment_interest();

create function private.submit_student_registration_interests(
  p_full_name text,p_email text,p_phone text,p_qualification text,p_institution text,
  p_program_ids uuid[],p_preferred_batch_id uuid,p_notes text,p_consent boolean,
  p_request_id uuid,p_ip_hash text,p_phone_hash text,p_email_hash text,p_link_hash text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare ids uuid[]; existing_id uuid; result jsonb; actual uuid[]; active_count integer;
begin
  if p_program_ids is null or cardinality(p_program_ids) < 1 or cardinality(p_program_ids) > 100
     or array_position(p_program_ids, null) is not null then
    raise exception 'invalid_program';
  end if;
  select array_agg(id order by id) into ids from (select distinct unnest(p_program_ids) id) s;
  if cardinality(ids) <> cardinality(p_program_ids) then raise exception 'invalid_program'; end if;
  -- Match the existing function's lock order, so retries and duplicate
  -- applications cannot attach a different set of interests to an identity.
  perform pg_advisory_xact_lock(hashtextextended('registration-request:'||p_request_id::text,0));
  perform pg_advisory_xact_lock(hashtextextended('registration-email:'||lower(btrim(p_email)),0));
  perform pg_advisory_xact_lock(hashtextextended('registration-phone:'||p_phone,0));
  perform 1 from public.programs where id=any(ids) and status='active' for share;
  select count(*) into active_count from public.programs where id=any(ids) and status='active';
  if active_count <> cardinality(ids) then raise exception 'invalid_program'; end if;
  select registration_id into existing_id from private.registration_requests where request_id=p_request_id;
  if existing_id is null then
    select id into existing_id from public.student_registrations
      where status in ('pending','needs_information') and lower(email)=lower(btrim(p_email)) for update;
  end if;
  if existing_id is not null then
    select array_agg(program_id order by program_id) into actual
      from public.student_registration_program_interests where registration_id=existing_id;
    if actual is distinct from ids then return jsonb_build_object('accepted',false,'error','application_conflict'); end if;
  end if;
  result := private.submit_student_registration(p_full_name,p_email,p_phone,p_qualification,p_institution,
    ids[1],p_preferred_batch_id,p_notes,p_consent,p_request_id,p_ip_hash,p_phone_hash,p_email_hash,p_link_hash);
  if result->>'accepted'='true' and existing_id is null then
    select registration_id into strict existing_id from private.registration_requests where request_id=p_request_id;
    insert into public.student_registration_program_interests(registration_id,program_id)
      select existing_id, unnest(ids) on conflict do nothing;
  end if;
  return result;
end $$;
revoke all on function private.submit_student_registration_interests(text,text,text,text,text,uuid[],uuid,text,boolean,uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function private.submit_student_registration_interests(text,text,text,text,text,uuid[],uuid,text,boolean,uuid,text,text,text,text) to service_role;
create function public.submit_student_registration_interests(
  p_full_name text,p_email text,p_phone text,p_qualification text,p_institution text,
  p_program_ids uuid[],p_preferred_batch_id uuid,p_notes text,p_consent boolean,
  p_request_id uuid,p_ip_hash text,p_phone_hash text,p_email_hash text,p_link_hash text
) returns jsonb language sql security invoker set search_path='' as $$
 select private.submit_student_registration_interests(p_full_name,p_email,p_phone,p_qualification,p_institution,
 p_program_ids,p_preferred_batch_id,p_notes,p_consent,p_request_id,p_ip_hash,p_phone_hash,p_email_hash,p_link_hash)
$$;
revoke all on function public.submit_student_registration_interests(text,text,text,text,text,uuid[],uuid,text,boolean,uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.submit_student_registration_interests(text,text,text,text,text,uuid[],uuid,text,boolean,uuid,text,text,text,text) to service_role;

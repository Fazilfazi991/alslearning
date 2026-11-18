-- DRAFT ONLY. Run only in rollback tests until independently reviewed.
-- This migration requires a runner that executes the entire file and migration
-- history insert atomically. Do not apply with statement-by-statement autocommit.
-- Do not embed BEGIN/COMMIT: Supabase CLI owns the transaction boundary.
do $$ begin
 if md5(replace(pg_get_functiondef(to_regprocedure('private.handle_new_user()')), chr(13)||chr(10), chr(10))) is distinct from 'ac312060c8fac24f3df9e9887a1e1cd4'
    or md5(replace(pg_get_functiondef(to_regprocedure('public.core_remove_faculty(uuid)')), chr(13)||chr(10), chr(10))) is distinct from '71a37598168c3e7f907a1f858d749547' then
   raise exception 'unsupported admission or faculty function; review before applying';
 end if;
end $$;
create role als_account_status_writer nologin;
grant als_account_status_writer to postgres;
grant usage on schema public, private to als_account_status_writer;
grant execute on function public.is_admin(), private.active_role() to als_account_status_writer;
-- The hosted postgres role cannot grant USAGE on the provider-owned auth
-- schema. Resolve only the caller identity through an owner-controlled helper;
-- authorization is still rechecked by public.is_admin() after account locks.
create function private.account_status_actor() returns uuid language sql stable security definer set search_path='' as $$
 select auth.uid()
$$;
revoke all on function private.account_status_actor() from public,anon,authenticated;
grant execute on function private.account_status_actor() to als_account_status_writer;
grant select (id, role, is_active, full_name, phone, guardian_name, guardian_phone,
              guardian_relationship, address, internal_notes),
      update (is_active, full_name, phone, guardian_name, guardian_phone,
              guardian_relationship, address, internal_notes, updated_at)
on public.profiles to als_account_status_writer;
create policy account_status_select on public.profiles for select to als_account_status_writer using (true);
create policy account_status_update on public.profiles for update to als_account_status_writer using (true) with check (true);

-- Capture and change grants in a single statement, without a temporary table
-- whose lifetime depends on the caller's transaction behavior.
do $$ declare cols text; begin
 select string_agg(format('%I',a.attname),', ' order by a.attname) into cols
 from pg_attribute a where a.attrelid='public.profiles'::regclass
 and a.attnum>0 and not a.attisdropped and a.attname <> 'is_active'
 and has_column_privilege('authenticated','public.profiles',a.attname,'UPDATE');
 revoke update on public.profiles from authenticated;
 revoke update (is_active) on public.profiles from authenticated;
 if cols is not null then execute format('grant update (%s) on public.profiles to authenticated',cols); end if;
 if has_column_privilege('authenticated','public.profiles','is_active','UPDATE') then
   raise exception 'inherited status update grant remains';
 end if;
end $$;

-- An origin marker only proves a profile was inserted by the Auth database
-- principal in this transaction. It cannot authorize updates of older users.
create table private.account_status_admission_origin(profile_id uuid not null, transaction_id bigint not null,
 primary key(profile_id,transaction_id));
revoke all on private.account_status_admission_origin from public,anon,authenticated;
create function private.account_status_mark_origin() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if session_user='supabase_auth_admin' then
  insert into private.account_status_admission_origin values(new.id,pg_catalog.txid_current());
 end if;
 return new;
end $$;
revoke all on function private.account_status_mark_origin() from public,anon,authenticated;
create trigger account_status_mark_origin after insert on public.profiles for each row execute function private.account_status_mark_origin();
create function private.account_status_purge_origin() returns trigger language plpgsql security definer set search_path='' as $$
begin
 delete from private.account_status_admission_origin where profile_id=new.id and transaction_id=pg_catalog.txid_current();
 return null;
end $$;
revoke all on function private.account_status_purge_origin() from public,anon,authenticated;
create constraint trigger account_status_purge_origin after insert on public.profiles deferrable initially deferred
for each row execute function private.account_status_purge_origin();
create function private.account_status_consume_origin(target uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if session_user <> 'supabase_auth_admin' then return false; end if;
 delete from private.account_status_admission_origin where profile_id=target and transaction_id=pg_catalog.txid_current()
 returning profile_id into result;
 return result is not null;
end $$;
revoke all on function private.account_status_consume_origin(uuid) from public,anon,authenticated;

create function private.account_status_guard() returns trigger language plpgsql
security invoker set search_path='' as $$
begin
 if old.is_active is distinct from new.is_active and current_user <> 'als_account_status_writer' then
   if session_user <> 'supabase_auth_admin' or not private.account_status_consume_origin(new.id) then
     raise exception 'uncoordinated status update denied' using errcode='42501';
   end if;
 end if;
 return new;
end $$;
create trigger account_status_guard before update of is_active on public.profiles
for each row execute function private.account_status_guard();

grant create on schema private to als_account_status_writer;
create function private.admin_update_managed_profile_impl(target uuid, desired boolean, expected_role text, changes jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid := private.account_status_actor(); target_role text; result jsonb; item record;
begin
 if actor is null or target is null or desired is null or actor=target or expected_role is null or expected_role not in ('teacher','student') then
   raise exception 'invalid actor or target' using errcode='42501';
 end if;
 if jsonb_typeof(changes) is distinct from 'object' then raise exception 'changes must be an object' using errcode='22023'; end if;
 for item in select key, value from jsonb_each(changes) loop
   if item.key not in ('full_name','phone','guardian_name','guardian_phone','guardian_relationship','address','internal_notes')
      or jsonb_typeof(item.value) <> 'string' then
     raise exception 'invalid profile field' using errcode='22023';
   end if;
   if (item.key='full_name' and (length(btrim(item.value #>> '{}'))=0 or length(btrim(item.value #>> '{}'))>120))
      or (item.key in ('phone','guardian_phone') and (length(item.value #>> '{}')>32 or (item.value #>> '{}') !~ '^[0-9+(). -]*$'))
      or (item.key='guardian_name' and length(item.value #>> '{}')>120)
      or (item.key='guardian_relationship' and length(item.value #>> '{}')>80)
      or (item.key='address' and length(item.value #>> '{}')>1000)
      or (item.key='internal_notes' and length(item.value #>> '{}')>4000) then
     raise exception 'invalid profile field value' using errcode='22023';
   end if;
 end loop;
 -- Nonblocking locks are acquired in one stable order. A failure aborts the
 -- transaction and releases any lock already acquired. Guard authorization is
 -- evaluated only after both locks have been acquired.
 if actor::text < target::text then
   if not pg_try_advisory_xact_lock_shared(hashtextextended('als.account:'||actor::text,0)) then raise exception 'account busy' using errcode='55P03'; end if;
   if not pg_try_advisory_xact_lock(hashtextextended('als.account:'||target::text,0)) then raise exception 'account busy' using errcode='55P03'; end if;
 else
   if not pg_try_advisory_xact_lock(hashtextextended('als.account:'||target::text,0)) then raise exception 'account busy' using errcode='55P03'; end if;
   if not pg_try_advisory_xact_lock_shared(hashtextextended('als.account:'||actor::text,0)) then raise exception 'account busy' using errcode='55P03'; end if;
 end if;
 if not public.is_admin() then raise exception 'active admin required' using errcode='42501'; end if;
 select role::text into target_role from public.profiles where id=target for update nowait;
 if target_role is distinct from expected_role then
   raise exception 'managed account required' using errcode='42501';
 end if;
 update public.profiles set is_active=desired,
   full_name=case when changes ? 'full_name' then changes->>'full_name' else full_name end,
   phone=case when changes ? 'phone' then changes->>'phone' else phone end,
   guardian_name=case when changes ? 'guardian_name' then changes->>'guardian_name' else guardian_name end,
   guardian_phone=case when changes ? 'guardian_phone' then changes->>'guardian_phone' else guardian_phone end,
   guardian_relationship=case when changes ? 'guardian_relationship' then changes->>'guardian_relationship' else guardian_relationship end,
   address=case when changes ? 'address' then changes->>'address' else address end,
   internal_notes=case when changes ? 'internal_notes' then changes->>'internal_notes' else internal_notes end,
   updated_at=now()
 where id=target returning jsonb_build_object('id',id,'role',role,'is_active',is_active,'full_name',full_name) into result;
 return result;
end $$;
alter function private.admin_update_managed_profile_impl(uuid,boolean,text,jsonb) owner to als_account_status_writer;
revoke create on schema private from als_account_status_writer;
revoke all on function private.admin_update_managed_profile_impl(uuid,boolean,text,jsonb) from public,anon;
do $$ begin
 if not has_schema_privilege('authenticated','private','USAGE') then
   raise exception 'authenticated private schema usage is required';
 end if;
end $$;
grant execute on function private.admin_update_managed_profile_impl(uuid,boolean,text,jsonb) to authenticated;
create function public.admin_update_managed_profile(target uuid, desired boolean, expected_role text, changes jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select private.admin_update_managed_profile_impl(target, desired, expected_role, changes)
$$;
revoke all on function public.admin_update_managed_profile(uuid,boolean,text,jsonb) from public,anon;
grant execute on function public.admin_update_managed_profile(uuid,boolean,text,jsonb) to authenticated;

-- Route linked Teacher archiving through the coordinated no-wait writer.
create or replace function public.core_remove_faculty(target_id uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare member public.faculty_members; removed_id uuid;
begin
 if not public.is_admin() then raise exception 'Admin required' using errcode='42501'; end if;
 select * into member from public.faculty_members where id=target_id for update;
 if not found then raise exception 'Faculty not found' using errcode='P0002'; end if;
 if member.auth_profile_id is not null then
   perform public.admin_update_managed_profile(member.auth_profile_id,false,'teacher','{}'::jsonb);
   update public.faculty_members set is_active=false where id=target_id;
   return jsonb_build_object('id',target_id,'action','archived');
 end if;
 begin
   delete from public.faculty_subject_assignments where faculty_id=target_id;
   delete from public.faculty_members where id=target_id returning id into removed_id;
   if removed_id is null then raise exception 'Faculty removal was not confirmed'; end if;
   return jsonb_build_object('id',target_id,'action','deleted');
 exception when foreign_key_violation then
   update public.faculty_members set is_active=false where id=target_id;
   return jsonb_build_object('id',target_id,'action','archived');
 end;
end $$;
revoke all on function public.core_remove_faculty(uuid) from public,anon,service_role;
grant execute on function public.core_remove_faculty(uuid) to authenticated;

-- Test data and assertions are appended by a separate rollback-only harness.

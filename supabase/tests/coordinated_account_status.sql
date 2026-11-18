-- Synthetic identities only. Requires the draft session guard and coordinated
-- status migration to be installed in an isolated test database.
begin;
insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data) values
 ('00000000-0000-4000-8000-000000024101','qa-co-admin@example.test','{"role":"admin"}','{"full_name":"QA Admin"}'),
 ('00000000-0000-4000-8000-000000024102','qa-co-teacher@example.test','{"role":"teacher"}','{"full_name":"QA Teacher"}'),
 ('00000000-0000-4000-8000-000000024103','qa-co-student@example.test','{"role":"student"}','{"full_name":"QA Student"}');
insert into public.faculty_members(id,full_name,auth_profile_id) values
 ('00000000-0000-4000-8000-000000024104','QA Faculty','00000000-0000-4000-8000-000000024102');
insert into auth.sessions(id,user_id,created_at) values ('00000000-0000-4000-8000-000000024110','00000000-0000-4000-8000-000000024101',clock_timestamp()), ('00000000-0000-4000-8000-000000024111','00000000-0000-4000-8000-000000024103',clock_timestamp());
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000024101","role":"authenticated","session_id":"00000000-0000-4000-8000-000000024110"}',true);
set local role authenticated;
do $$ begin
 begin update public.profiles set is_active=false where id='00000000-0000-4000-8000-000000024102';
   raise exception 'direct write allowed'; exception when insufficient_privilege then null; end;
 perform public.admin_update_managed_profile('00000000-0000-4000-8000-000000024102',false,'teacher','{"full_name":"QA Updated"}');
 begin perform public.admin_update_managed_profile('00000000-0000-4000-8000-000000024102',true,'student','{}');
   raise exception 'role mismatch allowed'; exception when insufficient_privilege then null; end;
 begin perform public.admin_update_managed_profile('00000000-0000-4000-8000-000000024102',true,'teacher','{"role":"admin"}');
   raise exception 'role change allowed'; exception when invalid_parameter_value then null; end;
 begin perform public.admin_update_managed_profile('00000000-0000-4000-8000-000000024102',true,'teacher','{"phone":"<bad>"}');
   raise exception 'invalid phone allowed'; exception when invalid_parameter_value then null; end;
 begin perform public.admin_update_managed_profile('00000000-0000-4000-8000-000000024102',true,'teacher','{"full_name":"  "}');
   raise exception 'blank name allowed'; exception when invalid_parameter_value then null; end;
 begin perform public.admin_update_managed_profile('00000000-0000-4000-8000-000000024101',false,'teacher','{}');
   raise exception 'self update allowed'; exception when insufficient_privilege then null; end;
 perform public.core_remove_faculty('00000000-0000-4000-8000-000000024104');
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000024103","role":"authenticated","session_id":"00000000-0000-4000-8000-000000024111"}',true);
set local role authenticated;
do $$ begin
 begin perform public.admin_update_managed_profile('00000000-0000-4000-8000-000000024102',true,'teacher','{}');
   raise exception 'student allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000024101","role":"authenticated","session_id":"00000000-0000-4000-8000-000000024110"}',true);
do $$ begin
 if not exists(select 1 from public.profiles where id='00000000-0000-4000-8000-000000024102' and not is_active and full_name='QA Updated') then
  raise exception 'atomic update failed'; end if;
 if not exists(select 1 from public.faculty_members where id='00000000-0000-4000-8000-000000024104' and not is_active) then
  raise exception 'linked faculty archive failed'; end if;
end $$;
set local role als_account_status_writer;
update public.profiles set is_active=false where id='00000000-0000-4000-8000-000000024101';
reset role;
set local role authenticated;
do $$ begin
 begin perform public.admin_update_managed_profile('00000000-0000-4000-8000-000000024102',true,'teacher','{}');
   raise exception 'inactive admin allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;

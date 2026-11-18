-- Isolated clone only. Requires the focused session guard. Synthetic users,
-- sessions and class rows are rolled back; no media tables are involved.
begin;
insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data)
values('00000000-0000-4000-8000-000000019931','qa-role-epoch@example.test',
  '{"role":"teacher"}'::jsonb,'{"full_name":"QA Role Epoch"}'::jsonb);
insert into auth.sessions(id,user_id,created_at)
values('00000000-0000-4000-8000-000000019933','00000000-0000-4000-8000-000000019931',clock_timestamp());
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019931","role":"authenticated","session_id":"00000000-0000-4000-8000-000000019933"}',true);
set local role authenticated;
do $$ begin
 if not private.account_session_allowed() then raise exception 'active teacher session denied'; end if;
end $$;
reset role;
update public.profiles set role='student' where id='00000000-0000-4000-8000-000000019931';
set local role authenticated;
do $$ begin
 if private.account_session_allowed() then raise exception 'old session survived role change'; end if;
end $$;
reset role;
insert into auth.sessions(id,user_id,created_at)
values('00000000-0000-4000-8000-000000019934','00000000-0000-4000-8000-000000019931',clock_timestamp());
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019931","role":"authenticated","session_id":"00000000-0000-4000-8000-000000019934"}',true);
set local role authenticated;
do $$ begin
 if not private.account_session_allowed() then raise exception 'new session denied after role change'; end if;
end $$;
reset role;
rollback;

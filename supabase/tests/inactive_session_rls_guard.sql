-- Run in a rollback-only transaction after the draft guard migration on an
-- isolated clone. Synthetic IDs and rows only; no media or provider sessions.
insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data)
values('00000000-0000-4000-8000-000000019991','qa-clone-auth@example.test',
  '{"role":"teacher"}'::jsonb,'{"full_name":"QA Clone Synthetic"}'::jsonb);
insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data)
values('00000000-0000-4000-8000-000000019996','qa-clone-admin@example.test',
  '{"role":"admin"}'::jsonb,'{"full_name":"QA Clone Synthetic Admin"}'::jsonb),
 ('00000000-0000-4000-8000-000000019997','qa-clone-student@example.test',
  '{"role":"student"}'::jsonb,'{"full_name":"QA Clone Synthetic Student"}'::jsonb);
insert into auth.sessions(id,user_id,created_at) values
 ('00000000-0000-4000-8000-000000019998','00000000-0000-4000-8000-000000019996',clock_timestamp()),
 ('00000000-0000-4000-8000-000000019999','00000000-0000-4000-8000-000000019997',clock_timestamp());
do $$ declare missing integer; begin
 select count(*) into missing from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
 where c.relkind in ('r','p') and c.relrowsecurity and n.nspname='public'
 and not exists(select 1 from pg_catalog.pg_policies p where p.schemaname=n.nspname and p.tablename=c.relname and p.policyname='account_session_guard' and p.permissive='RESTRICTIVE');
 if missing<>0 then raise exception 'Missing public RLS guards: %',missing; end if;
end $$;
insert into auth.sessions(id,user_id,created_at)
values('00000000-0000-4000-8000-000000019993','00000000-0000-4000-8000-000000019991',clock_timestamp());
insert into public.live_sessions(id,faculty_id,title,status)
values('00000000-0000-4000-8000-000000019992','00000000-0000-4000-8000-000000019991','QA Clone Synthetic Draft','draft');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019991","role":"authenticated","session_id":"00000000-0000-4000-8000-000000019993"}',true);
set local role authenticated;
do $$ begin
 if (select count(*) from public.live_sessions where id='00000000-0000-4000-8000-000000019992') <> 1 then raise exception 'Active teacher must see own class'; end if;
end $$;
reset role;
update auth.users set banned_until=clock_timestamp()+interval '2 hours' where id='00000000-0000-4000-8000-000000019991';
set local role authenticated;
do $$ begin
 if private.account_session_allowed() then raise exception 'An independent Auth ban must deny a held session'; end if;
end $$;
reset role;
update auth.users set banned_until=clock_timestamp()-interval '1 second' where id='00000000-0000-4000-8000-000000019991';
set local role authenticated;
do $$ begin
 if not private.account_session_allowed() then raise exception 'An expired Auth ban must not deny an otherwise valid session'; end if;
end $$;
reset role;
update auth.users set banned_until=null where id='00000000-0000-4000-8000-000000019991';
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019996","role":"authenticated","session_id":"00000000-0000-4000-8000-000000019998"}',true);
set local role authenticated;
select public.admin_update_managed_profile('00000000-0000-4000-8000-000000019991',false,'teacher','{}'::jsonb);
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019991","role":"authenticated","session_id":"00000000-0000-4000-8000-000000019993"}',true);
set local role authenticated;
do $$ declare changed integer; begin
 begin
   perform public.account_session_pre_request();
   raise exception 'Inactive session passed PostgREST hook';
 exception when insufficient_privilege then null;
 end;
 if (select count(*) from public.live_sessions where id='00000000-0000-4000-8000-000000019992') <> 0 then raise exception 'Inactive teacher must not read own class'; end if;
 update public.live_sessions set title='QA Clone Inactive Edit' where id='00000000-0000-4000-8000-000000019992';
 get diagnostics changed = row_count;
 if changed <> 0 then raise exception 'Inactive teacher must not update own class'; end if;
end $$;
reset role;
-- A session created while inactive must not revive when activation occurs.
insert into auth.sessions(id,user_id,created_at)
values('00000000-0000-4000-8000-000000019995','00000000-0000-4000-8000-000000019991',clock_timestamp());
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019996","role":"authenticated","session_id":"00000000-0000-4000-8000-000000019998"}',true);
set local role authenticated;
select public.admin_update_managed_profile('00000000-0000-4000-8000-000000019991',true,'teacher','{}'::jsonb);
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019991","role":"authenticated","session_id":"00000000-0000-4000-8000-000000019993"}',true);
set local role authenticated;
do $$ begin
 begin
   perform public.account_session_pre_request();
   raise exception 'Old session passed PostgREST hook after reactivation';
 exception when insufficient_privilege then null;
 end;
 if (select count(*) from public.live_sessions where id='00000000-0000-4000-8000-000000019992') <> 0 then raise exception 'Old session must remain denied after reactivation'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019991","role":"authenticated","session_id":"00000000-0000-4000-8000-000000019995"}',true);
do $$ begin
 if (select count(*) from public.live_sessions where id='00000000-0000-4000-8000-000000019992') <> 0 then raise exception 'Session created while inactive must remain denied'; end if;
end $$;
reset role;
insert into auth.sessions(id,user_id,created_at)
values('00000000-0000-4000-8000-000000019994','00000000-0000-4000-8000-000000019991',clock_timestamp());
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019991","role":"authenticated","session_id":"00000000-0000-4000-8000-000000019994"}',true);
set local role authenticated;
do $$ begin
 perform public.account_session_pre_request();
 if (select count(*) from public.live_sessions where id='00000000-0000-4000-8000-000000019992') <> 1 then raise exception 'New session must work after reactivation'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019991","role":"authenticated"}',true);
do $$ begin
 if (select count(*) from public.live_sessions where id='00000000-0000-4000-8000-000000019992') <> 0 then raise exception 'Missing session id must fail closed'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019991","session_id":"00000000-0000-4000-8000-000000019994"}',true);
do $$ begin
 begin
   perform public.account_session_pre_request();
   raise exception 'Authenticated role with missing role claim passed hook';
 exception when insufficient_privilege then null;
 end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019991","role":"authenticated","session_id":"not-a-uuid"}',true);
do $$ begin
 if (select count(*) from public.live_sessions where id='00000000-0000-4000-8000-000000019992') <> 0 then raise exception 'Malformed session id must fail closed'; end if;
end $$;
-- A valid session belonging to a different identity must not authorize.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019991","role":"authenticated","session_id":"00000000-0000-4000-8000-000000019999"}',true);
do $$ begin
 if (select count(*) from public.live_sessions where id='00000000-0000-4000-8000-000000019992') <> 0 then raise exception 'Other user session must fail closed'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019996","role":"authenticated","session_id":"00000000-0000-4000-8000-000000019998"}',true);
do $$ begin
 if (select count(*) from public.live_sessions where id='00000000-0000-4000-8000-000000019992') <> 1 then raise exception 'Active Admin must retain access'; end if;
 begin
   delete from public.profiles where id='00000000-0000-4000-8000-000000019991';
   raise exception 'Direct profile deletion must be denied';
 exception when insufficient_privilege then null;
 end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019997","role":"authenticated","session_id":"00000000-0000-4000-8000-000000019999"}',true);
do $$ begin
 if (select count(*) from public.live_sessions where id='00000000-0000-4000-8000-000000019992') <> 0 then raise exception 'Unassigned active Student must remain denied'; end if;
 if (select count(*) from public.profiles where id='00000000-0000-4000-8000-000000019997') <> 1 then raise exception 'Active Student must retain own profile'; end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"role":"anon"}',true);
set local role anon;
do $$ begin perform public.account_session_pre_request(); end $$;
reset role;
select set_config('request.jwt.claims','{"role":"service_role"}',true);
set local role service_role;
do $$ begin
 perform public.account_session_pre_request();
 if (select count(*) from public.live_sessions where id='00000000-0000-4000-8000-000000019992') <> 1 then raise exception 'Service role must retain existing access'; end if;
end $$;
reset role;

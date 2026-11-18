-- Rollback-only function test. Does not enable the Auth hook.
insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data)
values('00000000-0000-4000-8000-000000019951','qa-token-hook@example.test',
  '{"role":"teacher"}'::jsonb,'{"full_name":"QA Token Hook"}'::jsonb),
 ('00000000-0000-4000-8000-000000019955','qa-token-other@example.test',
  '{"role":"student"}'::jsonb,'{"full_name":"QA Token Other"}'::jsonb),
 ('00000000-0000-4000-8000-000000019957','qa-token-admin@example.test',
  '{"role":"admin"}'::jsonb,'{"full_name":"QA Token Admin"}'::jsonb);
insert into auth.sessions(id,user_id,created_at)
values('00000000-0000-4000-8000-000000019952','00000000-0000-4000-8000-000000019951',clock_timestamp()),
 ('00000000-0000-4000-8000-000000019958','00000000-0000-4000-8000-000000019957',clock_timestamp());
do $$ declare event jsonb; result jsonb; begin
  event := '{"user_id":"00000000-0000-4000-8000-000000019951","claims":{"sub":"00000000-0000-4000-8000-000000019951","session_id":"00000000-0000-4000-8000-000000019952","role":"authenticated","custom":"unchanged"}}'::jsonb;
  result := public.als_active_account_auth_hook(event);
  if result->'claims' is distinct from event->'claims' then raise exception 'Active claims changed'; end if;
  if (public.als_active_account_auth_hook('{"user_id":"not-a-uuid","claims":{}}')->'error'->>'http_code')::int <> 403 then
    raise exception 'Malformed identity was accepted';
  end if;
  if (public.als_active_account_auth_hook('{"user_id":"00000000-0000-4000-8000-000000019951","claims":{"sub":"other"}}')->'error'->>'http_code')::int <> 403 then
    raise exception 'Mismatched subject was accepted';
  end if;
  if has_function_privilege('authenticated','public.als_active_account_auth_hook(jsonb)','EXECUTE') then
    raise exception 'Authenticated user can invoke Auth hook';
  end if;
  if not has_function_privilege('supabase_auth_admin','public.als_active_account_auth_hook(jsonb)','EXECUTE') then
    raise exception 'Auth service cannot invoke hook';
  end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000019957","role":"authenticated","session_id":"00000000-0000-4000-8000-000000019958"}',true);
set local role authenticated;
select public.admin_update_managed_profile('00000000-0000-4000-8000-000000019951',false,'teacher','{}'::jsonb);
reset role;
insert into auth.sessions(id,user_id,created_at)
values('00000000-0000-4000-8000-000000019953','00000000-0000-4000-8000-000000019951',clock_timestamp());
do $$ declare result jsonb; begin
  result := public.als_active_account_auth_hook('{"user_id":"00000000-0000-4000-8000-000000019951","claims":{"sub":"00000000-0000-4000-8000-000000019951","session_id":"00000000-0000-4000-8000-000000019953"}}');
  if (result->'error'->>'http_code')::int <> 403 then raise exception 'Inactive profile was accepted'; end if;
end $$;
set local role authenticated;
select public.admin_update_managed_profile('00000000-0000-4000-8000-000000019951',true,'teacher','{}'::jsonb);
reset role;
insert into auth.sessions(id,user_id,created_at)
values('00000000-0000-4000-8000-000000019954','00000000-0000-4000-8000-000000019951',clock_timestamp());
insert into auth.sessions(id,user_id,created_at)
values('00000000-0000-4000-8000-000000019956','00000000-0000-4000-8000-000000019955',clock_timestamp());
do $$ begin
  if public.als_active_account_auth_hook('{"user_id":"00000000-0000-4000-8000-000000019951","claims":{"sub":"00000000-0000-4000-8000-000000019951","session_id":"00000000-0000-4000-8000-000000019954"}}')->'error' is not null then
    raise exception 'Reactivated profile was denied';
  end if;
  if (public.als_active_account_auth_hook('{"user_id":"00000000-0000-4000-8000-000000019951","authentication_method":"token_refresh","claims":{"sub":"00000000-0000-4000-8000-000000019951","session_id":"00000000-0000-4000-8000-000000019952"}}')->'error'->>'http_code')::int <> 403 then
    raise exception 'Pre-deactivation session refreshed after reactivation';
  end if;
  if (public.als_active_account_auth_hook('{"user_id":"00000000-0000-4000-8000-000000019951","authentication_method":"token_refresh","claims":{"sub":"00000000-0000-4000-8000-000000019951","session_id":"00000000-0000-4000-8000-000000019953"}}')->'error'->>'http_code')::int <> 403 then
    raise exception 'Session created inactive refreshed after reactivation';
  end if;
  if (public.als_active_account_auth_hook('{"user_id":"00000000-0000-4000-8000-000000019951","authentication_method":"token_refresh","claims":{"sub":"00000000-0000-4000-8000-000000019951","session_id":"malformed"}}')->'error'->>'http_code')::int <> 403 then
    raise exception 'Malformed refresh session was accepted';
  end if;
  if (public.als_active_account_auth_hook('{"user_id":"00000000-0000-4000-8000-000000019951","authentication_method":"recovery","claims":{"sub":"00000000-0000-4000-8000-000000019951","session_id":"00000000-0000-4000-8000-000000019952"}}')->'error'->>'http_code')::int <> 403 then
    raise exception 'Old session was accepted for another issuance method';
  end if;
  if (public.als_active_account_auth_hook('{"user_id":"00000000-0000-4000-8000-000000019951","claims":{"sub":"00000000-0000-4000-8000-000000019951"}}')->'error'->>'http_code')::int <> 403 then
    raise exception 'Missing session ID was accepted';
  end if;
  if (public.als_active_account_auth_hook('{"user_id":"00000000-0000-4000-8000-000000019951","claims":{"sub":"00000000-0000-4000-8000-000000019951","session_id":"00000000-0000-4000-8000-000000019956"}}')->'error'->>'http_code')::int <> 403 then
    raise exception 'Another user session was accepted';
  end if;
end $$;
do $$ begin
  if public.als_active_account_auth_hook('{"user_id":"00000000-0000-4000-8000-000000019951","authentication_method":"token_refresh","claims":{"sub":"00000000-0000-4000-8000-000000019951","session_id":"00000000-0000-4000-8000-000000019954"}}')->'error' is not null then
    raise exception 'New session could not refresh after reactivation';
  end if;
end $$;

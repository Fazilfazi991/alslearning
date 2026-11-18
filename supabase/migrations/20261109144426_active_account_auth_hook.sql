-- DRAFT ONLY. This installs a function but DOES NOT enable or replace an Auth
-- hook. Existing Auth hook configuration must be reviewed and preserved.
-- Verify hosted sign-in, refresh, recovery, signup, concurrency and rollback
-- before considering any configuration change.
do $$ begin
  if not has_schema_privilege('supabase_auth_admin','public','USAGE') then
    raise exception 'Auth service cannot access the hook schema';
  end if;
end $$;
create function public.als_active_account_auth_hook(event jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare actor uuid; session_id uuid; claims jsonb; enabled boolean;
begin
  begin
    actor := (event->>'user_id')::uuid;
  exception when invalid_text_representation then
    return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Account unavailable'));
  end;
  claims := event->'claims';
  if actor is null or jsonb_typeof(claims) is distinct from 'object'
      or claims->>'sub' is distinct from actor::text then
    return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Account unavailable'));
  end if;
  -- Never wait while Auth may already hold managed-table locks: fail closed
  -- during a concurrent transition instead of exceeding the hook timeout or
  -- creating a cross-service lock cycle.
  if not pg_catalog.pg_try_advisory_xact_lock_shared(pg_catalog.hashtextextended('als.account:' || actor::text,0)) then
    return jsonb_build_object('error',jsonb_build_object('http_code',503,'message','Account status is changing. Please retry.'));
  end if;
  select p.is_active into enabled from public.profiles p where p.id=actor;
  if enabled is distinct from true then
    return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Account unavailable'));
  end if;
  -- Every issuance method must reject an old session, including a future
  -- method which might reuse a session without reporting token_refresh.
  begin
    session_id := (claims->>'session_id')::uuid;
  exception when invalid_text_representation then
    return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Session unavailable'));
  end;
  if session_id is null or not exists (
    select 1 from auth.sessions s
    left join private.account_session_epochs e on e.profile_id=s.user_id
    where s.id=session_id and s.user_id=actor and s.created_at is not null
      and (s.not_after is null or s.not_after > clock_timestamp())
      and (e.activation_epoch is null or s.created_at > e.activation_epoch)
  ) then
    return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Session unavailable'));
  end if;
  -- Preserve every incoming claim; this hook is an authorization gate, not a
  -- custom-claim rewrite. Supabase validates required claims afterward.
  return jsonb_build_object('claims',claims);
end $$;
revoke all on function public.als_active_account_auth_hook(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.als_active_account_auth_hook(jsonb) to supabase_auth_admin;

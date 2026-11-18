-- DRAFT MITIGATION ONLY: does not ban Auth users or revoke issued media URLs.
-- The PostgREST hook does not cover every Supabase product or database path.
-- Do not release independently.
-- Advance the epoch on both state transitions so sessions created in the
-- deactivation-to-ban interval cannot become usable after reactivation.
create table private.account_session_epochs (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  activation_epoch timestamptz not null
);
revoke all on private.account_session_epochs from public, anon, authenticated;

-- Application account management archives profiles; direct DELETE can cascade
-- into academic history. Auth's own provisioning is tested separately.
revoke delete on public.profiles from authenticated;

create function private.record_account_session_epoch() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.is_active is distinct from new.is_active or old.role is distinct from new.role then
    -- A row-first writer must not wait while holding a profile tuple lock.
    -- Coordinated writers acquire this same exclusive lock before the row;
    -- other writers fail closed on contention rather than deadlocking.
    if not pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('als.account:' || new.id::text, 0)) then
      raise exception 'Account is busy; retry the change' using errcode='55P03';
    end if;
    insert into private.account_session_epochs(profile_id, activation_epoch)
    values (new.id, clock_timestamp())
    on conflict(profile_id) do update set activation_epoch = excluded.activation_epoch;
  end if;
  return new;
end $$;

revoke all on function private.record_account_session_epoch() from public, anon, authenticated;
create trigger z_account_session_epoch after update of is_active, role on public.profiles
for each row execute function private.record_account_session_epoch();

-- A previous access JWT may be cryptographically valid after logout, ban or
-- account reactivation. Check its documented session_id against Auth session
-- state and the most recent status transition; invalid/missing claims fail shut.
-- VOLATILE is required: a STABLE function can retain an earlier statement
-- snapshot while waiting for deactivation's lock, then see stale active state.
create function private.account_session_allowed() returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare session_text text;
begin
  if auth.uid() is null then return false; end if;
  -- Held until request commit, including for read-only PostgREST requests.
  perform pg_catalog.pg_advisory_xact_lock_shared(pg_catalog.hashtextextended('als.account:' || auth.uid()::text, 0));
  session_text := auth.jwt()->>'session_id';
  if session_text is null or session_text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return exists (
    select 1 from public.profiles p
    join auth.sessions s on s.user_id = p.id and s.id = session_text::uuid
    join auth.users u on u.id = p.id
    left join private.account_session_epochs e on e.profile_id = p.id
    where p.id = auth.uid() and p.is_active and s.created_at is not null
      and (s.not_after is null or s.not_after > clock_timestamp())
      and (u.banned_until is null or u.banned_until <= statement_timestamp())
      and (e.activation_epoch is null or s.created_at > e.activation_epoch)
  );
exception when others then
  return false;
end $$;
revoke all on function private.account_session_allowed() from public, anon;
grant execute on function private.account_session_allowed() to authenticated;

-- Existing policy and RPC helpers that rely on active_role also need the
-- session check. Other SECURITY DEFINER functions still need direct auditing.
do $$ begin
  if not exists (
    select 1 from pg_catalog.pg_proc p
    where p.oid = pg_catalog.to_regprocedure('private.active_role()')
      and p.prosecdef
      and p.provolatile = 's'
      and p.prorettype = 'text'::regtype
      and p.prolang = (select oid from pg_catalog.pg_language where lanname = 'sql')
      and pg_catalog.pg_get_userbyid(p.proowner) = 'postgres'
      and p.proconfig @> array['search_path=""']::text[]
      and md5(replace(p.prosrc,chr(13),'')) = 'bde427184272929d6d232636c81d6697'
  ) then raise exception 'private.active_role() differs from reviewed baseline'; end if;
end $$;
create or replace function private.active_role() returns text
language sql volatile security definer set search_path = '' as $$
  select p.role::text from public.profiles p
  where p.id = auth.uid() and p.is_active and private.account_session_allowed()
$$;

-- Restrictive policies narrow existing policies; they never grant access.
-- Note: SECURITY DEFINER functions bypass these guards and require an audit.
do $$
declare target record;
begin
  for target in
    select n.nspname, c.relname
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('r', 'p') and c.relrowsecurity
      and (n.nspname = 'public' or (n.nspname = 'storage' and c.relname = 'objects'))
  loop
    execute format('create policy account_session_guard on %I.%I as restrictive for all to authenticated using ((select private.account_session_allowed())) with check ((select private.account_session_allowed()))', target.nspname, target.relname);
  end loop;
end $$;


-- PostgREST invokes this for requests including SECURITY DEFINER RPCs. Preserve
-- anonymous and service-role traffic; reject authenticated users if their
-- profile or documented session check fails. Do not replace an existing hook.
create function public.account_session_pre_request() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if current_setting('role', true) = 'authenticated' or auth.role() = 'authenticated' then
    if auth.role() is distinct from 'authenticated' or not private.account_session_allowed() then
      raise exception 'Active account session required' using errcode = '42501';
    end if;
  end if;
end $$;
revoke all on function public.account_session_pre_request() from public;
grant execute on function public.account_session_pre_request() to anon, authenticated, service_role;

do $$ begin
  if exists (
    select 1 from pg_catalog.pg_db_role_setting s
    cross join lateral unnest(s.setconfig) setting
    where (s.setrole = 0 or s.setrole = (select oid from pg_catalog.pg_roles where rolname = 'authenticator'))
      and setting like 'pgrst.db_pre_request=%'
  ) or nullif(current_setting('pgrst.db_pre_request', true), '') is not null then
    raise exception 'Existing PostgREST pre-request configuration must be reviewed';
  end if;
  alter role authenticator set pgrst.db_pre_request = 'public.account_session_pre_request';
end $$;
notify pgrst, 'reload config';

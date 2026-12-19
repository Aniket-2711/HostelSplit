-- Read-only diagnostics for the live Supabase SQL editor.
-- These queries do not create or alter tables, policies, grants, triggers,
-- or functions.

-- 1. Read the complete policies and distinguish permissive/restrictive rules.
select
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('groups', 'group_members')
order by tablename, policyname;

-- 2. Check whether RLS is enabled or forced on either table.
select
  n.nspname as schema_name,
  c.relname as table_name,
  c.relrowsecurity as row_level_security_enabled,
  c.relforcerowsecurity as row_level_security_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('groups', 'group_members')
order by c.relname;

-- 3. Inspect all non-internal triggers on groups, including timing and body.
select
  t.tgname as trigger_name,
  pg_get_triggerdef(t.oid, true) as trigger_definition,
  p.oid::regprocedure as function_name,
  p.prosecdef as is_security_definer,
  pg_get_userbyid(p.proowner) as function_owner,
  p.proconfig as function_settings,
  pg_get_functiondef(p.oid) as function_definition
from pg_trigger t
join pg_proc p on p.oid = t.tgfoid
where t.tgrelid = 'public.groups'::regclass
  and not t.tgisinternal
order by t.tgname;

-- 4. Confirm table-level privileges for the relevant roles.
select
  table_name,
  grantee,
  privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('groups', 'group_members')
  and grantee in ('anon', 'authenticated', 'service_role')
order by table_name, grantee, privilege_type;

-- Note: selecting auth.uid() directly in the SQL editor does not reproduce
-- the JWT context of the failing HTTP request. To verify that context, call
-- a narrowly scoped diagnostic RPC through the same request-scoped client;
-- return only whether auth.uid() is present/matches the verified user ID,
-- and auth.role(). Never log or return the JWT itself.
-- The following optional temporary RPC is provided for that check. Run only
-- if needed, call it through the failing authenticated request, compare its
-- result to res.locals.user.id in memory, log only a boolean match, then drop
-- it. It returns the caller's own auth.uid(), never a JWT or another user's ID.
--
-- create or replace function public.debug_group_insert_auth_context(
-- )
-- returns table (
--   request_user_id uuid,
--   request_role text
-- )
-- language sql
-- stable
-- security invoker
-- set search_path = ''
-- as $$
--   select
--     auth.uid(),
--     auth.role()::text;
-- $$;
-- revoke all on function public.debug_group_insert_auth_context() from public;
-- grant execute on function public.debug_group_insert_auth_context() to authenticated;
-- drop function public.debug_group_insert_auth_context();

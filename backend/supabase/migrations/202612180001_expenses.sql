begin; -- fails as a whole if these tables already exist
create table public.expenses(
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  description text not null check (length(trim(description)) between 1 and 200),
  amount bigint not null check (amount between 1 and 1000000000),
  paid_by uuid not null, created_by uuid not null default auth.uid(),
  split_type text not null check (split_type in ('equal','exact','percentage')),
  shares jsonb not null, spent_on date not null default current_date,
  notes text, created_at timestamptz not null default now());
create table public.settlements(
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  from_user uuid not null, to_user uuid not null check (to_user <> from_user),
  amount bigint not null check (amount > 0), created_at timestamptz not null default now());
create index on public.expenses(group_id);
create index on public.settlements(group_id);

create function public.hs_role(g uuid, u uuid) returns text language sql stable security definer set search_path='' as
$$ select role::text from public.group_members where group_id=g and user_id=u $$;

create function public.hs_check_expense() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='UPDATE' and (new.group_id<>old.group_id or new.created_by<>old.created_by) then raise 'Cannot move an expense'; end if;
  if public.hs_role(new.group_id,new.paid_by) is null
     or exists(select 1 from jsonb_each_text(new.shares) s where public.hs_role(new.group_id,s.key::uuid) is null or s.value::bigint<0)
  then raise 'Payer and participants must be group members'; end if;
  if (select sum(value::bigint) from jsonb_each_text(new.shares)) is distinct from new.amount then raise 'Shares must equal the amount'; end if;
  return new;
end $$;
create trigger hs_check before insert or update on public.expenses for each row execute function public.hs_check_expense();

create function public.hs_balance(g uuid,u uuid) returns bigint language sql stable security definer set search_path='' as $$
 select (coalesce((select sum(amount) from public.expenses where group_id=g and paid_by=u),0)
  - coalesce((select sum((shares->>u::text)::bigint) from public.expenses where group_id=g),0)
  + coalesce((select sum(amount) from public.settlements where group_id=g and from_user=u),0)
  - coalesce((select sum(amount) from public.settlements where group_id=g and to_user=u),0))::bigint $$;
revoke execute on function public.hs_balance(uuid,uuid) from public, anon, authenticated;

create function public.hs_check_settlement() returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.group_id::text)); -- stops double payment
  if new.amount > -public.hs_balance(new.group_id,new.from_user) or new.amount > public.hs_balance(new.group_id,new.to_user)
  then raise 'Payment is more than what is outstanding'; end if;
  return new;
end $$;
create trigger hs_check before insert on public.settlements for each row execute function public.hs_check_settlement();

alter table public.expenses enable row level security;
alter table public.settlements enable row level security;
create policy e_read on public.expenses for select to authenticated using (public.hs_role(group_id,auth.uid()) is not null);
create policy e_add on public.expenses for insert to authenticated with check (created_by=auth.uid() and public.hs_role(group_id,auth.uid()) is not null);
create policy e_edit on public.expenses for update to authenticated using (public.hs_role(group_id,auth.uid())='admin' or (created_by=auth.uid() and public.hs_role(group_id,auth.uid()) is not null));
create policy e_del on public.expenses for delete to authenticated using (public.hs_role(group_id,auth.uid())='admin' or (created_by=auth.uid() and public.hs_role(group_id,auth.uid()) is not null));
create policy s_read on public.settlements for select to authenticated using (public.hs_role(group_id,auth.uid()) is not null);
create policy s_add on public.settlements for insert to authenticated with check (auth.uid() in (from_user,to_user) and public.hs_role(group_id,auth.uid()) is not null);
grant select,insert,update,delete on public.expenses to authenticated;
grant select,insert on public.settlements to authenticated;

create function public.hs_people(g uuid) returns table(id uuid,name text) language sql stable security definer set search_path='' as $$
 select u.id, coalesce(u.raw_user_meta_data->>'full_name','Member') from public.group_members m join auth.users u on u.id=m.user_id
 where m.group_id=g and public.hs_role(g,auth.uid()) is not null $$;
create function public.hs_add_member(g uuid, member_email text) returns void language plpgsql security definer set search_path='' as $$
declare u uuid;
begin
  if public.hs_role(g,auth.uid()) is distinct from 'admin' then raise 'Only an admin can add members'; end if;
  select id into u from auth.users where lower(email)=lower(trim(member_email));
  if u is null then raise 'No account with that email'; end if;
  if public.hs_role(g,u) is null then insert into public.group_members(group_id,user_id,role) values(g,u,'member'); end if;
end $$;
commit;

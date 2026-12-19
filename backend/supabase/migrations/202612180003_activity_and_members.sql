begin;
create table public.activity(id bigint generated always as identity primary key, group_id uuid not null,
  actor uuid default auth.uid(), kind text not null, detail text not null, amount_paise bigint,
  created_at timestamptz not null default now());
create index on public.activity(group_id, created_at desc);
alter table public.activity enable row level security;
create policy a_read on public.activity for select to authenticated using (public.is_group_member(group_id));
revoke all on public.activity from anon, authenticated;
grant select on public.activity to authenticated;
grant update(name, description) on public.groups to authenticated;

create function public.hs_log() returns trigger language plpgsql security definer set search_path='' as $$
declare r jsonb := to_jsonb(case when tg_op='DELETE' then old else new end);
begin
  insert into public.activity(group_id,kind,detail,amount_paise) values((r->>'group_id')::uuid,
    case tg_table_name when 'expenses' then 'expense' when 'settlements' then 'payment' else 'member' end,
    case tg_table_name when 'settlements' then 'Payment recorded'
      when 'expenses' then (case tg_op when 'INSERT' then 'Added ' when 'UPDATE' then 'Edited ' else 'Deleted ' end)||(r->>'title')
      else coalesce((select full_name from public.profiles where id=(r->>'user_id')::uuid),'A member')
        ||(case tg_op when 'INSERT' then ' joined' when 'UPDATE' then ' is now '||(r->>'role') else ' left' end) end,
    (r->>'amount_paise')::bigint);
  return null;
end $$;
create trigger hs_log after insert or update or delete on public.expenses for each row execute function public.hs_log();
create trigger hs_log after insert on public.settlements for each row execute function public.hs_log();
create trigger hs_log after insert or update or delete on public.group_members for each row execute function public.hs_log();

drop function public.hs_people(uuid); -- recreated so former members stay named
create function public.hs_people(g uuid) returns table(id uuid, name text, role text) language sql stable security definer set search_path='' as $$
 select p.id, p.full_name, m.role from public.profiles p
 left join public.group_members m on m.user_id=p.id and m.group_id=g
 where public.is_group_member(g) and (m.user_id is not null or p.id in (
   select paid_by from public.expenses where group_id=g
   union select s.user_id from public.expense_splits s join public.expenses e on e.id=s.expense_id where e.group_id=g
   union select paid_by from public.settlements where group_id=g
   union select paid_to from public.settlements where group_id=g)) $$;

create function public.hs_manage_member(g uuid, u uuid, action text) returns void language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(hashtext(g::text));
  if not (public.is_group_admin(g) or (action='remove' and u=auth.uid() and public.is_group_member(g))) then raise 'Not allowed'; end if;
  if action='remove' and public.hs_balance(g,u)<>0 then raise 'Settle this balance before removing the member'; end if;
  if action in ('remove','member') and not exists(select 1 from public.group_members where group_id=g and user_id<>u and role='admin')
    then raise 'A group needs at least one admin'; end if;
  if action='remove' then delete from public.group_members where group_id=g and user_id=u;
  elsif action in ('admin','member') then update public.group_members set role=action where group_id=g and user_id=u;
  else raise 'Unknown action'; end if;
end $$;
revoke execute on function public.hs_people(uuid), public.hs_manage_member(uuid,uuid,text), public.hs_log() from public, anon;
grant execute on function public.hs_people(uuid), public.hs_manage_member(uuid,uuid,text) to authenticated;
commit;

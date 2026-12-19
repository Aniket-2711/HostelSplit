begin;
alter table public.expenses add column if not exists spent_on date not null default current_date;

-- TRUNCATE ignores RLS; the app never needs these privileges
revoke truncate, references, trigger on public.groups, public.group_members, public.profiles,
  public.expenses, public.expense_splits, public.settlements from anon, authenticated;
-- Reads and deletes go through RLS; writes only through the functions below
grant select, delete on public.expenses to authenticated;
grant select on public.expense_splits, public.settlements to authenticated;

create or replace function public.hs_member(g uuid, u uuid) returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.group_members where group_id=g and user_id=u) $$;

create or replace function public.hs_balance(g uuid, u uuid) returns bigint language sql stable security definer set search_path='' as $$
 select (coalesce((select sum(amount_paise) from public.expenses where group_id=g and paid_by=u),0)
  - coalesce((select sum(s.share_paise) from public.expense_splits s join public.expenses e on e.id=s.expense_id where e.group_id=g and s.user_id=u),0)
  + coalesce((select sum(amount_paise) from public.settlements where group_id=g and paid_by=u),0)
  - coalesce((select sum(amount_paise) from public.settlements where group_id=g and paid_to=u),0))::bigint $$;

create or replace function public.hs_save_expense(g uuid, eid uuid, p_title text, p_amount bigint, p_paid_by uuid,
  p_type text, p_notes text, p_date date, p_shares jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare x uuid := eid;
begin
  if not public.is_group_member(g) then raise 'Not a group member'; end if;
  if coalesce(length(trim(p_title)),0) not between 1 and 200 then raise 'Enter a description'; end if;
  if not public.hs_member(g,p_paid_by) or exists(select 1 from jsonb_each_text(p_shares) s where not public.hs_member(g,s.key::uuid))
    then raise 'Payer and participants must be group members'; end if;
  if (select sum(value::bigint) from jsonb_each_text(p_shares)) is distinct from p_amount then raise 'Shares must equal the amount'; end if;
  if x is null then
    insert into public.expenses(group_id,created_by,title,amount_paise,paid_by,split_type,notes,spent_on)
    values(g,auth.uid(),trim(p_title),p_amount,p_paid_by,p_type,p_notes,coalesce(p_date,current_date)) returning id into x;
  else
    update public.expenses set title=trim(p_title),amount_paise=p_amount,paid_by=p_paid_by,split_type=p_type,notes=p_notes,spent_on=coalesce(p_date,spent_on)
    where id=x and group_id=g and (created_by=auth.uid() or public.is_group_admin(g));
    if not found then raise 'You cannot edit this expense'; end if;
    delete from public.expense_splits where expense_id=x;
  end if;
  insert into public.expense_splits(expense_id,user_id,share_paise) select x,key::uuid,value::bigint from jsonb_each_text(p_shares);
  return x;
end $$;

create or replace function public.hs_settle(g uuid, p_from uuid, p_to uuid, p_amount bigint) returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.is_group_member(g) or auth.uid() is null or auth.uid() not in (p_from,p_to) then raise 'Only the payer or receiver can record this'; end if;
  perform pg_advisory_xact_lock(hashtext(g::text)); -- stops double payment
  if p_amount > -public.hs_balance(g,p_from) or p_amount > public.hs_balance(g,p_to) then raise 'Payment is more than what is outstanding'; end if;
  insert into public.settlements(group_id,paid_by,paid_to,amount_paise) values(g,p_from,p_to,p_amount);
end $$;

create or replace function public.hs_people(g uuid) returns table(id uuid, name text) language sql stable security definer set search_path='' as $$
 select p.id, p.full_name from public.group_members m join public.profiles p on p.id=m.user_id where m.group_id=g and public.is_group_member(g) $$;

create or replace function public.hs_add_member(g uuid, member_email text) returns void language plpgsql security definer set search_path='' as $$
declare u uuid;
begin
  if not public.is_group_admin(g) then raise 'Only an admin can add members'; end if;
  select id into u from public.profiles where lower(email)=lower(trim(member_email));
  if u is null then raise 'No account with that email'; end if;
  insert into public.group_members(group_id,user_id) values(g,u) on conflict do nothing;
end $$;

revoke execute on function public.hs_member(uuid,uuid), public.hs_balance(uuid,uuid) from public, anon, authenticated;
revoke execute on function public.hs_save_expense(uuid,uuid,text,bigint,uuid,text,text,date,jsonb), public.hs_settle(uuid,uuid,uuid,bigint),
  public.hs_people(uuid), public.hs_add_member(uuid,text) from public, anon;
grant execute on function public.hs_save_expense(uuid,uuid,text,bigint,uuid,text,text,date,jsonb), public.hs_settle(uuid,uuid,uuid,bigint),
  public.hs_people(uuid), public.hs_add_member(uuid,text) to authenticated;
commit;

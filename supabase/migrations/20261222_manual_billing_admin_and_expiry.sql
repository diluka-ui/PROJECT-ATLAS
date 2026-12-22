create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.billing_admins(user_id uuid primary key references auth.users(id) on delete cascade);
alter table private.billing_admins enable row level security;
insert into private.billing_admins select id from auth.users where lower(email)='atlas.service.worker@gmail.com' and email_confirmed_at is not null on conflict do nothing;

create or replace function public.is_billing_admin() returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from private.billing_admins where user_id=auth.uid()) $$;

create or replace function public.approve_plan_request(p_id uuid, p_months integer default null) returns void language plpgsql security definer set search_path='' as $$
declare r public.plan_requests; cur public.user_plans; base timestamptz := now(); m int;
begin
  select * into r from public.plan_requests where id=p_id and status='pending' for update;
  if not found then raise exception 'No pending request'; end if;
  if exists(select 1 from public.orders where user_id=r.user_id and status='active') then
    raise exception 'User has an active PayHere subscription'; end if;
  select coalesce(p_months, billing_period_months) into m from public.plans where id=r.plan_id;
  if m is null or m<1 then raise exception 'Invalid month count'; end if;
  select * into cur from public.user_plans where user_id=r.user_id for update;
  if found and cur.plan_id=r.plan_id and cur.expires_at>base then base:=cur.expires_at; end if;
  insert into public.user_plans(user_id,plan_id,expires_at,updated_at) values(r.user_id,r.plan_id,base+make_interval(months=>m),now())
  on conflict(user_id) do update set plan_id=excluded.plan_id, expires_at=excluded.expires_at, updated_at=now();
  update public.plan_requests set status='approved', decided_at=now() where id=p_id;
end $$;

create or replace function public.admin_decide_plan_request(p_id uuid, p_approve boolean) returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.is_billing_admin() then raise exception 'Not authorized' using errcode='42501'; end if;
  if p_approve is true then perform public.approve_plan_request(p_id);
  elsif p_approve is false then perform public.reject_plan_request(p_id);
  else raise exception 'Decision required'; end if;
end $$;

create or replace function public.admin_list_plan_requests() returns table(id uuid,email text,plan_name text,price_lkr int,months int,note text,created_at timestamptz,current_plan text,expires_at timestamptz) language plpgsql security definer set search_path='' as $$
begin
  if not public.is_billing_admin() then raise exception 'Not authorized' using errcode='42501'; end if;
  return query select r.id,u.email::text,p.name,p.price_lkr,p.billing_period_months,r.note,r.created_at,coalesce(up.plan_id,'free'),up.expires_at
  from public.plan_requests r join auth.users u on u.id=r.user_id join public.plans p on p.id=r.plan_id
  left join public.user_plans up on up.user_id=r.user_id where r.status='pending' order by r.created_at;
end $$;

revoke all on function public.is_billing_admin(), public.admin_decide_plan_request(uuid,boolean), public.admin_list_plan_requests() from public, anon;
grant execute on function public.is_billing_admin(), public.admin_decide_plan_request(uuid,boolean), public.admin_list_plan_requests() to authenticated;
revoke all on function public.approve_plan_request(uuid,integer) from public, anon, authenticated;

create or replace function public.ai_quota(p_consume boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); m date := date_trunc('month', now() at time zone 'Asia/Colombo')::date; lim int; unl boolean; n int;
begin
  if uid is null then return false; end if;
  select p.ai_request_limit,p.ai_unlimited into lim,unl from public.plans p
   where p.id=coalesce((select u.plan_id from public.user_plans u where u.user_id=uid and (u.expires_at is null or u.expires_at>now())),'free');
  insert into public.ai_usage(user_id,month) values(uid,m) on conflict do nothing;
  select used into n from public.ai_usage where user_id=uid and month=m for update;
  if not coalesce(unl,false) and n>=coalesce(lim,0) then return false; end if;
  if p_consume then update public.ai_usage set used=used+1 where user_id=uid and month=m; end if;
  return true;
end $$;

create or replace function public.storage_has_room(p_name text) returns boolean language sql security definer set search_path='' as $$
  select coalesce((select sum(coalesce((o.metadata->>'size')::bigint,0)) from storage.objects o
    where o.bucket_id='vault-files' and (storage.foldername(o.name))[1]=auth.uid()::text and o.name<>p_name),0)+10485760
  <= (select p.storage_limit_bytes from public.plans p where p.id=coalesce((select u.plan_id from public.user_plans u
    where u.user_id=auth.uid() and (u.expires_at is null or u.expires_at>now())),'free'));
$$;

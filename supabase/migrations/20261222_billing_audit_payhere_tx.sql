begin;
alter table public.user_plans add column if not exists source text check (source in ('manual','payhere'));

create table private.billing_audit(
  id bigint generated always as identity primary key, at timestamptz not null default now(),
  actor uuid, action text not null, user_id uuid, plan_id text, request_id uuid, order_id text, payment_id text,
  old_plan text, old_expires timestamptz, new_plan text, new_expires timestamptz);
alter table private.billing_audit enable row level security;
revoke all on private.billing_audit from public, anon, authenticated, service_role;
create unique index billing_audit_payment_once on private.billing_audit(action, payment_id) where payment_id is not null;
create function private.audit_append_only() returns trigger language plpgsql as $$ begin raise exception 'billing_audit is append-only'; end $$;
create trigger billing_audit_no_change before update or delete or truncate on private.billing_audit for each statement execute function private.audit_append_only();

create function private.lock_user(u uuid) returns void language sql as $$ select pg_advisory_xact_lock(hashtextextended(u::text,0)) $$;
-- PayHere renewals get 3 days for a late notification
create function private.live_plan(u uuid) returns text language sql stable security definer set search_path='' as $$
  select coalesce((select plan_id from public.user_plans where user_id=u and (expires_at is null
    or expires_at + case when source='payhere' then interval '3 days' else interval '0' end > now())),'free') $$;

create or replace function public.approve_plan_request(p_id uuid, p_months integer default null) returns void language plpgsql security definer set search_path='' as $$
declare r public.plan_requests; cur public.user_plans; base timestamptz := now(); m int; uid uuid; new_exp timestamptz;
begin
  select user_id into uid from public.plan_requests where id=p_id;
  perform private.lock_user(uid);
  select * into r from public.plan_requests where id=p_id and status='pending' for update;
  if not found then raise exception 'No pending request'; end if;
  if exists(select 1 from public.orders where user_id=uid and status='active') then raise exception 'User has an active PayHere subscription'; end if;
  select coalesce(p_months,billing_period_months) into m from public.plans where id=r.plan_id;
  if m is null or m<1 then raise exception 'Invalid month count'; end if;
  select * into cur from public.user_plans where user_id=uid for update;
  if cur.plan_id=r.plan_id and cur.expires_at>base then base:=cur.expires_at; end if;
  new_exp := base+make_interval(months=>m);
  insert into public.user_plans(user_id,plan_id,expires_at,source,updated_at) values(uid,r.plan_id,new_exp,'manual',now())
  on conflict(user_id) do update set plan_id=excluded.plan_id,expires_at=excluded.expires_at,source='manual',updated_at=now();
  update public.plan_requests set status='approved',decided_at=now() where id=p_id;
  insert into private.billing_audit(actor,action,user_id,plan_id,request_id,old_plan,old_expires,new_plan,new_expires)
  values(auth.uid(),'approve',uid,r.plan_id,p_id,cur.plan_id,cur.expires_at,r.plan_id,new_exp);
end $$;

create or replace function public.reject_plan_request(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare r public.plan_requests;
begin
  update public.plan_requests set status='rejected',decided_at=now() where id=p_id and status='pending' returning * into r;
  if not found then raise exception 'No pending request'; end if;
  insert into private.billing_audit(actor,action,user_id,plan_id,request_id) values(auth.uid(),'reject',r.user_id,r.plan_id,p_id);
end $$;

create function public.payhere_apply(p_order_id text, p_payment_id text, p_subscription_id text) returns text language plpgsql security definer set search_path='' as $$
declare o public.orders; cur public.user_plans; base timestamptz := now(); new_exp timestamptz;
begin
  if coalesce(p_payment_id,'')='' then raise exception 'payment id required'; end if;
  select * into o from public.orders where order_id=p_order_id;
  if not found then raise exception 'Unknown order'; end if;
  perform private.lock_user(o.user_id);
  if exists(select 1 from private.billing_audit where action='payhere_payment' and payment_id=p_payment_id) then return 'duplicate'; end if;
  select * into cur from public.user_plans where user_id=o.user_id for update;
  if cur.plan_id=o.plan_id and cur.expires_at>base then base:=cur.expires_at; end if;
  new_exp := base+make_interval(months=>o.period_months);
  insert into public.user_plans(user_id,plan_id,expires_at,source,updated_at) values(o.user_id,o.plan_id,new_exp,'payhere',now())
  on conflict(user_id) do update set plan_id=excluded.plan_id,expires_at=excluded.expires_at,source='payhere',updated_at=now();
  update public.orders set status='active',payhere_payment_id=p_payment_id,subscription_id=p_subscription_id,updated_at=now() where order_id=p_order_id;
  insert into private.billing_audit(action,user_id,plan_id,order_id,payment_id,old_plan,old_expires,new_plan,new_expires)
  values('payhere_payment',o.user_id,o.plan_id,p_order_id,p_payment_id,cur.plan_id,cur.expires_at,o.plan_id,new_exp);
  return 'activated';
end $$;

-- cancel/failed renewal: paid time stays until expiry. chargeback: remove that one period.
create function public.payhere_stop(p_order_id text, p_payment_id text, p_chargeback boolean) returns text language plpgsql security definer set search_path='' as $$
declare o public.orders; cur public.user_plans; new_exp timestamptz;
begin
  select * into o from public.orders where order_id=p_order_id;
  if not found then raise exception 'Unknown order'; end if;
  perform private.lock_user(o.user_id);
  update public.orders set status='stopped',updated_at=now() where order_id=p_order_id;
  if not p_chargeback then
    insert into private.billing_audit(action,user_id,plan_id,order_id) values('payhere_stop',o.user_id,o.plan_id,p_order_id);
    return 'stopped';
  end if;
  if exists(select 1 from private.billing_audit where action='payhere_chargeback' and payment_id=p_payment_id) then return 'duplicate'; end if;
  select * into cur from public.user_plans where user_id=o.user_id for update;
  if cur.plan_id=o.plan_id then
    new_exp := cur.expires_at - make_interval(months=>o.period_months);
    if new_exp is null or new_exp<=now() then update public.user_plans set plan_id='free',expires_at=null,source=null,updated_at=now() where user_id=o.user_id;
    else update public.user_plans set expires_at=new_exp,updated_at=now() where user_id=o.user_id; end if;
  end if;
  insert into private.billing_audit(action,user_id,plan_id,order_id,payment_id,old_plan,old_expires,new_expires)
  values('payhere_chargeback',o.user_id,o.plan_id,p_order_id,p_payment_id,cur.plan_id,cur.expires_at,new_exp);
  return 'stopped';
end $$;

revoke all on function public.payhere_apply(text,text,text), public.payhere_stop(text,text,boolean) from public, anon, authenticated;
grant execute on function public.payhere_apply(text,text,text), public.payhere_stop(text,text,boolean) to service_role;
revoke all on function private.lock_user(uuid), private.live_plan(uuid), private.audit_append_only() from public, anon, authenticated;

create or replace function public.expire_plans() returns integer language plpgsql security definer set search_path='' as $$
declare n int;
begin
  update public.user_plans set plan_id='free',expires_at=null,source=null,updated_at=now() where plan_id<>'free' and private.live_plan(user_id)='free';
  get diagnostics n=row_count; return n;
end $$;
do $m$ declare f regprocedure; d text; begin
  foreach f in array array['public.ai_quota(boolean)'::regprocedure,'public.storage_has_room(text)'::regprocedure] loop
    d := regexp_replace(pg_get_functiondef(f),'coalesce\(\(select u\.plan_id from public\.user_plans u.*?''free''\)', case when f::text like '%ai_quota%' then 'private.live_plan(uid)' else 'private.live_plan(auth.uid())' end);
    if d not like '%private.live_plan%' then raise exception 'could not patch %', f; end if;
    execute d;
  end loop;
end $m$;
commit;

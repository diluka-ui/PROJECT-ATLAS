-- Plan changes for manual billing:
--  1. Upgrade credit: approving a HIGHER plan while a paid manual plan is still running converts the remaining
--     value of the old plan into extra days of the new plan (money-based: remaining days x old daily price / new daily price, max 366 days).
--  2. A request for a LOWER plan is refused while a paid plan is running (PLAN_DOWNGRADE_LATER); it can be requested after the plan ends.
--  3. cancel_my_plan(): the user ends a manual paid plan now and returns to Free (no automatic refund).
-- "Higher/lower" = plans.sort_order.

create or replace function public.approve_plan_request(p_id uuid, p_months integer default null) returns void
language plpgsql security definer set search_path='' as $$
declare r public.plan_requests; cur public.user_plans; base timestamptz := now(); m int; uid uuid; new_exp timestamptz;
        old_p public.plans; new_p public.plans; bonus int := 0;
begin
  select user_id into uid from public.plan_requests where id=p_id;
  perform private.lock_user(uid);
  select * into r from public.plan_requests where id=p_id and status='pending' for update;
  if not found then raise exception 'No pending request'; end if;
  if exists(select 1 from public.orders where user_id=uid and status='active') then raise exception 'User has an active PayHere subscription'; end if;
  select coalesce(p_months,billing_period_months) into m from public.plans where id=r.plan_id;
  if m is null or m<1 then raise exception 'Invalid month count'; end if;
  select * into cur from public.user_plans where user_id=uid for update;
  if cur.plan_id=r.plan_id and cur.expires_at>base then
    base:=cur.expires_at;
  elsif cur.plan_id is not null and cur.plan_id<>'free' and cur.expires_at>base and coalesce(cur.source,'manual')='manual' then
    select * into old_p from public.plans where id=cur.plan_id;
    select * into new_p from public.plans where id=r.plan_id;
    if new_p.sort_order>old_p.sort_order and coalesce(old_p.billing_period_months,0)>0 and coalesce(new_p.billing_period_months,0)>0
       and old_p.price_lkr>0 and new_p.price_lkr>0 then
      bonus := least(366, floor(extract(epoch from (cur.expires_at-base))/86400.0
                 * (old_p.price_lkr::numeric/old_p.billing_period_months) / (new_p.price_lkr::numeric/new_p.billing_period_months)))::int;
    end if;
  end if;
  new_exp := base+make_interval(months=>m)+make_interval(days=>bonus);
  insert into public.user_plans(user_id,plan_id,expires_at,source,updated_at) values(uid,r.plan_id,new_exp,'manual',now())
  on conflict(user_id) do update set plan_id=excluded.plan_id,expires_at=excluded.expires_at,source='manual',updated_at=now();
  update public.plan_requests set status='approved',decided_at=now() where id=p_id;
  insert into private.billing_audit(actor,action,user_id,plan_id,request_id,old_plan,old_expires,new_plan,new_expires)
  values(auth.uid(),'approve',uid,r.plan_id,p_id,cur.plan_id,cur.expires_at,r.plan_id,new_exp);
end $$;
revoke all on function public.approve_plan_request(uuid,integer) from public, anon, authenticated;

create or replace function private.plan_request_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare cur public.user_plans; cur_rank int; new_rank int;
begin
  select * into cur from public.user_plans where user_id=new.user_id;
  if cur.plan_id is not null and cur.plan_id<>'free' and cur.expires_at is not null and cur.expires_at>now() then
    select sort_order into cur_rank from public.plans where id=cur.plan_id;
    select sort_order into new_rank from public.plans where id=new.plan_id;
    if new_rank<cur_rank then raise exception 'PLAN_DOWNGRADE_LATER'; end if;
  end if;
  return new;
end $$;
revoke all on function private.plan_request_guard() from public, anon, authenticated;
drop trigger if exists plan_requests_guard on public.plan_requests;
create trigger plan_requests_guard before insert on public.plan_requests for each row execute function private.plan_request_guard();

create or replace function public.cancel_my_plan() returns void language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); cur public.user_plans;
begin
  if uid is null then raise exception 'Not signed in' using errcode='42501'; end if;
  perform private.lock_user(uid);
  if exists(select 1 from public.orders where user_id=uid and status='active') then raise exception 'PAYHERE_ACTIVE'; end if;
  select * into cur from public.user_plans where user_id=uid for update;
  if not found or cur.plan_id='free' then raise exception 'NO_PAID_PLAN'; end if;
  update public.user_plans set plan_id='free',expires_at=null,source=null,updated_at=now() where user_id=uid;
  insert into private.billing_audit(actor,action,user_id,plan_id,old_plan,old_expires,new_plan)
  values(uid,'cancel',uid,cur.plan_id,cur.plan_id,cur.expires_at,'free');
end $$;
revoke all on function public.cancel_my_plan() from public, anon;
grant execute on function public.cancel_my_plan() to authenticated;

-- In-app notifications. Rows are created only by database triggers/cron (no client insert).
-- The client stores a kind + small data object; the app writes the text in the user's language.
begin;

create table public.notifications(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('request_new','request_approved','request_rejected','plan_ended','plan_expiring','new_device')),
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now());

create index notifications_user_created on public.notifications(user_id, created_at desc);

alter table public.notifications enable row level security;
create policy notifications_select_own on public.notifications for select to authenticated using ((select auth.uid()) = user_id);
create policy notifications_update_own on public.notifications for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy notifications_delete_own on public.notifications for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.notifications from public, anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- A new plan request -> every billing admin
create function private.notify_request_new() returns trigger language plpgsql security definer set search_path='' as $$
declare pname text; mail text;
begin
  select name into pname from public.plans where id=new.plan_id;
  select email into mail from auth.users where id=new.user_id;
  insert into public.notifications(user_id,kind,data)
  select a.user_id,'request_new',jsonb_build_object('plan',pname,'email',mail) from private.billing_admins a;
  return new;
end $$;
create trigger plan_requests_notify_new after insert on public.plan_requests for each row execute function private.notify_request_new();

-- Request approved / rejected -> the requester
create function private.notify_request_decided() returns trigger language plpgsql security definer set search_path='' as $$
declare pname text; exp timestamptz;
begin
  if old.status='pending' and new.status in ('approved','rejected') then
    select name into pname from public.plans where id=new.plan_id;
    select expires_at into exp from public.user_plans where user_id=new.user_id;
    insert into public.notifications(user_id,kind,data)
    values(new.user_id,'request_'||new.status,jsonb_build_object('plan',pname,'expires',case when new.status='approved' then exp end));
  end if;
  return new;
end $$;
create trigger plan_requests_notify_decided after update of status on public.plan_requests for each row execute function private.notify_request_decided();

-- Paid plan went back to Free (expiry or chargeback)
create function private.notify_plan_ended() returns trigger language plpgsql security definer set search_path='' as $$
declare pname text;
begin
  if old.plan_id<>'free' and new.plan_id='free' then
    select name into pname from public.plans where id=old.plan_id;
    insert into public.notifications(user_id,kind,data) values(new.user_id,'plan_ended',jsonb_build_object('plan',pname));
  end if;
  return new;
end $$;
create trigger user_plans_notify_ended after update on public.user_plans for each row execute function private.notify_plan_ended();

-- A device signs in for the first time (not the user's very first device)
create function private.notify_new_device() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if exists(select 1 from public.devices d where d.user_id=new.user_id and d.id<>new.id) then
    insert into public.notifications(user_id,kind,data) values(new.user_id,'new_device',jsonb_build_object('label',new.label));
  end if;
  return new;
end $$;
create trigger devices_notify_new after insert on public.devices for each row execute function private.notify_new_device();

-- Daily: warn 3 days before expiry (once per expiry date), delete notifications older than 90 days
create function private.notify_expiring() returns integer language plpgsql security definer set search_path='' as $$
declare n int;
begin
  insert into public.notifications(user_id,kind,data)
  select up.user_id,'plan_expiring',jsonb_build_object('plan',p.name,'expires',up.expires_at,'day',(up.expires_at at time zone 'Asia/Colombo')::date::text)
  from public.user_plans up join public.plans p on p.id=up.plan_id
  where up.plan_id<>'free' and up.expires_at > now() and up.expires_at <= now() + interval '3 days'
    and not exists(select 1 from public.notifications x where x.user_id=up.user_id and x.kind='plan_expiring'
                   and x.data->>'day' = (up.expires_at at time zone 'Asia/Colombo')::date::text);
  get diagnostics n=row_count;
  delete from public.notifications where created_at < now() - interval '90 days';
  return n;
end $$;

revoke all on function private.notify_request_new(), private.notify_request_decided(), private.notify_plan_ended(),
  private.notify_new_device(), private.notify_expiring() from public, anon, authenticated;

select cron.schedule('notify-expiring','40 18 * * *','select private.notify_expiring()');
commit;

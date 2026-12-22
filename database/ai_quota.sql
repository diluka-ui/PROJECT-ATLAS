create table public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  month date not null,
  used int not null default 0 check (used >= 0),
  primary key (user_id, month)
);
alter table public.ai_usage enable row level security;
create policy "own usage read" on public.ai_usage
  for select to authenticated using (user_id = auth.uid());

create function public.ai_quota(p_consume boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  m date := date_trunc('month', now() at time zone 'Asia/Colombo')::date;
  lim int; unl boolean; n int;
begin
  if uid is null then return false; end if;
  select p.ai_request_limit, p.ai_unlimited into lim, unl
    from public.plans p
    where p.id = coalesce((select u.plan_id from public.user_plans u
                           where u.user_id = uid), 'free');
  insert into public.ai_usage (user_id, month) values (uid, m)
    on conflict do nothing;
  select used into n from public.ai_usage
    where user_id = uid and month = m for update;
  if not coalesce(unl, false) and n >= coalesce(lim, 0) then return false; end if;
  if p_consume then
    update public.ai_usage set used = used + 1
      where user_id = uid and month = m;
  end if;
  return true;
end $$;

revoke all on function public.ai_quota(boolean) from public, anon;
grant execute on function public.ai_quota(boolean) to authenticated;

revoke all on public.ai_usage from anon, authenticated;
grant select on public.ai_usage to authenticated;

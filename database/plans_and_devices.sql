-- PROJECT-ATLAS: plan tiers + known devices (additive; no existing table is changed)

-- 1. Plan catalogue (read-only for clients)
create table if not exists public.plans (
  id         text primary key,
  name       text not null,
  sort_order int  not null default 0,
  show_ads   boolean not null default false
);

insert into public.plans (id, name, sort_order, show_ads) values
  ('free',     'Free',      0, true),
  ('plus',     'Plus',      1, false),
  ('pro',      'Pro',       2, false),
  ('business', 'Business',  3, false),
  ('atlas_one','ATLAS ONE', 4, false)
on conflict (id) do nothing;

-- 2. Which plan a user is on. Clients can only READ their row;
--    there is deliberately no insert/update policy (set plans from SQL / backend only).
--    A missing row means the Free plan.
create table if not exists public.user_plans (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  plan_id    text not null default 'free' references public.plans(id),
  updated_at timestamptz not null default now()
);

-- 3. Devices that have logged in (used for new-device alerts and the Control Center)
create table if not exists public.devices (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  device_id  text not null,
  label      text,
  first_seen timestamptz not null default now(),
  last_seen  timestamptz not null default now(),
  unique (user_id, device_id)
);
create index if not exists devices_user_id_idx on public.devices (user_id);

alter table public.plans      enable row level security;
alter table public.user_plans enable row level security;
alter table public.devices    enable row level security;

create policy plans_select_all on public.plans
  for select to authenticated using (true);

create policy user_plans_select_own on public.user_plans
  for select to authenticated using (user_id = (select auth.uid()));

create policy devices_select_own on public.devices
  for select to authenticated using (user_id = (select auth.uid()));
create policy devices_insert_own on public.devices
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy devices_update_own on public.devices
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy devices_delete_own on public.devices
  for delete to authenticated using (user_id = (select auth.uid()));

-- Explicit grants (new Supabase projects may not expose new tables automatically)
revoke all on public.plans, public.user_plans, public.devices from anon;
grant select on public.plans      to authenticated;
grant select on public.user_plans to authenticated;
grant select, insert, update, delete on public.devices to authenticated;

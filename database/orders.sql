-- PROJECT-ATLAS: PayHere orders. Only the backend (service key) can read or write this table.
create table if not exists public.orders (
  order_id            text primary key,
  user_id             uuid not null references auth.users(id) on delete cascade,
  plan_id             text not null references public.plans(id),
  amount              integer not null check (amount > 0),
  currency            text not null default 'LKR',
  period_months       integer not null check (period_months > 0),
  status              text not null default 'pending'
                      check (status in ('pending', 'active', 'failed', 'stopped')),
  payhere_payment_id  text,
  subscription_id     text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists orders_user_id_idx on public.orders (user_id);
create index if not exists orders_plan_id_idx on public.orders (plan_id);

alter table public.orders enable row level security;
-- No policies on purpose: clients cannot see or change orders.
revoke all on public.orders from anon, authenticated;

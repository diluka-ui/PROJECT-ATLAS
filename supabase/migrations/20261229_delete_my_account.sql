-- Self-service account deletion. Applied 2026-12-29.
-- Deletes the auth user; every user-owned table references auth.users with ON DELETE CASCADE
-- (profiles, user_plans, plan_requests, orders, devices, notifications, backups, snapshots, support_tickets, ai_usage).
-- Storage files are removed by the client first (Storage API). Billing admins cannot delete themselves.
-- private.billing_audit keeps its rows (plain user_id, no foreign key) as the payment record.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if exists (select 1 from private.billing_admins where user_id = uid) then
    raise exception 'ADMIN_ACCOUNT' using errcode = '42501';
  end if;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

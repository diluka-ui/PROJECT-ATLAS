-- Backup Vault (versioned encrypted snapshots) + Support tickets. Applied 2026-12-28.

-- ===== Snapshots: ciphertext only, newest 8 per user kept, max ~1 MB each =====
create table public.snapshots(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  label text check (char_length(label) <= 60),
  device_label text check (char_length(device_label) <= 100),
  size int not null check (size > 0),
  encrypted_blob text not null check (octet_length(encrypted_blob) <= 1000000),
  created_at timestamptz not null default now());
create index snapshots_user_created on public.snapshots(user_id, created_at desc);

alter table public.snapshots enable row level security;
create policy snapshots_select_own on public.snapshots for select to authenticated using ((select auth.uid()) = user_id);
create policy snapshots_insert_own on public.snapshots for insert to authenticated with check ((select auth.uid()) = user_id);
create policy snapshots_delete_own on public.snapshots for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.snapshots from public, anon, authenticated;
grant select, delete on public.snapshots to authenticated;
grant insert (label, device_label, size, encrypted_blob) on public.snapshots to authenticated;

create function private.snapshots_keep_latest() returns trigger language plpgsql security definer set search_path='' as $$
begin
  delete from public.snapshots where user_id = new.user_id and id not in
    (select id from public.snapshots where user_id = new.user_id order by created_at desc, id desc limit 8);
  return null;
end $$;
create trigger snapshots_prune after insert on public.snapshots for each row execute function private.snapshots_keep_latest();

-- ===== Support tickets =====
create table public.support_tickets(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subject text not null check (char_length(subject) between 1 and 120),
  message text not null check (char_length(message) between 1 and 2000),
  status text not null default 'open' check (status in ('open','answered')),
  reply text check (char_length(reply) <= 2000),
  replied_at timestamptz,
  created_at timestamptz not null default now());
create index support_tickets_user_created on public.support_tickets(user_id, created_at desc);
create index support_tickets_open on public.support_tickets(created_at) where status = 'open';

alter table public.support_tickets enable row level security;
create policy support_select_own on public.support_tickets for select to authenticated using ((select auth.uid()) = user_id);
create policy support_insert_own on public.support_tickets for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'open' and reply is null);
revoke all on public.support_tickets from public, anon, authenticated;
grant select on public.support_tickets to authenticated;
grant insert (subject, message) on public.support_tickets to authenticated;

-- at most 5 tickets per user per day
create function private.tickets_limit() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if (select count(*) from public.support_tickets where user_id = new.user_id and created_at > now() - interval '1 day') >= 5 then
    raise exception 'TICKET_LIMIT';
  end if;
  return new;
end $$;
create trigger support_tickets_limit before insert on public.support_tickets for each row execute function private.tickets_limit();

-- notifications: new kinds
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('request_new','request_approved','request_rejected','plan_ended','plan_expiring','new_device','ticket_new','ticket_reply'));

create function private.notify_ticket_new() returns trigger language plpgsql security definer set search_path='' as $$
declare mail text;
begin
  select email into mail from auth.users where id = new.user_id;
  insert into public.notifications(user_id, kind, data)
  select a.user_id, 'ticket_new', jsonb_build_object('email', mail, 'subject', left(new.subject, 80)) from private.billing_admins a;
  return new;
end $$;
create trigger support_tickets_notify_new after insert on public.support_tickets for each row execute function private.notify_ticket_new();

create function private.notify_ticket_reply() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if old.reply is null and new.reply is not null then
    insert into public.notifications(user_id, kind, data)
    values (new.user_id, 'ticket_reply', jsonb_build_object('subject', left(new.subject, 80)));
  end if;
  return new;
end $$;
create trigger support_tickets_notify_reply after update of reply on public.support_tickets for each row execute function private.notify_ticket_reply();

-- admin (same owner list as billing) lists open tickets and replies
create function public.admin_list_tickets() returns table(id uuid, email text, subject text, message text, created_at timestamptz)
language plpgsql security definer set search_path='' as $$
begin
  if not public.is_billing_admin() then raise exception 'Not authorized' using errcode = '42501'; end if;
  return query select t.id, u.email::text, t.subject, t.message, t.created_at
    from public.support_tickets t join auth.users u on u.id = t.user_id
    where t.status = 'open' order by t.created_at;
end $$;

create function public.admin_reply_ticket(p_id uuid, p_reply text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.is_billing_admin() then raise exception 'Not authorized' using errcode = '42501'; end if;
  if p_reply is null or char_length(btrim(p_reply)) = 0 or char_length(p_reply) > 2000 then raise exception 'Reply must be 1-2000 characters'; end if;
  update public.support_tickets set status = 'answered', reply = btrim(p_reply), replied_at = now() where id = p_id and status = 'open';
  if not found then raise exception 'No open ticket'; end if;
end $$;

revoke all on function private.snapshots_keep_latest(), private.tickets_limit(), private.notify_ticket_new(), private.notify_ticket_reply() from public, anon, authenticated;
revoke all on function public.admin_list_tickets(), public.admin_reply_ticket(uuid, text) from public, anon;
grant execute on function public.admin_list_tickets(), public.admin_reply_ticket(uuid, text) to authenticated;

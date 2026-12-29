-- Drive Share: zero-knowledge one-link file sharing. Server stores ciphertext only; the key lives in the URL #fragment.
create table public.shares(
  id text primary key check (id ~ '^[A-Za-z0-9_-]{22}$'),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  label text check (char_length(label) <= 80),
  size int not null check (size > 0 and size <= 4194304),
  iv text not null check (char_length(iv) between 8 and 32),
  ciphertext text not null check (octet_length(ciphertext) <= 5600000),
  expires_at timestamptz not null,
  max_downloads int check (max_downloads between 1 and 100),
  downloads int not null default 0,
  created_at timestamptz not null default now(),
  check (expires_at <= created_at + interval '30 days 1 hour'));
create index shares_user_created on public.shares(user_id, created_at desc);
create index shares_expires on public.shares(expires_at);

alter table public.shares enable row level security;
create policy shares_select_own on public.shares for select to authenticated using ((select auth.uid()) = user_id);
create policy shares_insert_own on public.shares for insert to authenticated with check ((select auth.uid()) = user_id);
create policy shares_delete_own on public.shares for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.shares from public, anon, authenticated;
grant select (id, user_id, label, size, expires_at, max_downloads, downloads, created_at) on public.shares to authenticated;
grant delete on public.shares to authenticated;
grant insert (id, label, size, iv, ciphertext, expires_at, max_downloads) on public.shares to authenticated;

-- at most 10 active shares per user
create function private.shares_limit() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.expires_at <= now() then raise exception 'SHARE_EXPIRED'; end if;
  if (select count(*) from public.shares where user_id = new.user_id and expires_at > now()) >= 10 then
    raise exception 'SHARE_LIMIT';
  end if;
  return new;
end $$;
create trigger shares_limit before insert on public.shares for each row execute function private.shares_limit();

-- public fetch: atomically counts a download; one generic error for missing/expired/used-up
create function public.share_fetch(p_id text) returns table(iv text, ciphertext text)
language plpgsql security definer set search_path='' as $$
begin
  return query
    update public.shares s set downloads = s.downloads + 1
    where s.id = p_id and s.expires_at > now() and (s.max_downloads is null or s.downloads < s.max_downloads)
    returning s.iv, s.ciphertext;
  if not found then raise exception 'SHARE_UNAVAILABLE'; end if;
end $$;
revoke all on function public.share_fetch(text) from public;
grant execute on function public.share_fetch(text) to anon, authenticated;

select cron.schedule('purge-shares','10 * * * *','delete from public.shares where expires_at < now() - interval ''1 hour''');

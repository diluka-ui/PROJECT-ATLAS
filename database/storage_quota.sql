create function public.storage_has_room(p_name text)
returns boolean language sql volatile security definer set search_path = '' as $$
  select coalesce((
    select sum(coalesce((o.metadata->>'size')::bigint, 0))
    from storage.objects o
    where o.bucket_id = 'vault-files'
      and (storage.foldername(o.name))[1] = auth.uid()::text
      and o.name <> p_name
  ), 0) + 10485760 <= (
    select p.storage_limit_bytes from public.plans p
    where p.id = coalesce((select u.plan_id from public.user_plans u
                           where u.user_id = auth.uid()), 'free')
  );
$$;
revoke all on function public.storage_has_room(text) from public, anon;
grant execute on function public.storage_has_room(text) to authenticated;

create policy vault_files_quota_insert on storage.objects
  as restrictive for insert to authenticated
  with check (bucket_id <> 'vault-files' or public.storage_has_room(name));
create policy vault_files_quota_update on storage.objects
  as restrictive for update to authenticated
  using (true)
  with check (bucket_id <> 'vault-files' or public.storage_has_room(name));

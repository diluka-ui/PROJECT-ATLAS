create table public.cloud_files (id text primary key, name text not null, size bigint not null, provider text not null);
alter table public.cloud_files enable row level security; -- no policies: only the service key can access

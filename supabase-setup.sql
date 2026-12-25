create table public.admins (user_id uuid primary key references auth.users on delete cascade);
create table public.site (id text primary key check (id in ('draft','published')), data jsonb not null default '{}', updated_at timestamptz default now());
alter table public.admins enable row level security;
alter table public.site enable row level security;
create function public.is_admin() returns boolean language sql security definer set search_path = public as $$ select exists(select 1 from admins where user_id = auth.uid()) $$;
create policy "read published" on public.site for select using (id = 'published' or is_admin());
create policy "admin insert" on public.site for insert with check (is_admin());
create policy "admin update" on public.site for update using (is_admin()) with check (is_admin());
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('photos','photos',true,8388608,array['image/jpeg','image/png','image/webp']);
create policy "admin upload" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and public.is_admin());
create policy "admin list" on storage.objects for select to authenticated using (bucket_id = 'photos' and public.is_admin());
-- After adding a user under Authentication > Users:
-- insert into public.admins select id from auth.users where email = 'CLIENT_EMAIL';

-- 2944KNIGHT LTD content management: sponsors, team, media and role-safe publishing.
-- Run after 001_initial_schema.sql in the Supabase SQL Editor.
create or replace function public.has_content_admin_access()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('ceo','admin')
  );
$$;
revoke all on function public.has_content_admin_access() from public;
grant execute on function public.has_content_admin_access() to authenticated;

create table if not exists public.sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);
alter table public.profiles alter column role set default 'staff';
alter table public.sponsors add column if not exists logo_url text;
alter table public.sponsors add column if not exists website_url text;
alter table public.sponsors add column if not exists description text;
alter table public.sponsors add column if not exists published boolean not null default false;
alter table public.sponsors add column if not exists created_by uuid references auth.users(id);
alter table public.sponsors add column if not exists created_at timestamptz not null default now();

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  position text not null,
  department text,
  bio text,
  photo_url text,
  published boolean not null default false,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.projects add column if not exists poster_url text;
alter table public.company_updates add column if not exists image_url text;

alter table public.sponsors enable row level security;
alter table public.team_members enable row level security;

-- Drop older broad policies before installing role-checked rules.
drop policy if exists "Read published sponsors" on public.sponsors;
drop policy if exists "Manage sponsors" on public.sponsors;
drop policy if exists "Public read sponsors" on public.sponsors;
drop policy if exists "Sponsor public read" on public.sponsors;
create policy "Public read published sponsors" on public.sponsors for select using (published = true or public.has_content_admin_access());
create policy "Admins manage sponsors" on public.sponsors for all to authenticated using (public.has_content_admin_access()) with check (public.has_content_admin_access());

create policy "Public read published team" on public.team_members for select using (published = true or public.has_content_admin_access());
create policy "Admins manage team" on public.team_members for all to authenticated using (public.has_content_admin_access()) with check (public.has_content_admin_access());

drop policy if exists "Read published updates" on public.company_updates;
create policy "Public read published updates" on public.company_updates for select using (published = true or public.has_content_admin_access());
create policy "Admins manage updates" on public.company_updates for all to authenticated using (public.has_content_admin_access()) with check (public.has_content_admin_access());

drop policy if exists "Read published projects" on public.projects;
create policy "Public read published projects" on public.projects for select using (published = true or public.has_content_admin_access());
create policy "Admins manage projects" on public.projects for all to authenticated using (public.has_content_admin_access()) with check (public.has_content_admin_access());

drop policy if exists "Authenticated read opportunities" on public.opportunities;
create policy "Admins manage opportunities" on public.opportunities for all to authenticated using (public.has_content_admin_access()) with check (public.has_content_admin_access());

drop policy if exists "Authenticated read tasks" on public.team_tasks;
create policy "Admins manage tasks" on public.team_tasks for all to authenticated using (public.has_content_admin_access()) with check (public.has_content_admin_access());

-- Public images are readable on the public site; only CEO/admin accounts can upload or change them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('company-public','company-public',true,10485760,array['image/jpeg','image/png','image/webp','image/svg+xml'])
on conflict (id) do update set public = true, file_size_limit = 10485760, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read company images" on storage.objects;
drop policy if exists "Admins upload company images" on storage.objects;
drop policy if exists "Admins update company images" on storage.objects;
drop policy if exists "Admins delete company images" on storage.objects;
create policy "Public read company images" on storage.objects for select using (bucket_id = 'company-public');
create policy "Admins upload company images" on storage.objects for insert to authenticated with check (bucket_id = 'company-public' and public.has_content_admin_access());
create policy "Admins update company images" on storage.objects for update to authenticated using (bucket_id = 'company-public' and public.has_content_admin_access()) with check (bucket_id = 'company-public' and public.has_content_admin_access());
create policy "Admins delete company images" on storage.objects for delete to authenticated using (bucket_id = 'company-public' and public.has_content_admin_access());

-- Create a basic profile for new authenticated users. New accounts are staff by default.
create or replace function public.handle_new_company_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), 'staff')
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_company_profile on auth.users;
create trigger on_auth_user_created_company_profile
after insert on auth.users for each row execute procedure public.handle_new_company_user();

-- IMPORTANT: create the CEO account in Supabase Auth first, then run this statement
-- with that account's real UUID (replace the placeholder). Do not expose a service-role key.
-- update public.profiles set role = 'ceo', full_name = 'Company CEO' where id = 'REAL-AUTH-USER-UUID';

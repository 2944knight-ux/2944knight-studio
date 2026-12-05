-- 2944KNIGHT LTD: initial private workspace schema.
-- Run in Supabase SQL Editor after reviewing the policies.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'member' check (role in ('ceo','admin','staff')),
  created_at timestamptz not null default now()
);

create table if not exists public.company_updates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text,
  body text,
  published boolean not null default false,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'film',
  status text not null default 'development',
  summary text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  organization text,
  deadline date,
  source_url text,
  status text not null default 'new',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.team_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  assigned_to uuid references auth.users(id),
  status text not null default 'todo' check (status in ('todo','in_progress','done')),
  due_date date,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.company_updates enable row level security;
alter table public.projects enable row level security;
alter table public.opportunities enable row level security;
alter table public.team_tasks enable row level security;

-- Users can read and update only their own profile.
create policy "Users read own profile" on public.profiles
for select to authenticated using (auth.uid() = id);
create policy "Users update own profile" on public.profiles
for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Published updates and projects are public; private drafts require sign-in.
create policy "Read published updates" on public.company_updates
for select using (published = true or auth.uid() = created_by);
create policy "Read published projects" on public.projects
for select using (true);

-- Private operational tables are restricted to authenticated users.
create policy "Authenticated read opportunities" on public.opportunities
for select to authenticated using (true);
create policy "Authenticated read tasks" on public.team_tasks
for select to authenticated using (auth.uid() = assigned_to);

-- NOTE: Add admin/CEO write policies only after creating and verifying the
-- trusted role-assignment process. Never allow a user to set their own role.

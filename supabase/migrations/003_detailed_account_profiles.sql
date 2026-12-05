-- Add detailed company account registration fields.
alter table public.profiles
  add column if not exists phone text,
  add column if not exists country text,
  add column if not exists department text,
  add column if not exists position text;

create or replace function public.handle_new_company_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, country, department, position, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name',''),
    nullif(new.raw_user_meta_data->>'phone',''),
    nullif(new.raw_user_meta_data->>'country',''),
    nullif(new.raw_user_meta_data->>'department',''),
    nullif(new.raw_user_meta_data->>'position',''),
    'staff'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_company_user() from public, anon, authenticated;

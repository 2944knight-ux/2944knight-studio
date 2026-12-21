-- Protect company roles and publish only explicitly approved team profiles.
drop policy if exists "Employees update own basic profile" on public.profiles;

create or replace view public.public_team_profiles
with (security_invoker = true)
as
select
  id,
  full_name,
  coalesce(nullif(btrim(department), ''), 'Team member') as role,
  department,
  position,
  photo_url as avatar_url,
  case
    when department is null or btrim(department) = '' then array[]::text[]
    else array[department]::text[]
  end as profile_roles,
  bio
from public.team_members
where published = true;

grant select on public.team_members to anon, authenticated;
grant select on public.public_team_profiles to anon, authenticated;

-- Make the public team read policy safe for a security-invoker view.
drop policy if exists "Public read published team" on public.team_members;
create policy "Public read published team"
on public.team_members
for select
to anon, authenticated
using (published = true);

-- Department workspace permissions and employee report resubmission.
create policy "department managers review own department reports"
on public.department_reports for update to authenticated
using (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.department=department_reports.department and p.profile_roles @> array['department_manager']::text[]))
with check (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.department=department_reports.department and p.profile_roles @> array['department_manager']::text[]) and status in ('manager_verified','changes_requested'));

create policy "CEO manages department report decisions"
on public.department_reports for update to authenticated
using (private.is_company_ceo()) with check (private.is_company_ceo());

create policy "department managers read their department tasks"
on public.team_tasks for select to authenticated
using (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.profile_roles @> array['department_manager']::text[] and p.department=case team_tasks.department
when 'Film Production' then 'Film Production & Development'
when 'Finance and Funding' then 'Finance & Accounting'
when 'Marketing and PR' then 'Marketing & Communications'
when 'Sponsorship and Partnerships' then 'Partnerships & Funding'
when 'Distribution and Film Festivals' then 'Distribution & Sales'
when 'Research and Opportunities' then 'Research & Business Development'
when 'Legal and Administration' then 'Technology & Administration'
else team_tasks.department end));

create policy "employees resubmit their own returned department reports"
on public.department_reports for update to authenticated
using (employee_id=(select auth.uid()) and status='changes_requested' and exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.department=department_reports.department))
with check (employee_id=(select auth.uid()) and status='submitted' and exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.department=department_reports.department));

create policy "department managers read their team profiles"
on public.profiles for select to authenticated
using (exists (select 1 from public.profiles manager where manager.id=(select auth.uid()) and manager.profile_roles @> array['department_manager']::text[] and manager.department=profiles.department));

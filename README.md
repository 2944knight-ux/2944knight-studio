# 2944KNIGHT LTD — Company Website

A React + Vite public company website with a cinematic 3D hero scene, Supabase authentication, role-controlled content management and an installable-web-app foundation.

## Features in this build
- Public pages for company work, sponsors, departments, team profiles, services and contact information.
- Cinematic 3D hero scene using React Three Fiber.
- Private sign-in and content workspace.
- CEO and authorized administrators can manage company content, projects, sponsors and team profiles.
- Image uploads use the Supabase Storage bucket `company-public`.
- Public visitors see only published records.

## Setup

1. Create or open the Supabase project.
2. In Supabase **SQL Editor**, run these files in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_content_management.sql`
3. Create the CEO account in Supabase Authentication.
4. Promote that account to CEO by running this SQL after replacing the email:
   ```sql
   insert into public.profiles (id, full_name, role)
   select id, coalesce(raw_user_meta_data->>'full_name', 'Company CEO'), 'ceo'
   from auth.users
   where email = 'CEO_EMAIL'
   on conflict (id) do update set role = 'ceo';
   ```
5. Promote each authorized content manager to admin using the same pattern with their email and role `'admin'`. Do not give admin access to people who should not publish company content.
6. Copy `.env.example` to `.env.local` and set:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY` (or Supabase publishable key)
7. Install and run:
   ```bash
   npm install
   npm run dev
   ```

## Deployment
Deploy the repository to a Vite-compatible host. Add the same two public Supabase environment variables in the host's project settings, then build with `npm run build`.

## Security notes
- Never put a Supabase service-role/secret key in frontend code, GitHub, or a `VITE_*` variable.
- New accounts are created as `staff`; only a trusted owner should promote accounts to `ceo` or `admin`.
- Row Level Security protects draft and management operations. The public Storage bucket is intended only for approved public-facing images; do not upload confidential company documents there.
- The current dashboard provides content publishing. It is not yet an AI agent or full finance/operations system.

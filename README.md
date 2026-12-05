# 2944KNIGHT LTD platform

A React + Vite company website and private team workspace foundation.

## Stack
- React and Vite
- Supabase Auth and Postgres
- GitHub for source control
- Progressive Web App manifest

## Local setup
1. Install Node.js 20 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add the Supabase Project URL and publishable/anon key to `.env.local`.
5. Run `npm run dev`.

Never expose a Supabase service-role or secret key in browser code or GitHub.

## Supabase
Review and run `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor. The CEO/admin role assignment and write policies must be configured securely before enabling private administration.

## Current stage
This commit establishes the public landing page, mobile layout, sign-in shell, PWA manifest and first database schema. The full CEO workspace, role management, admin policies, AI services and content management are subsequent build stages.

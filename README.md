# Mini CRM 001

A lightweight Czech-language CRM for public service inquiries and internal customer follow-up.

## Stack
- Next.js 15 / React 19 / TypeScript
- Supabase Postgres, Auth and Row Level Security
- Vercel deployment

## Features
- Public inquiry form with server-side validation through a PostgreSQL RPC function.
- Customer deduplication by normalized email.
- Admin sign-in with Supabase Auth.
- Admin role is assigned by a database trigger only to `kristianstipak@gmail.com`.
- RLS-protected customer and inquiry records.
- Dashboard KPIs, latest five inquiries, status pipeline, search, CSV export, customer editing and confirmed deletion.
- Responsive layout.

## Architecture
The browser submits public inquiries only through `submit_inquiry()`, a SECURITY DEFINER database function with a fixed search_path and input validation. Anonymous clients do not receive direct table read/write permissions. Authenticated dashboard access is gated by `is_admin()`; Postgres RLS policies enforce admin-only access independently of the UI.

## Setup
1. Create a Supabase project and apply `supabase/migrations/202611260001_initial_crm.sql`.
2. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (a Supabase publishable key is also accepted)
3. In Supabase Auth, invite or create `kristianstipak@gmail.com` and set a secure password. The auth trigger assigns the admin role to this exact email.
4. Install and run:
   ```bash
   npm install
   npm run dev
   ```
5. Deploy to Vercel and configure the same two environment variables for Production, Preview and Development.

## Database migration
The migrations are stored in `supabase/migrations/`. Apply them in filename order. The first creates the tables, enum, indexes, trigger, RPC functions and RLS policies. The follow-up hardens public inquiry submission: anonymous users can call only the submission RPC, and an existing customer's saved contact details are not overwritten by a public form submission. Do not expose a service-role key in the browser or repository.

## Known limitations
- Email notifications, AI-assisted replies and webhook automation are not included.
- Customer edits currently use simple browser prompts; a dedicated edit modal would be a good next iteration.
- No automated end-to-end test suite is included yet.
- The admin account must be invited/created in Supabase Auth before first login.

## Verification
Database migrations were applied successfully in the connected Supabase project. The administrator account was created and confirmed. The public homepage and administrator sign-in/dashboard were manually checked by the project owner. Do not claim automated end-to-end coverage; no E2E suite is included.

## Delivery notes
Do not claim unperformed testing or invent development hours. Record actual time spent separately.

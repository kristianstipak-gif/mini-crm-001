# Mini CRM 001

A lightweight Czech-language CRM for public service inquiries and internal customer follow-up.

## Stack
- Next.js 15 / React 19 / TypeScript
- Supabase Postgres, Auth and Row Level Security
- Vercel deployment

## Features
- Public inquiry form with server-side validation through a PostgreSQL RPC function.
- Cloudflare Turnstile with server-side Siteverify validation performed by Postgres; tokens are single-use and expire after five minutes.
- Database-backed rate limit: maximum 3 accepted submissions per normalized email in a 15-minute window (stores a SHA-256 email hash only).
- Daily Supabase Cron retention job: deletes unclosed inquiries 12 months after the last communication recorded by an admin; if no contact is recorded, the clock starts at inquiry creation.
- Cloudflare Turnstile with server-side Siteverify validation performed by Postgres; tokens are single-use and expire after five minutes.
- Database-backed rate limit: maximum 3 accepted submissions per normalized email in a 15-minute window (stores a SHA-256 email hash only).
- Daily Supabase Cron retention job: deletes unclosed inquiries 12 months after the last communication recorded by an admin; if no contact is recorded, the clock starts at inquiry creation.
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
The migrations are stored in `supabase/migrations/`. Apply them in filename order. Before applying `202611260003_turnstile_rate_limit_and_retention.sql` on a fresh project, create the Cloudflare Turnstile secret in Supabase Vault using `vault.create_secret('<secret>', 'mini_crm_turnstile_secret', 'Cloudflare Turnstile server-side Siteverify secret for Mini CRM 001')`. Never commit the secret to GitHub. The third migration enables the `http` and `pg_cron` extensions, verifies Turnstile tokens server-to-server, adds email-based throttling and schedules daily retention cleanup. Do not expose a service-role key in the browser or repository.

## Known limitations
- Email notifications, AI-assisted replies and webhook automation are not included.
- Customer edits currently use simple browser prompts; a dedicated edit modal would be a good next iteration.
- No automated end-to-end test suite is included yet.
- The admin account must be invited/created in Supabase Auth before first login.

## Verification
Database migrations were applied successfully in the connected Supabase project. The administrator account was created and confirmed. The public homepage and administrator sign-in/dashboard were manually checked by the project owner. Do not claim automated end-to-end coverage; no E2E suite is included.

## Delivery notes
Do not claim unperformed testing or invent development hours. Record actual time spent separately.


## Privacy, legal information and cookies
- Public pages: /ochrana-osobnich-udaju, /cookies and /podminky.
- The form links to the privacy notice and no longer describes inquiry processing as consent.
- A lightweight privacy notice is shown on first visit. The current implementation intentionally includes no analytics or marketing trackers; the notice describes only necessary browser storage used for admin authentication and remembering the notice.
- Google Fonts are no longer loaded from a third-party runtime URL; system font stacks are used.
- Internal GDPR preparation documents: docs/LEGAL-SETUP-CHECKLIST.md and docs/RECORD-OF-PROCESSING.md.

**Important before real customer data is entered:** the controller still needs to provide a working contact email, verify the actual cookie/storage inventory after deployment, review Supabase, Vercel and Cloudflare data-processing terms/subprocessors and transfer safeguards, and validate the retention policy. Turnstile, email-based throttling and automated deletion are implemented but still require a successful end-to-end production test. The retention clock starts from the admin's recorded contact date; if no contact is recorded, from inquiry creation. The application does not send data-subject request notifications. These documents are implementation drafts, not legal advice or a certification of GDPR compliance.

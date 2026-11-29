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
- Daily Supabase Cron retention job: deletes eligible unclosed inquiries after 12 months from last recorded contact (or creation if no contact is logged); accepted/completed records and contract/accounting documents are deliberately not auto-deleted; follow the controller-approved retention approach and applicable statutory periods by document category.
- Customer deduplication by normalized email.
- Admin sign-in with Supabase Auth.
- The initial administrator trigger assigns the admin role to `kristianstipak@gmail.com`. Additional administrators, including the production account `huklukas@seznam.cz`, must be granted the `admin` role explicitly by an authorized operator in the database; never rely on the trigger for additional accounts.
- RLS-protected customer and inquiry records.
- Dashboard KPIs, latest five inquiries, status pipeline, search, CSV export, customer editing and confirmed deletion.
- Responsive layout.

## Architecture
The browser submits public inquiries only through `submit_inquiry()`, a SECURITY DEFINER database function with a fixed search_path and input validation. Anonymous clients do not receive direct table read/write permissions. Authenticated dashboard access is gated by `is_admin()`; Postgres RLS policies enforce admin-only access independently of the UI.

## Setup
1. For a new environment, do not blindly replay the current production migration folder: first follow `docs/MIGRATION-STATE.md` and reconcile the bootstrap files with the authoritative Supabase migration history. Never run `supabase db push` against production until this reconciliation is complete.
2. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (a Supabase publishable key is also accepted)
3. For a fresh environment, create the initial owner account `kristianstipak@gmail.com`; the trigger assigns that account the admin role. Create additional administrator accounts individually and grant their role explicitly after verifying the exact Auth user. Do not share administrator credentials.
4. Install and run:
   ```bash
   npm install
   npm run dev
   ```
5. Deploy to Vercel and configure the same two environment variables for Production, Preview and Development.

## Database migration
The migrations are stored in `supabase/migrations/`. Apply them in filename order. Before applying the Turnstile/rate-limit/retention migration on a fresh project, create the Cloudflare Turnstile secret in Supabase Vault using `vault.create_secret('<secret>', 'mini_crm_turnstile_secret', 'Cloudflare Turnstile server-side Siteverify secret for Mini CRM 001')`. Never commit the secret to GitHub. That migration enables the `http` and `pg_cron` extensions, verifies Turnstile tokens server-to-server, adds email-based throttling and schedules daily retention cleanup. Do not expose a service-role key in the browser or repository.

## Known limitations
- Email notifications, AI-assisted replies and webhook automation are not included.
- Customer edits currently use simple browser prompts; a dedicated edit modal would be a good next iteration.
- No automated end-to-end test suite is included yet.
- A daily/manual database backup workflow is provided in `.github/workflows/supabase-backup.yml`; it remains inactive until the repository secret `SUPABASE_DB_URL` is configured. GitHub artifacts are retained for 30 days and do not include Supabase Storage objects.
- For a fresh deployment only: create/invite the administrator in Supabase Auth before first login; the current production administrator already exists and has been verified by the owner.

## Verification
Database migrations were applied successfully in the connected Supabase project. The administrator account was created and the project owner confirmed that admin sign-in and the admin interface work. The public homepage and public legal pages were smoke-tested. An invalid Turnstile token was rejected without creating a record. A real human Turnstile pass and end-to-end public inquiry submission have not yet been confirmed. Do not claim automated end-to-end coverage; no E2E suite is included.

## Delivery notes
Do not claim unperformed testing or invent development hours. Record actual time spent separately.


## Privacy, legal information and cookies
- Public pages: /ochrana-osobnich-udaju, /cookies and /podminky.
- The form links to the privacy notice and no longer describes inquiry processing as consent.
- A lightweight privacy notice is shown on first visit. The current implementation intentionally includes no analytics or marketing trackers; the notice describes only necessary browser storage used for admin authentication and remembering the notice.
- Google Fonts are no longer loaded from a third-party runtime URL; system font stacks are used.
- Internal GDPR preparation documents: docs/LEGAL-SETUP-CHECKLIST.md and docs/RECORD-OF-PROCESSING.md.
- Backup and restore instructions: docs/BACKUP-RESTORE.md.
- Production migration history and reconciliation warning: docs/MIGRATION-STATE.md.

**Handover status (26 Nov 2026):** the controller, Lukáš Huk, has confirmed approval of the legal pages, public contact email and current retention approach, as relayed by the project owner. Accepted/completed inquiries and contract/accounting records are deliberately not auto-deleted; apply the legally required retention period according to document category. Remaining technical handover actions: configure and verify the first database backup, enable administrator MFA, complete one real Turnstile inquiry test, archive provider DPAs, and finish the cookie/storage audit. The retention clock for eligible unclosed inquiries starts from the admin's recorded contact date, or from inquiry creation if no contact is recorded. The application does not send data-subject request notifications. These implementation documents are not legal advice or a certification of GDPR compliance.


## Automatizace a provozní monitoring
- CI workflow `.github/workflows/ci.yml`: při každém push/PR do `main` spouští ESLint a produkční build. Používá pouze placeholder veřejných proměnných a nepřipojuje se k produkční databázi.
- Denní monitor `.github/workflows/site-monitor.yml`: kontroluje dostupnost homepage a tří veřejných právních stránek.
- Dependabot `.github/dependabot.yml`: každý týden navrhuje aktualizace npm balíčků a GitHub Actions přes pull requesty; nic automaticky neslučuje.
- Přehled triggerů, omezení a ručních kroků: [docs/AUTOMATIZACE.md](docs/AUTOMATIZACE.md).
- Zálohování zůstává podmíněno nastavením secretu `SUPABASE_DB_URL` a prvním úspěšným během.

- Bootstrap npm lockfile: při změně `package.json` připraví větev s `package-lock.json`; PR #11 byl vytvořen a čeká na kontrolu.

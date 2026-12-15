# Project memory

## Product intent & audience

- Marketing site for **BuildSetGrow**, with a Business Growth Assessment feature (frontend, scoring engine, and rule-based recommendations already built — maintained via GitHub).
- Visitor actions: submit contact/inquiry form; complete growth assessment.

## Brand personality & voice

- Clear, practical, reassuring; emphasizes security, privacy, and reliability.
- Plain-language, action-oriented explanations.

## Visual design & UX direction

- Contact form captures: name, email, company, website, role, message, selected service, plus timestamp; shows a thank-you message on success.
- Assessment frontend is intentionally out of scope; do not modify or redesign it.

## Decisions, constraints & rationale

- **Stack & hosting:** Vite + React; Supabase (native project). Live at `https://buildsetgrow.com` via Bolt hosting (Netlify config: build `npm run build`, publish `dist`).
- **Identities (confirmed by read-only inspection):** DB project ref `mzbsvfmzlxouzrwgaleo` (matches `.env` `VITE_SUPABASE_URL`; an older `0ec90b57…` ref no longer applies). Bolt edge-function hosting project identifier `73071816` (in `supabase/functions-deploy-state.json`). PostgreSQL **17.12**.
- `contact_submissions` table: visitors insert only (INSERT-only RLS policy for anon/authenticated); submissions viewed in Supabase dashboard. No email notifications currently.
- **Assessment infrastructure (bounded scope):**
  - Applied migrations: `20261120081124_create_contact_submissions.sql`, `20261215192317_create_assessment_infrastructure.sql`. Version `20261216000000` does **not** exist in the database.
  - Tables: `assessment_responses` (uuid PK, timestamps, version, JSONB responses/results/recommendations, generation_status, is_sample, unique idempotency_key), `assessment_ai_usage` (FK, model, tokens, reserved/actual cost, request_status), `assessment_ai_config` (singleton, CHECK id=1: ai_enabled=false, gpt-4o-mini, $1/day and $10/month caps, 1024 max output tokens).
  - All three: RLS enabled, **no policies**, all grants revoked for anon/authenticated; `service_role` only (responses: SELECT/INSERT/UPDATE; usage: SELECT/INSERT; config: SELECT/UPDATE). Access only via service-role edge function; verified live.
  - Unused indexes (expected, no traffic yet): `idx_assessment_responses_idempotency`, `idx_assessment_ai_usage_assessment`.
- **Edge function:** `generate-assessment-recommendations` — ACTIVE, function ID `23f9b656-4497-47d5-8011-3561a742166e`, `verify_jwt = false` (site has no auth); deployed source matches workspace (deploy-state hash, `hasChanged: false`). Connectivity-verification build only: returns fixed non-sensitive mock data, no OpenAI calls; checks `OPENAI_API_KEY` existence server-side only. Frontend invokes via fetch to Supabase functions endpoint with anon key Bearer.
- **Secrets:** `OPENAI_API_KEY` present in edge-function secrets (value never displayed); Supabase-managed secrets also present.
- **Scheduled jobs / backups:** `pg_cron` and `pg_net` available but not installed; no scheduled jobs. Standard Supabase platform backups apply; no custom PITR configured. Note free-tier auto-pause after a week of low activity.
- **Deployment process (confirmed):** Bolt applies migrations itself; `supabase/migrations` files are a record only (replayed on project duplication), not CI. GitHub pushes do not auto-deploy edge functions — an explicit Bolt deploy step (all changed functions at once) is required. Supabase CLI is not a supported route. GitHub merges therefore still need a Bolt deploy to go live.
- Infrastructure files exist only in workspace/deployed Supabase, not synced to GitHub (user pushes from their side). Existing files must not be regenerated, modified, redeployed, or reapplied; no OpenAI invocation.
- Working style: strictly bounded scopes with explicit do-not lists; concise reports (deliverables, policies, endpoints, sync status, test results, blockers).

## Open questions & assumptions

- Email notifications for new contact submissions are a likely future request.
- Admin/CRM workflow for handling submissions is undefined.
- Real AI recommendation logic (prompts, OpenAI integration, cost accounting against usage table, spending-limit enforcement) is deferred to separate GitHub engineering; `ai_enabled` must be flipped true before live calls.
- Purpose of the referenced-but-nonexistent `20261216000000` migration is unclear — possibly a planned/expected migration that was never created.
- Assumed the contact form is the only other data-entry surface needing DB access.
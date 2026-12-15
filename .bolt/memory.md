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

- **Database provider:** Supabase (native project). Stack: **Vite + React**.
- `contact_submissions` table: visitors insert only; no read/update/delete via site; submissions viewed in Supabase dashboard. No email notifications currently.
- **Assessment infrastructure (bounded scope):**
  - Migration: `supabase/migrations/20261215192317_create_assessment_infrastructure.sql` (name: `create_assessment_infrastructure`).
  - Tables: `assessment_responses` (uuid PK, timestamps, version, JSONB responses/results/recommendations, generation_status, is_sample, unique idempotency_key), `assessment_ai_usage` (FK to responses, model, tokens, reserved/actual cost, request_status), `assessment_ai_config` (singleton, CHECK id=1: ai_enabled=false, gpt-4o-mini, $1/day and $10/month caps, 1024 max output tokens).
  - RLS enabled on all three; all grants/policies revoked for anon/authenticated — access only via service-role edge function. Verified live (401 on browser-key requests).
- **Edge function:** `supabase/functions/generate-assessment-recommendations/index.ts` — connectivity-verification build only; returns fixed non-sensitive mock data, no OpenAI calls. Checks OPENAI_API_KEY existence server-side (never exposes value). Reads config row for status. Test passed (200, mock mode, DB connected).
  - Registered in `supabase/config.toml` as `[functions.generate-assessment-recommendations]` with `verify_jwt = false` (site has no auth).
  - Frontend should invoke via fetch to the Supabase functions endpoint with anon key as Bearer; frontend was not modified per scope.
- **Deployment constraints (confirmed against Bolt docs):** Bolt applies migrations itself (MCP tool); `supabase/migrations` files are a record only — CLI/GitHub do not apply them (they replay on project duplication). Edge functions: GitHub push does not auto-deploy; changes in the connected repo require asking Bolt to deploy (all changed functions at once). Supabase CLI is not a supported deployment route here. Implication for upcoming GitHub engineering: merges can land on GitHub, but a Bolt deploy step is still needed to go live.
- Infrastructure files exist only in the workspace/deployed Supabase — not synced to GitHub; user pushes from their side. Existing files must not be regenerated, modified, redeployed, or reapplied; no OpenAI invocation.
- Working style: strictly bounded scopes with explicit do-not lists; concise reports (deliverables, policies, endpoints, sync status, test results, blockers).

## Open questions & assumptions

- Email notifications for new contact submissions are a likely future request.
- Admin/CRM workflow for handling submissions is undefined.
- Real AI recommendation logic (prompts, OpenAI integration, cost accounting against usage table, spending-limit enforcement) is deferred to separate GitHub engineering; `ai_enabled` must be flipped true before live calls.
- Assumed the contact form is the only other data-entry surface needing DB access.
# Project memory

## Product intent & audience

- Marketing site for **BuildSetGrow**, with a Business Growth Assessment feature (frontend, scoring engine, and rule-based recommendations already built — maintained via GitHub).
- Visitor actions: submit contact/inquiry form; complete growth assessment.

## Brand personality & voice

- Clear, practical, reassuring; emphasizes security, privacy, and reliability.
- Plain-language, action-oriented explanations.

## Visual design & UX direction

- Contact form captures: name, email, company, website, role, message, selected service, plus timestamp; shows a thank-you message on success.
- Assessment frontend exists and is intentionally out of scope for AI/infrastructure changes; do not modify or redesign it.

## Decisions, constraints & rationale

- **Database provider:** Supabase (native project).
- `contact_submissions` table: visitors insert only; no read/update/delete via site; submissions viewed in Supabase dashboard. Replaced a third-party form service for reliability. No email notifications currently.
- **Assessment infrastructure (bounded scope):**
  - Tables: `assessment_responses` (uuid, timestamps, version, JSONB responses/results/recommendations, generation_status, is_sample, unique idempotency_key), `assessment_ai_usage` (FK to responses, model, tokens, reserved/actual cost, status, timestamps), `assessment_ai_config` (singleton: ai_enabled=false, model gpt-4o-mini, $1 daily / $10 monthly spend caps, 1024 max output tokens).
  - Migration: `create_assessment_infrastructure`.
  - RLS enabled with zero anon/authenticated grants or policies — anonymous users have no direct table access; service-role (server functions) only. Verified live (401 on browser-key requests).
- **Edge function:** `generate-assessment-recommendations` (source: `supabase/functions/generate-assessment-recommendations/index.ts`, registered in `supabase/config.toml`, `verify_jwt = false` since site has no auth). Verifies `OPENAI_API_KEY` secret exists server-side without exposing it; returns fixed non-sensitive mock response; no OpenAI calls. Connectivity test passed (200, mock mode, DB connected).
- Frontend should invoke the function via fetch to the Supabase functions endpoint with anon key as Bearer; frontend was not modified per scope.
- Stack: **Vite + React**; build verified after changes.
- These new files exist only in the workspace/deployed Supabase — not synced to GitHub; user pushes from their side.
- Working style: user requests strictly bounded scopes with explicit do-not lists; expects concise reports (deliverables, policies, endpoints, sync status, test results, blockers).

## Open questions & assumptions

- Email notifications for new contact submissions are a likely future request.
- Admin/CRM workflow for handling submissions is undefined.
- Real AI recommendation logic (prompts, OpenAI integration) is deferred to separate GitHub engineering; config row must be flipped (ai_enabled=true) before live calls.
- Assumed the contact form is the only other data-entry surface needing DB access.
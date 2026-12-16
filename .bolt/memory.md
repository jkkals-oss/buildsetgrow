# Project memory

## Product intent & audience

- Marketing site for **BuildSetGrow** with a Business Growth Assessment feature (frontend, scoring engine, rule-based recommendations) maintained via GitHub (`jkkals-oss/buildsetgrow`).
- Visitor actions: submit contact/inquiry form; complete growth assessment; view AI-generated personalized recommendations and download a PDF report.
- Current phase: RC3 intelligence qualification — goal is to review one actual AI-generated assessment and the customer-facing report before launch.

## Brand personality & voice

- Clear, practical, reassuring; emphasizes security, privacy, and reliability.
- Plain-language, action-oriented explanations.

## Visual design & UX direction

- Contact form captures: name, email, company, website, role, message, selected service, plus timestamp; shows a thank-you message on success.
- Assessment frontend (components: `AssessmentIntelligence`, `AssessmentReportDownload`, `assessmentReportPresentation.mjs`, `assessmentPdf.mjs`, `assessment.css`) is accepted and frozen — never redesign or rebuild it.
- Assessment page mounted at `/assessment` in private preview; report view and PDF downloads must be repeatable without additional inference.

## Decisions, constraints & rationale

- **Database provider:** Supabase (native project). Stack: **Vite + React**.
- `contact_submissions` table: visitors insert only; no read/update/delete via site; viewed in Supabase dashboard. No email notifications currently.
- **Assessment infrastructure (bounded scope):**
  - Migration: `supabase/migrations/20261215192317_create_assessment_infrastructure.sql`.
  - Tables: `assessment_responses` (uuid PK, timestamps, version, JSONB responses/results/recommendations, generation_status, is_sample, unique idempotency_key), `assessment_ai_usage` (FK to responses, model, tokens, reserved/actual cost, request_status), `assessment_ai_config` (singleton CHECK id=1: `ai_enabled=false`, gpt-4o-mini, $1/day and $10/month caps, 1024 max output tokens).
  - RLS enabled on all three; grants/policies revoked for anon/authenticated — access only via service-role edge function (verified: 401 on browser-key requests).
- **RC3 integration (from authoritative commit `45601d3c28dfdcca5a6df2055ab7853f7d84a346`, branch `engineering/rc3-iq06-native`):**
  - 12 frozen files under `shared/intelligence/v0.1.3/` and `shared/assessment/v1/` verified byte-for-byte against accepted manifest digests.
  - Frozen canonical request `qualification/bsg-07/iq06-executable/first-request.json` verified (SHA-256 `015a360b…33e5`); bytes must be preserved, never reserialized.
  - Two additional authority migrations applied (after the original): create service-role-only RPC `assessment_v013` with atomic single-attempt claim, deadline/attempt-id uniqueness, rate limits, expiry reconciliation.
  - Edge function `supabase/functions/generate-assessment-recommendations/service.mjs` exists; production build of frontend passes.
- **OpenAI credential:** server-side (`OPENAI_API_KEY`) only; never exposed to browser. Frozen target model for QF-01#1: `gpt-6.3-astra`, reasoning medium, 8192 max output tokens, response storage false, ≤10 s preflight, ≤120 s inference, zero retries, one generation after explicit approval, $25 expenditure checkpoint. Note: DB config row still holds gpt-4o-mini and legacy timeouts — must be updated at authorization time.
- **Edge function registered** in `supabase/config.toml` with `verify_jwt = false` (site has no auth).
- **Deployment constraints (confirmed against Bolt docs):** Bolt applies migrations itself (MCP tool); `supabase/migrations` files are a record only. Edge functions: GitHub push does not auto-deploy; requires asking Bolt to deploy. **Material limitation discovered:** Bolt's bundler cannot follow the function's parent-path imports (`../../../shared/assessment/...`) — deploy fails; authorized path would be a bundled single-file deployment. The previously deployed mock function remains ACTIVE and unchanged (safe; no AI).
- Infrastructure files exist only in workspace/deployed Supabase — not synced to GitHub; user pushes from their side. Do not regenerate, modify, redeploy, or reapply existing infrastructure files.
- Working style: strictly bounded scopes with explicit do-not lists; concise readiness reports (deliverables, policies, endpoints, sync status, test results, blockers). No new admin interfaces, workflows, credentials, migrations, or paid resources without approval; no public deployment or merge to main.

## Open questions & assumptions

- Real AI execution (QF-01#1) blocked in this environment by the edge-function deployment limitation (parent-path imports); bundled single-file deploy proposed as resolution.
- At authorization time: flip `ai_enabled=true`, update config row (model gpt-6.3-astra, token/timeout values), deploy function, open ingress.
- Email notifications for contact submissions likely future request; admin/CRM workflow for submissions undefined.
- Assumed contact form is the only other data-entry surface needing DB access.
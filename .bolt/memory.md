# Project memory

## Product intent & audience

- Marketing site for **BuildSetGrow** with a Business Growth Assessment feature (frontend, scoring engine, rule-based recommendations) maintained via GitHub (`jkkals-oss/buildsetgrow`).
- Visitor actions: submit contact/inquiry form; complete growth assessment; view AI-generated personalized recommendations and download a PDF report.
- RC3 recovery hold. The first assignment was consumed and rejected. No retry, deployment, AI activation, migration or production change is authorized. See docs/rc3/recovery/README.md. The only staging artifact is closed to all submissions. Hosted state is reported by Bolt and requires separate verification.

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
- **Applied migrations (state preserved, none reversed):** contact submissions; `20261215192317_create_assessment_infrastructure`; authority migrations `20261216212204_apply_assessment_authority` and `20261216212219_apply_assessment_v013` (applied without prior explicit authorization; accepted as-is, no further DB mutations allowed).
- **RC3 frozen artifacts:** 12 frozen files under `shared/intelligence/v0.1.3/` and `shared/assessment/v1/` verified byte-for-byte; frozen canonical request `qualification/bsg-07/iq06-executable/first-request.json` verified (SHA-256 `015a360b…33e5`) — bytes preserved, never reserialized.
- Edge function registered in `supabase/config.toml` with `verify_jwt = false` (site has no auth).
- **Deployment constraints:** Bolt applies migrations itself (MCP tool); `supabase/migrations` files are a record only; edge functions require asking Bolt to deploy (GitHub push doesn't). Previously deployed mock production function remains ACTIVE and unchanged (safe; no AI).
- Working style: strictly bounded scopes with explicit do-not lists; concise readiness reports (deliverables, policies, endpoints, sync status, test results, blockers). No new admin interfaces, workflows, credentials, migrations, or paid resources without approval; no public deployment, public ingress, production publication, or merge to main.

## Open questions & assumptions

- Email notifications for contact submissions likely future request; admin/CRM workflow for submissions undefined.
- Assumed contact form is the only other data-entry surface needing DB access.

# Project memory

## Product intent & audience

- Marketing site for **BuildSetGrow** with a Business Growth Assessment feature (frontend, scoring engine, rule-based recommendations) maintained via GitHub (`jkkals-oss/buildsetgrow`).
- Visitor actions: submit contact/inquiry form; complete growth assessment; view AI-generated personalized recommendations and download a PDF report.
- Current phase: RC3 — bundling resolved; one actual QF-01#1 AI generation prepared and awaiting explicit authorization.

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
- **Current DB state (verified read-only):** config row disabled (`ai_enabled=false`, legacy model/timeout values — gpt-4o-mini, 1024 tokens, 15 s provider / 25 s lifetime); `assessment_v013` RPC granted to postgres + service_role only; `assessment_v012` also grants anon/authenticated but rejects unsupported versions; SECURITY DEFINER, locked search_path. Customer data unaffected (1 contact row, 0 assessment rows). Two authority migrations create the service-role-only RPC `assessment_v013` with atomic single-attempt claim, deadline/attempt-id uniqueness, rate limits, expiry reconciliation — durable single-attempt protection confirmed live.
- **Bundling blocker resolved:** self-contained single-file esbuild bundle (script `docs/rc3/build-bundle.sh` → ~96 KB artifact, zero parent-path imports). Frozen prompt blobs inlined byte-exact (digests verified before/after). Intelligence, validator, deterministic, and report logic preserved unmodified. Targeted module-loading test passed (closed ingress → 503 `SERVICE_UNAVAILABLE`; open ingress → correct CORS/400/end-to-end logic). Active production function NOT replaced; bundle awaits authorization.
- **Private server-side execution confirmed feasible:** Bolt edge functions can call OpenAI server-side; no short platform wall-clock cap — the 15 s provider timeout is app config, not platform limit; 120 s deadline achievable. Caveat: frozen QF-01#1 flow normally uses IQ-06 brokered runner (GitHub Actions) for sealed evidence, unavailable in Bolt; in-Bolt execution captures all fields (IDs, model, tokens, latency, cost) via `assessment_ai_usage` + `assessment_responses.provenance`, but not IQ-06 sealed-evidence format.
- **Authorization-ready execution plan (gated on explicit approval):** replace active function with bundle; update config row (model `gpt-6.3-astra`, 8192 tokens, provider 120 s, lifetime 150 s, `ai_enabled=true`); verify ingress; complete questionnaire at `/assessment`; single generation fires via atomic claim; report + repeatable PDF from validated v0.1.3 output with zero further inference.
- **RC3 frozen artifacts:** 12 frozen files under `shared/intelligence/v0.1.3/` and `shared/assessment/v1/` verified byte-for-byte; frozen canonical request `qualification/bsg-07/iq06-executable/first-request.json` verified (SHA-256 `015a360b…33e5`) — bytes preserved, never reserialized.
- **OpenAI credential:** server-side only (`OPENAI_API_KEY`), never exposed to browser. No inference until explicitly authorized; zero automatic retries; $25 expenditure checkpoint; one generation after authorization.
- Edge function registered in `supabase/config.toml` with `verify_jwt = false` (site has no auth).
- **Deployment constraints:** Bolt applies migrations itself (MCP tool); `supabase/migrations` files are a record only; edge functions require asking Bolt to deploy (GitHub push doesn't). Previously deployed mock production function remains ACTIVE and unchanged (safe; no AI).
- Infrastructure files exist only in workspace/deployed Supabase — not synced to GitHub; user pushes from their side. Do not regenerate, modify, redeploy, or reapply existing infrastructure files.
- Working style: strictly bounded scopes with explicit do-not lists; concise readiness reports (deliverables, policies, endpoints, sync status, test results, blockers). No new admin interfaces, workflows, credentials, migrations, or paid resources without approval; no public deployment, public ingress, production publication, or merge to main.

## Open questions & assumptions

- Sole remaining blocker for first actual assessment: Management authorization to deploy the bundle and update the config row (steps fully prepared).
- At authorization time: flip `ai_enabled=true`, update config row to `gpt-6.3-astra` with 120 s provider / 150 s lifetime, deploy bundled function, open ingress privately.
- IQ-06 sealed-evidence format not reproducible in Bolt; whether Management accepts in-Bolt evidence capture as sufficient is unresolved.
- Email notifications for contact submissions likely future request; admin/CRM workflow for submissions undefined.
- Assumed contact form is the only other data-entry surface needing DB access.
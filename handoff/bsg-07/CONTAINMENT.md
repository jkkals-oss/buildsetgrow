# Hosted containment confirmation (verified 2026-12-16, post-execution)

| Check | State | Evidence |
|---|---|---|
| AI enabled | `false` (restored) | `assessment_ai_config` id=1 |
| Production model | `gpt-4o-mini` (restored) | `assessment_ai_config` id=1 |
| Max output tokens | `1024` (restored) | `assessment_ai_config` id=1 |
| Provider deadline | `15000` ms (restored) | `assessment_ai_config` id=1 |
| Assessment lifetime | `25000` ms (restored) | `assessment_ai_config` id=1 |
| Spending caps | $1.00 daily / $10.00 monthly (unchanged) | `assessment_ai_config` id=1 |
| Public ingress | Closed — every request, including exact QF-01 replay, returns 503 `SERVICE_UNAVAILABLE` (contractVersion 0.1.2) | post-neutralization probe, 200 OK dispatch path deleted |
| Provider reachability | None — deployed entry returns the closed public service for all requests; no code path can invoke OpenAI | deployed neutralized entry |
| Qualification generations | Exactly 1 (`attempt 4d20c9a0…`, status `INVALID_OUTPUT`) | `assessment_ai_usage` (1 row) |
| Customer records | Unchanged — 1 pre-existing `contact_submissions` row | row counts |
| Assessment rows | 1 response + 1 usage + 1 rate event (all from the single authorized run) | row counts |
| Schema changes | None | migration history unchanged |
| Rate events | 1 (from the authorized generation; the containment probe created none) | `assessment_rate_events` |

## Function disposition

- The temporary qualification gate was **neutralized in place** after the run:
  the deployed entry now returns the unchanged closed public service for every
  request (`SERVICE_UNAVAILABLE`), and the gated dispatch path — including the
  OpenAI model preflight and provider call — is unreachable dead code.
- Source of the gated qualification bundle (exactly as executed) is preserved
  at `source/gated-qualification-index.ts` (SHA-256 `b928b90d…5d5358f`).
- The multi-file RC3 source (`index.ts` + `service.mjs` + build script) is
  preserved in the source patch.
- Probe used for verification sent the exact QF-01 request and received the
  closed 503; it performed no database write and no provider call.

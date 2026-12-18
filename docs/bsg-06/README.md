# BSG-06 integrated assessment candidate 1

Developer evidence for the isolated engineering branch. Production transport is inactive. The migration retains the inherited disabled AI seed. No hosted qualification or authorization to activate is implied.

## Source identity

| Source | Commit |
|---|---|
| Backend | 4058154c418057026ac8a49a53ccbc9fc723b987 |
| Frontend | 49ae5a3b89922ce3286b4a1a74cb677d1165d099 |
| Intelligence | 3bca66cfd34c2e20361b345d5905c93865ee5b23 |
| Frozen contract | a12c22d96b3b982ba8531ee58228ce197c4f6e9a |
| Independent evidence and references | ef4108f5d4b5c1cb658dc0b929ad36385a813260 |
| Uncorrected assembly | d71f4a3b94f444f747cfd84ea0468205ca1677bb |
| Corrected source and executable harness | 3e25ae9479f42fa0f1c8745df856170bf0f483aa |

The first four commits are ancestors. Independent evidence remains on the qualification branch. No qualification register changes. Git comparisons verified the frozen contract blob 6276ba54102413576bb9a658eb5532140ad25342 and the seven-file intelligence tree 2280ff9eaa3b50316040e2af0153c233da6bb18e. Backend and frontend share identical production blobs for contracts (ac0b0f608602d345289c28c7d46553aa913986c9), deterministic calculations (2e4297305d2c4c8e8a19f437f365833761062761) and registry (07b77b58a42ae5d4afa9942a6f15202fc13a88a9).

The original shared baseline comparison initially failed after assembly because it read removed inline functions from the current frontend. Its test reference now uses the original section from blob 450840288305a7c031a3872dd4d3fbb6e046dec9, from const industries to the AssessmentPage export. The oracle comparison uses unchanged BSG-05 reference modules, synthetic-assessments.json and the cases from continuation/reproduce-isolated.mjs lines 21–34 at the independent commit.

## Execution

Node 24.22.3, Deno 2.9.9, Vite 8.3.2, local PostgreSQL 19.0 (embedded package 19.0.0-beta.20), pg 8.23.1, Debian Chromium 156.0.8078.79, playwright-core 1.66.0 and axe-core 4.14.1. All data and provider responses were synthetic. No live processor or managed database was used.

| Check | Observed |
|---|---|
| Shared regression | 9/9 |
| Intelligence mechanical | 51/51 |
| Frontend lifecycle | 10/10 including cross-context digest rejection |
| QUAL-CAL-01 | 10 valid vectors, 15 invalid vectors, 13 synthetic fixtures and all 4,096 pressure combinations passed |
| Deno handler | 16/16 including five cumulative deadline cases |
| Deno entry type check and service lint | Passed |
| QUAL-BE-01 real-time test | Stream at 3 ms, claim at 3,524 ms, provider at 7,530 ms, finalization at 21,538 ms, generic 503 at 25,006 ms |
| Native authority | Passed. 16 concurrent service_role calls yielded one claim. Each of anon and authenticated received SQLSTATE 42501 on 14 operations including both RPCs and reads, inserts and deletes across four tables |
| Integrated handler and PostgreSQL | Passed including QUAL-BE-02, in-flight recovery, accounting and expiry |
| Production and loopback fixture builds | Passed |

Time measurements are elapsed handler time, subject to event-loop scheduling. ASSESSMENT_OVERALL_MS can shorten the default 25,000 ms. The request clock includes streaming, persistence, provider execution and finalization. A timeout aborts outstanding I/O and suppresses further stages. A 503 never asserts the write failed. Use recovery with the same request. Server-side generation lifetime and terminal fencing remain separate. A legacy digest match cannot prove request equality. Submit returns 409 IDEMPOTENCY_CONFLICT and recover returns 404 RECOVERY_UNAVAILABLE. Tests compare exact error envelopes without legacy content.

## Network and experience findings

[Before](before/) and [after](after/) contain screenshots and per-viewport JSON. The harness records checks as they finish. Network evidence contains only phase, origin, resource type, method, component, class and interception outcome. No request content, URL parameters, credentials or headers are saved.

The original BSG-05 journey reproduced eight blocked attempts per viewport. The expanded harness repeated that count on the uncorrected assembly. Each viewport showed seven GET stylesheet loads from https://fonts.googleapis.com initiated by the prototype CSS and one GET XHR from axe inspecting the stylesheet during the accessibility scan. The Chromium initiator trace corroborated the XHR. No founder image request was among these eight. No analytics, assessment or consultation transmission was observed. This attribution applies to the reproduction. The historical hosted log lacks per-event data.

The site uses local Latin and Latin Extended variable fonts from @fontsource-variable/inter 5.3.2 and @fontsource-variable/newsreader 5.3.1 with OFL notices in public/fonts. The original founder portrait was copied unchanged from the existing Founder.tsx CDN reference. SHA-256 c833ac5f1838b583e6f61267842374560d120e4aac62867118b1fc720ded3aba. Confirm publication rights with the owner before release. No independent license for the portrait was established.

Only local static GETs and named navigations are allowed. Connected tests intercept only the designated local fixture POST. External attempts fail qualification. Corrected runs passed 97 checks (28 desktop default, 27 mobile default and 21 connected per viewport) with zero external requests. Each connected viewport intercepted three submits and one recovery, with three mock generations. The first terminal response was replaced with a synthetic 503 before delivery. Manual recovery returned the stored result without a second generation. Separate cases rejected a mismatched digest and invalid output. Samples, declines and consultation summaries triggered no submissions.

Desktop 1440×900 and mobile 390×844 used Chromium with reduced motion. Both optional fields passed keyboard navigation, first-invalid focus, linked error, alert and 500-character correction checks. Axe scanned sample and recovered results with wcag2a, wcag2aa and wcag21aa tags. Zero violations. Desktop reported one incomplete color-contrast item on each results scan. The same sidebar paragraph was manually inspected in [the screenshot](after/desktop-sidebar.png). No clipping or sibling overlap was observed. Computed foreground #b7b1a9 on #19232b yields 7.50:1. These checks do not establish screen-reader speech, complete WCAG conformance or physical-device coverage.

## Reproduction

Use an isolated checkout and external test dependencies on NODE_PATH. Run npm ci. Follow [the disposable database instructions](../../supabase/tests/README.md) with a fresh Unix-only cluster. Run authority once, then integration. The connected suite also requires that disposable cluster. It rolls back local configuration and data. Never pass a hosted connection or use real data.

```sh
node --test shared/assessment/v1/contracts.test.mjs
node shared/intelligence/v0.1.2/tests.mjs
node docs/bsg-04/qual-exp-regression.mjs
node docs/bsg-06/compare.mjs
deno check supabase/functions/generate-assessment-recommendations/index.ts
deno lint supabase/functions/generate-assessment-recommendations/{index.ts,service.mjs}
deno test --allow-read=shared supabase/tests/service.test.mjs
node supabase/tests/elapsed.mjs
node supabase/tests/authority.cjs /tmp/bsgsix
node supabase/tests/integration.cjs /tmp/bsgsix
npm run build
VITE_ASSESSMENT_TRANSPORT=fixture npm run build -- --outDir /tmp/fixture6
```

Serve the default dist on 127.0.0.1 port 4173 and the fixture directory on port 4174 using Vite preview with SPA fallback. Only the explicit fixture build on loopback enables the test transport. There is no live endpoint binding. Serve a separate build of the uncorrected assembly on port 4175 to reproduce the expected pre-correction failure. Use fresh output directories.

```sh
EVIDENCE_DIR=/tmp/bsg-before node docs/bsg-06/browser.mjs --before
EVIDENCE_DIR=/tmp/bsg-after node docs/bsg-06/browser.mjs
EVIDENCE_DIR=/tmp/bsg-after node docs/bsg-06/connected.mjs /tmp/bsgsix
```

## Managed runtime gates

- Verify the exact Bolt project, PostgreSQL version, migration history, role grants, RLS, PostgREST RPC exposure, lock behavior and rollback. This candidate corrects the previously published, undeployed authority migration in place. Do not reapply an already recorded migration.
- Verify the Edge bundle includes all shared imports and the static prompt. Check artifact hashes, secret availability, JWT configuration, gateway limits, abort propagation, total deadlines and uncertain-write recovery.
- Keep browser transport and AI off pending authorization. Verify ownership before setting ASSESSMENT_VERIFIED_ORIGINS to approved HTTPS apex or www origins. Replace fixture-only copy and validate live privacy disclosures before any production binding.
- Unverified gateway identity means global controls only, 30 new and 120 replay per rolling minute, three active claims. Verify trusted identity and inject a server HMAC secret before enabling client limits of 10 new and 30 replay per minute. Never trust arbitrary forwarded addresses.
- Assign an existing authorized operator or scheduler to run assessment_cleanup_v012 with explicit NULL for 90-day assessment and 24-hour event cleanup. Record counts, failures and retry evidence. A UUID scopes administrative deletion. Confirm backup and provider retention separately.
- Qualify actual provider model and snapshot, strict Responses schema, prompt, medium reasoning, token cap, refusal, timeouts, reported reasoning tokens, pricing and usage certainty. No live model quality, paid usage or provider compatibility claim. Independent qualification and Management approval remain outstanding.

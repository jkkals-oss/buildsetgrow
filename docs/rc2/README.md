# BSG-06 RC2 engineering handoff · HOLD

Parent IQ-07 09f87f25c100d07173ecbb2a5368e46da0f08101 directly follows RC1 04e916315413fded861d7229f67dd02cd4feeba1. See [inventory](inventory.txt) for the complete delta from IQ-07. The commit containing this document identifies the candidate. The [RC2 manifest](SHA256SUMS) replaces only the two Edge hashes for this revision. No historical evidence, migration, authorization policy, snapshot calculation, coordinator algorithm, model or scoring dependency changed.

## Gates and incident response

- Default local. VITE_ASSESSMENT_TRANSPORT=fixture requires loopback and no endpoint. Use synthetic data only. Production would require the exact production mode, VITE_ASSESSMENT_ENDPOINT matching an independently reviewed literal pin and canonical HTTPS Supabase function route, and an allowed HTTPS site. The pin list is empty. Confirm project ownership, deployment identity, origins, no redirects, TLS, processor terms, approved privacy text and independent qualification before any future pin. Vite settings are public build inputs.
- The deployed entry point would require ASSESSMENT_INGRESS_ENABLED exactly true. Missing or other values return no-store 503 before parsing or RPC, even without Origin. The service factory stays injectable for RC1 tests. CORS cannot protect direct clients. AI authorization is separate.
- Incident lead must close verified gateway ingress first, including direct and originless requests. Remove ingress enablement and recycle workers under change control. Check old and new workers, denied probes, zero new writes and provider starts. Follow IQ-07 emergency controls for in-flight work, AI disablement and audit. Build with VITE_ASSESSMENT_DISABLED=true and no endpoint or mode, restore approved local bundle, invalidate caches and verify zero assessment traffic. A rebuild alone cannot stop old tabs. No automatic resubmission. Prior storage survives.
- Sample edits remain local. RC2 omits the optional consultation summary for fictional results, so the RC1 browser script expecting that sample control is historical. Real summaries remain editable and manual. The contact form separately discloses Formspree.

## Local engineering evidence

Reconciled against a4fe748d2458203e37c07a8d12df962115fc2080 qualification/bsg-05/continuation/integrated-rc1/final/register-reconciliation.json. These are local checks only.

- A01–02, A05–08, A22, A24, F07. Node 24.22.3 production build passed. Pattern scan of 14 dist files found no matching credentials or maps. This is a heuristic. Seven native RC2 tests passed, including exact byte limits, input denials, emergency switch, response redaction, interrupted provider, preflight, cooldown, timeout, stale UUID and manual recovery. Deno 2.9.9 check and lint passed and 16 service tests passed.
- A19, A21, A28, B19, E08–12. Chromium 156.0.8078.79 with Playwright Core 1.66.0 rendered inert markup, script and link text, instruction prose, 950 unbroken Unicode characters, conflicting information and zero solutions. Invalid references and changed digest discarded the entire interpretation. Shared mechanical suite passed 51/51 including unknown-only evidence and cycles. Contract tests passed 9/9, experience checks 10/10 and comparator covered 10 arithmetic, 15 invalid, 13 synthetic and 4096 pressure vectors.
- B08, B17–18, B21, E13, E15, G01–06. Desktop local 1280 px issued zero assessment or contact requests. Loopback fixture 320 px and test-only connected presentation 1024 px each intercepted five assessment calls and one deliberate synthetic inquiry. Tested sample metrics and reset, decline, disclosure, 429 and same-key recovery, redirect denial, memory-only state checks, simulated persisted pageshow, reload, opt-in clipboard and blank contact handoff. No live binding. No external requests allowed.
- Managed controls, hosted bundle and logs, actual retention and deletion, live provider behavior, semantic review, full accessibility and independent successor acceptance remain open. See ../iq-07/gates.md. No authority to deploy.

Run from repository root with Deno, Chromium and playwright-core available to Node. Temporary test builds must never be published.

```sh
npm ci
npm run build
node docs/rc2/scan.mjs
sha256sum -c docs/rc2/SHA256SUMS
deno check supabase/functions/generate-assessment-recommendations/index.ts
deno lint supabase/functions/generate-assessment-recommendations/{index.ts,service.mjs}
deno test --allow-read=shared supabase/tests/service.test.mjs
node --test docs/rc2/native.test.mjs shared/assessment/v1/contracts.test.mjs
node shared/intelligence/v0.1.2/tests.mjs
node docs/bsg-04/qual-exp-regression.mjs
node docs/bsg-06/compare.mjs
node docs/rc2/browser.mjs "$(node docs/rc2/build.mjs)"
```

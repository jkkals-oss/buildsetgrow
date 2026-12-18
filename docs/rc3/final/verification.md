# 0.1.4 focused developer verification

Local execution only. Node 24.22.3, PostgreSQL 17.9, Chromium via Playwright Core and Deno 2.9.9. No provider, hosted SQL, hosted installation or campaign execution.

| Check | Result |
|---|---|
| Contract and materiality | All five bands, 15 invalid inputs including numeric and >40 values, zero labor, salary, open-ended bands, conditional and missing revenue passed |
| Evidence and report | Stale digest, damaged interval and legacy scalar evidence rejected. Original 0.1.3 grape snapshot retained. Historical confirmed 41-hour 0.1.2 calculation preserved |
| Lifecycle | Edit and reset invalidated late results. One 80 s local mock completed with matching recovery in 80.073 s using in-memory RPC |
| Browser | Desktop 1400 and mobile 390 passed pending report, validated synthetic upgrade, expanded analysis and one submission. At 1024 a simulated budget denial preserved PDF download with no retry |
| Local download | 1400, 1024 and 390 produced identical two-page PDFs and zero submissions |
| PostgreSQL | Foundation installed on disposable socket-only cluster. Populated exact record recovered across final migration. Wrong binding and out-of-contract band rejected |
| Budget | Missing and expired tariff, wrong model, daily and monthly denial, UTC rollover, incomplete cache usage, timeout and deletion containment passed. Six concurrent submissions produced one reservation and five stored fallbacks |
| Reconciliation | Two simultaneous same-key service submissions produced one mock call. 1,000 input tokens including 100 cached and 100 each short and long writes, plus 100 output, reconciled to $0.012640. After two charges the third maximum reservation was denied |
| Deployment | Local website build, private synthetic pin and mismatch, origin restrictions, closed and connected Deno gates and no-provider mock build passed |

The monthly test initially used local time for synthetic dates. Pinning the test session to UTC aligned its fixtures with the RPC. The final test includes $9.50 of earlier calendar-day charges when a prior day exists this month. No production limits were weakened.

## Reproduce from the exact checkout

Use locked dependencies and existing pg, Playwright Core, PostgreSQL binaries, Chromium at /usr/bin/chromium and esbuild 0.25.12. Use a non-root account. The database script creates its own disposable cluster and must never target a managed database.

```sh
set -eu
d=docs/rc3/final
out=$(mktemp -d)
mkdir "$out/local" "$out/fixture"
sha256sum -c "$d/SOURCES.sha256"
node "$d/sample.mjs" | cmp - "$d/sample.json"
node "$d/check.mjs" | cmp - "$d/requests.txt"
node "$d/ranges-test.mjs"
bash "$d/db.sh"
node "$d/browser.mjs" "$out/local" local
node "$d/browser.mjs" "$out/fixture"
node docs/rc3/connected/web-test.mjs
node docs/rc3/connected/timing-test.mjs 80000
VITE_ASSESSMENT_DISABLED=true npm run build
sh docs/rc3/build-bundle.sh "$out/closed"
sh docs/rc3/build-bundle.sh "$out/connected" connected
deno check "$out/connected/index.ts"
deno run --no-prompt --allow-read="$out/closed" docs/rc3/verify-bundle.mjs "$out/closed/index.ts"
deno run --no-prompt --allow-read="$out/connected" docs/rc3/connected/edge-test.mjs "$out/connected/runtime.mjs"
```

## Proposed launch review

The source of each proposal is the corresponding frozen QF case. All successor records use 0.1.4 and distinct snapshots. sample.json contains exact normalized answers, source IDs, expected review focus and digests. requests.txt identifies compact unsent request bodies by length and SHA-256. The older Bolt request digest printed by the inherited bundle precheck remains historical.

| ID | Employees | Hours per person | Review focus |
|---|---|---|---|
| LAUNCH-014-QF-01 | 10–25 | 1–10 | Specialty grapes, buyer commitments and owner dependency |
| LAUNCH-014-QF-02 | 1–9 | 11–20 | Produce subscriptions, under $500K, fulfillment and restraint |
| LAUNCH-014-QF-04 | 10–25 | 21–30 | Declining custom automotive business with a backlog |
| LAUNCH-014-QF-06 | 26–50 | 31–40 | Contractor scheduling, operational pressure and technology reuse |
| LAUNCH-014-QF-07 | 51–100 | 1–10 | Training, unknown revenue and digital growth |
| LAUNCH-014-QF-08 | 1–9 | None | Effective advisory tools and justified zero recommendations |
| LAUNCH-014-QF-09 | 101+ | 11–20 | Manufacturing capacity contradictions and conditional revenue |
| LAUNCH-014-QF-10 | 26–50 | 21–30 | Sparse retail context and omitted commercial answers |

No successor case has been executed against a real model. Prior grape review informs product quality only. Preserve the original 46 scenarios, 68 generations and 48 comparisons. Independent review should apply all 14 mandatory failures and check range accuracy, evidence, affordability claims and sequencing. Eight isolated cases cannot establish repeatability, prompt-injection resilience or controlled comparative behavior.

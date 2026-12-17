# BuildSetGrow commercial RC3 · closed Bolt installation

Use only this branch successor of 0289143fc3dee26b59ed52dba183456400c38059. This is a developer candidate. Installation, hosted tests, configuration changes and release each require separate authorization. No live generation is needed for these checks.

## Verify offline

From the repository root use Node 24, the locked npm dependencies, esbuild 0.25.12, Deno 2.9, PostgreSQL 17 binaries and the existing test tools pg, playwright-core and /usr/bin/chromium. Use a temporary copy and an existing private response outside Git. The archived baseline must be present locally for replay. Keep logs and downloads private.

```sh
set -eu
umask 077
out=$(mktemp -d)
sha256sum -c docs/rc3/commercial/SOURCES.sha256
node docs/rc3/commercial/check.mjs
node docs/rc3/commercial/browser.mjs "$PRIVATE_RESPONSE" "$out"
node docs/bsg-07/report-integration.mjs
node docs/bsg-07/pdf-regression.mjs
node --test --test-name-pattern='terminal fallback|closed transport|successful restraint' supabase/tests/current.test.mjs
bash docs/rc3/commercial/postgres.sh
npm run build
sh docs/rc3/build-bundle.sh "$out/function"
for f in index.ts runtime.mjs; do cmp "$out/function/$f" "supabase/functions/generate-assessment-recommendations/$f"; done
deno check "$out/function/index.ts"
deno run --no-prompt --allow-read="$out/function" docs/rc3/verify-bundle.mjs "$out/function/index.ts"
```

The browser test runs the offline replay first. Expect historical rejection and revised acceptance, then one intercepted request per tab. Compare Immediate.pdf, Commercial-assessment.pdf and Fallback.pdf. The pending download must work before releasing the intercepted response. An HTTP failure leaves the calculated report available. The PostgreSQL test runs a mock for 80 seconds in a new socket-only cluster. It checks the one-minute rate limit before waiting.

## Install only after separate approval

1. Verify the ZIP sidecar, unpack privately and run `sha256sum -c SHA256SUMS` inside it. Check the release commit against the engineering branch. Preserve the current Bolt source revision, function bytes, settings, database migration ledger and RPC definition for rollback. Do not import historical handoffs, evidence, runners or the whole migration directory. Disable automatic deploy, sync and database application before review.
2. Confirm the existing Bolt project, domains and gateway with the owner. Check AI is disabled, ingress closed, no active claims, no duplicate function and no conflicting deploy. Compare hosted assessment_v013(jsonb) with the branch baseline including security-definer search path, grants and dependency declaration. Hosted migration timestamps can differ. Reconcile by definition. Stop on drift. Do not replay foundation migrations or repair the ledger automatically.
3. Under database change approval only, apply the single included commercial binding SQL once through the established migration process. It requires disabled AI and the prior exact declaration. Confirm the new prompt and validator identities match integration.json, legacy identities are unchanged and only service_role retains client execution rights. No timing or enablement change is part of this SQL.
4. In Bolt install only the two files under supabase/functions/generate-assessment-recommendations together. Use index.ts as entry and runtime.mjs as its sibling. Merge only that function's config stanza, preserving unrelated settings. No external imports, static prompt files or new secrets are needed. The existing public route has verify_jwt=false and this package always returns 503 before parsing. Never switch this flag on unrelated functions.
5. For website staging use the exact release checkout with npm ci and npm run build, or serve the included dist directory as the site root with its SPA rewrite. Keep VITE_ASSESSMENT_DISABLED=true, transport and endpoint unset. Do not upload the archive root as web content. The approved endpoint list stays empty. Verify direct /assessment navigation and refresh in the Bolt preview and iframe at desktop and mobile widths. Confirm local disclosure, no assessment network request, calculations, download, edit and reset. Do not submit contact forms or publish the site.
6. Under hosted verification approval, POST an empty synthetic JSON object to the verified closed route. Require HTTP 503 SERVICE_UNAVAILABLE, no-store and no provider, storage, claim or usage activity. Check logs without capturing request bodies or secrets. On any discrepancy keep access closed and revert to saved closed assets. Restore the saved RPC definition under database approval only, after draining claims. Never restore a generation handoff or delete assessments.

## Timing and further gates

Prepare provider_ms 120000 and lifetime_ms 135000 together on assessment_ai_config row 1, with AI disabled. Pair with ASSESSMENT_OVERALL_MS=145000 and the compiled 160000 ms client window. No hosted setting was changed. The Edge default remains 25000 and the existing database defaults remain 15000/25000. Each database call retains its five-second limit. The client displays results immediately, keeps the original submission open and only checks existing status after a pending response or explicit recovery. An edit invalidates late delivery. Closing the tab loses the in-memory capability. Never resubmit an uncertain request automatically.

Before any connected release, verify gateway idle, request, worker wall-clock and upstream proxy limits with margin beyond 145 seconds. Use separately approved isolated synthetic staging with a delayed mock and no provider egress. Test 64 and 80 seconds, provider expiry, disconnect, recovery, duplicate keys, changed answers, corrupt digest and stopped inference. Confirm one claim and at most one mock call. Check spending, retention, abuse controls, rollback, grants, privacy and origin controls. Stop if the gateway cuts the request short. This package cannot open by environment alone. A separate reviewed connected build must bind the verified endpoint and origin and replace forced closure with authorized ingress control. Independent qualification, the inherited 110 ms finding, full campaign and launch decisions remain open.

## Provenance

The active v0.1.3 commercial revision is defined by integration.json and the same-tree contract. request.sha256 identifies the unsent compact synthetic request reconstructed by check.mjs. It is neither an execution receipt nor a continuation authorization. The original Bolt request, prompt, IQ-06 bindings, archives and acceptance records are historical. Use their original revisions for reproduction. Do not run their execution entry points against this successor. Earlier Git history exposed private evidence. Tip removal and ignores remain in effect, and do not erase prior copies.

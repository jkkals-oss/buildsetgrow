# Connected commercial RC3 | Bolt installation and acceptance

This handoff supersedes the commercial staging instructions for this successor only. Management must separately authorize installation, hosted tests, any paid assessment and public activation. Hold all four. Do not sync to main, publish the site, install workflows, provision resources or expose staging routes. Never run a historical dispatch package.

## 1. Establish identity and preserve rollback

Verify the ZIP sidecar and run `sha256sum -c SHA256SUMS` in the unpacked directory. Match RELEASE.txt to the engineering branch. In that exact checkout verify `sha256sum -c docs/rc3/connected/SOURCES.sha256`. Use the original commercial manifest only at ffd3f221bb6fd29ce8bf6d100781fe6db1fa49d7. Its intelligence contract, active dependency blobs, prompt, validator, request digest and user experience stay unchanged.

Obtain the current function invocation URL directly from the owner-verified Bolt project. Independently match its project reference against the linked backend and the existing server SUPABASE_URL. Confirm the canonical origin after domain redirects. No reference or canonical origin was verified here. Stop on disagreement, custom gateway, preview domain, redirect or missing proof.

* Endpoint must match `https://<20 lowercase alphanumeric project characters>.supabase.co/functions/v1/generate-assessment-recommendations` exactly. No port, query, fragment, credentials, trailing slash or proxy.
* Select exactly one verified origin from `https://buildsetgrow.com` and `https://www.buildsetgrow.com`. Use the same literal for the browser pin and ASSESSMENT_VERIFIED_ORIGINS. Never add a wildcard, preview origin or second hostname to bypass a test.
* Save the previous website, function bytes, config, secret references without values, RPC definition, owner, grants, function settings, row 1 configuration, migration ledger and aggregate record counts privately. Disable automatic deployment and migration application. Confirm no active claims, AI off, public ingress closed and no other writers during the change. Preserve customer data and historical evidence.

## 2. Install closed first, only when authorized

Set ASSESSMENT_INGRESS_ENABLED=false, ASSESSMENT_PROVIDER_ENABLED=false and database ai_enabled=false. Verify the settings take effect on all workers. Keep the accepted local-only site. If rebuilding it use the locked npm dependencies with VITE_ASSESSMENT_DISABLED=true and transport and endpoint absent. Never serve the artifact root.

Install only connected/index.ts and connected/runtime.mjs together in the existing generate-assessment-recommendations function. Merge just the supplied supabase/config.toml stanza (verify_jwt=false). The service-role reference stays server-side. No static prompt files, new key or project. The ordinary checked-in runtime is the hard-closed fallback. The connected bundle is separately generated and environment gated. Test a synthetic POST and OPTIONS directly against the verified URL. Require 503 SERVICE_UNAVAILABLE, no-store, no CORS grant, no parse, RPC, usage, claim or provider activity. Gateway interception or a different status needs reconciliation before proceeding.

### Commercial binding

Review the included 20261218000000_commercial_binding.sql once. Compare the entire hosted pg_get_functiondef('public.assessment_v013(jsonb)'::regprocedure) with the approved prior implementation, including search path, SECURITY DEFINER, owner and service-role-only client grants. Check the legacy declaration and the active integration.json. Confirm the old declaration occurs exactly once and the new declaration is absent. The transaction checks disabled row 1 and one exact old string. It does not lock configuration against concurrent enablement, verify the whole function or check active claims. Maintain the change freeze.

Under explicit database approval apply only this migration, once. Do not replay foundations or auto-repair the ledger. It recreates the same signature using pg_get_functiondef and a literal replacement in the configured v0.1.3 submit guard. No row updates, grants, schema changes, timing changes or historical provenance rewrites. PostgreSQL preserves function ownership and permissions on replacement. Verify the before/after definition differs only at these two values, grants and counts match and AI stays off.

| Git blob | Prior | Successor |
|---|---|---|
| Prompt | 54e913dbec0b11b13f51fa0c03415e7e4047f3b2 | b4399ded548a129cbe29f71918a42d94ebefc5d8 |
| Validator | 838ddbacc6b718d3efb17e7789de37ef82e7967e | a858480143328d9f2f5b2e8294df5143bcfc7954 |
| Schema | bff251acd86a5f29101cd51b93d13c5464b004e5 | unchanged |

Versions remain 0.1.3. A configured submission with the prior declaration must fail before claiming. In isolated staging check successor acceptance, legacy 0.1.2 behavior and recovery without provider dispatch. Stop on drift. If already applied verify and skip.

## 3. Timing and spending

| Setting | Proposed | Reported prior or rollback |
|---|---:|---:|
| assessment_ai_config.provider_ms | 120000 | 15000 |
| assessment_ai_config.lifetime_ms | 135000 | 25000 |
| ASSESSMENT_OVERALL_MS | 140000 | restore saved value or unset for 25000 |
| Browser window | 160000 | accepted commercial build also 160000 |
| Database ai_enabled | false | false |
| Global daily / monthly dollars | 1 / 10 | 1 / 10 |

For an authorized timing change update provider_ms and lifetime_ms together on id=1 only while disabled and drained. Require exactly one matching row at prior values. Verify both before setting the Edge budget and refreshing workers. No other settings need change for installation. At 140000 the provider still requires the separate provider switch, existing key, verified prompt and database enablement. A wrong Edge budget suppresses provider binding.

Allow up to 5 s to read the body, 5 s for the initial RPC, 120 s for provider I/O and 5 s for finish. That leaves roughly 5 s for preparation, validation, decoding, serialization and scheduling. The 135 s claim begins inside the first RPC. Its 15 s excess must also cover the RPC return and finish. The Edge ceiling leaves 10 s before Bolt's reported 150 s idle gateway and free worker limits. This margin is conditional on gateway overhead and worker age. The paid 400 s ceiling does not extend gateway idle time. Measure CPU separately against the reported 2 s and memory against 256 MB. No guarantee follows from local timings.

Keep gpt-4o-mini and 1024 unchanged while closed. They differ from the reviewed request (gpt-6.3-astra, medium reasoning, 8192 maximum output tokens). Before paid testing confirm model access, schema and reasoning support, pricing and an approved model/token pair. If management selects parity, use the reviewed pair only after approval and restore the saved pair on rollback. The RPC fixes medium effort and caps output at 8192. The reported daily and monthly columns are not spending enforcement. The claim path records unknown cost, checks global rate and concurrency, and does not reserve or compare dollars. Require independently demonstrated hard spending containment and reconciliation including unknown dispatches before paid access. A dashboard alert alone cannot guarantee a cap.

## 4. Prepare the browser privately

Use the exact checkout with Node 24 and npm ci. Keep the owner-reviewed JSON pin outside the checkout, with exactly two string fields named endpoint and origin. In a separate review verify the release URL against the console. No service key, provider key or private token belongs in the pin or Vite environment. The destination becomes visible to browsers. Keep the resulting directory private.

```sh
export VITE_ASSESSMENT_TRANSPORT=production
export VITE_ASSESSMENT_DISABLED=false
export VITE_ASSESSMENT_ENDPOINT="$VERIFIED_FUNCTION_URL"
node docs/rc3/connected/web.mjs "$PRIVATE_PIN_FILE" "$NEW_PRIVATE_DIRECTORY"
```

Build in a clean shell with no other VITE variables. Hash the built files and record the verified public origin and URL privately. A regular Vite build cannot authorize a URL. Changing a hosted variable alone does not change a compiled site. Only serve the connected directory under separately authorized conditions. Keep SPA fallback for /assessment. A preview origin must stay local. Use protected browser routing with request interception at the approved origin for staging when public DNS cannot be used safely.

## 5. Focused hosted acceptance under separate authorization

Use synthetic answers only, an existing isolated environment with staging database and no provider egress, and private access controls. If isolation is unavailable defer connected tests. Do not switch production to mock, connect a mock to production storage or relax the origin check. Record build hashes, statuses, durations, CPU, memory, aggregate row deltas and redacted correlation IDs. Never log credentials, answers or raw responses.

1. Verify rendering and direct refresh at desktop and mobile widths. Check disclosure, local-only choice, no request for sample/local, immediate metrics and PDF. The grape fixture should give 960 hours, $38,400 modeled value and hypothetical 240 hours / $9,600. Verify consent before transmission.
2. Confirm closed behavior from section 2. In protected staging only, open ingress with the single approved origin and both AI gates off. Require approved OPTIONS 204 and exact allow-origin, missing, null, other and lookalike origins 403 with no storage. Approved valid POST should return stored deterministic results with AI_DISABLED, no claim. Confirm direct client RPC access is denied. Origin headers can be spoofed by non-browser clients. Verify global new, replay and concurrent limits without trusting forwarded IPs. Exceeding an approved staging limit must produce 429 and Retry-After before inference.
3. For timing, build the staging-only adapter from the checked-out source using `sh docs/rc3/connected/mock.sh 80000`. Only its printed mock-only directory is the staging entry. Confirm no OpenAI URL or key lookup, no outbound provider route and no real key. Keep the provider switch false. The mock deliberately substitutes the provider in an isolated build. With separate staging authorization enable synthetic claims on the isolated database only, using the proposed timing values. Preserve the same service and persistence path. Never mix its records with actual evidence.
4. Submit once. Download while pending, verify one claim and one mock invocation, then confirm a validated synthetic result replaces the report at roughly 80 s. Verify the matching PDF and no additional generation. Interrupt delivery on another synthetic record, retain the in-memory capability and check existing status only. Require 202 while active and the same terminal result or fenced expiry. A reload loses the capability. Do not resubmit an uncertain request. Check concurrent same-key duplicates against the existing claim, changed fingerprint conflict, edits, resets and a wrong digest. No stale personalization or new inference on recovery.
5. Use distinct synthetic cases at fixed mock delays 119000 and 121000 via the same builder. Expect completion below the provider deadline and timeout fallback above it. Confirm no late finish after claim expiry. With an isolated response hold test Edge 140 s cancellation and client 160 s expiry. Use the existing protected staging gateway's no-inference delay facility if available to measure idle cutoff around 150 s, independently of Edge cancellation. Otherwise retain that cutoff as reported. A gateway termination before normal delivery, unbounded execution, missing audit or public exposure blocks release. No automatic retries.
6. Confirm provider usage and charges remain zero. Close staging, drain, disable synthetic claims, remove mock bytes, restore the verified closed bundle and repeat the closed probe. Record the rollback result before any decision. Paid testing and activation require fresh management decisions.

## 6. Rollback and historical disposition

Immediately close ingress, suppress the provider and disable database AI. Restore the prior local-only website and closed Edge bytes. Confirm 503 across workers. Do not assume a disconnected request stopped. Drain or fence every claim, reconcile unknown spend and preserve all records. Restore timing, origin, model, tokens and other saved settings while closed. If reverting the binding, require separate database authority, compare the current function to the verified successor, restore the saved prior CREATE OR REPLACE definition in a transaction, verify prior blobs, grants, owner and unchanged stored history before commit. Never drop the function or replay migrations. Do not reopen an old validator over newer 18,001–18,500-unit results without checking recovery compatibility. Stay closed on any mismatch.

The inherited 110 ms test includes four 30 ms waits and expects a bounded 503. One run missed the finish stage before the deadline, later runs passed. This is a scheduler-sensitive stage assertion, not evidence of a production bypass. Retain it as an independent qualification limitation. Real risks are tail latency, expiry during persistence, unknown cost, global quota exhaustion, unverified hosted privileges and direct public calls. Verified-client identity remains unwired. Treat global-only limits as shared capacity protection, never per-user authentication.

## Developer evidence and reproduction

Use this checkout with Node 24, locked frontend dependencies, existing Playwright Core and Chromium, esbuild 0.25.12 and Deno 2. Tests require no real credentials. The source manifest covers the active build, migration, selected fixtures and test harness. Run commands at the checkout root.

```sh
set -eu
out=$(mktemp -d)
d=docs/rc3/connected
node "$d/review.mjs"
node "$d/web-test.mjs"
sh docs/rc3/build-bundle.sh "$out/connected" connected
sh docs/rc3/build-bundle.sh "$out/closed"
deno check "$out/connected/index.ts"
deno run --no-prompt --allow-read="$out/connected" "$d/edge-test.mjs" "$out/connected/runtime.mjs"
deno run --no-prompt --allow-read="$out/closed" docs/rc3/verify-bundle.mjs "$out/closed/index.ts"
for ms in 80000 119000 121000; do node "$d/timing-test.mjs" "$ms"; done
```

Local results: static checks passed, browser pin mismatch denied, approved synthetic binding made one intercepted submission, other origin stayed local. Deno verified closed denial, origin checks, preflight, null client identity, provider interlock and simulated disabled RPC. Two independent connected builds matched. The local-only site built successfully. The 80 s staging mock built and passed Deno checking. No mock was installed.

| Mock delay | Observed elapsed including recovery | Outcome |
|---|---:|---|
| 80 s | 80.158 s | Complete |
| 119 s | 119.140 s | Complete |
| 121 s | 120.127 s | PROVIDER_TIMEOUT, deterministic fallback |

Each used the actual service with an in-memory RPC stand-in and one local mock invocation. Pending recovery returned 202 and terminal recovery matched. This does not measure managed database latency, gateway limits, billing or live quality. No migration was run or hosted setting changed.

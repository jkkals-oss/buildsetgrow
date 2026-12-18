# IQ-07B RC2.1 — HOLD
No deployment, managed mutation, transport activation, hosted qualification run or live inference is authorized.

Frozen RC2: b81269d1db2b478e485da52dda8bd3120a71d5f8.
Frozen RC2 deployment package: c7a1ba7629afb06b80dad6a186064d911c5f6be3.
RC2.1 service blob: 0649245eef7e0f34fdd4eb5cdaa3b294c3d6a7f2.

This additive successor supersedes only the closed-ingress error expectation and associated package identities in the historical RC2 instructions. Keep the original ZIP, checksums, README, results and all SQL unchanged. Never use the old ZIP as the RC2.1 payload. The corrected direct handler must return HTTP 503, Cache-Control: no-store, exact JSON { "contractVersion": "0.1.2", "error": { "code": "SERVICE_UNAVAILABLE" } } for disabled ingress before parsing, with no persistence or provider calls. Exact lowercase true remains the sole enabled flag. Gateway denial may occur earlier and must be qualified separately. All other RC2 operator gates, emergency shutdown and rollback requirements remain binding; no new managed authorization.

## Thread 4 qualification (only after separate hosted-run approval)
Use a checkout of the exact RC2.1 candidate commit reported by Management, with full history including both frozen revisions. No secrets, managed URLs, production flags or provider credentials. Do not trigger a workflow merely by preparing these instructions. Use an already approved isolated runner with Node 22+ (prefer the existing RC2 Node 24.22.3), Python 3 and Deno 2.9.9 with dependencies cached. No dependency upgrades or deployment commands.

From repository root:
```sh
git diff --check c7a1ba7629afb06b80dad6a186064d911c5f6be3 HEAD
node --test docs/rc2/native.test.mjs
python3 docs/iq-07/bolt-rc2.1/pack.py
python3 docs/iq-07/bolt-rc2.1/pack.py --check
cd docs/iq-07/bolt-rc2.1
sha256sum -c IQ-07B-RC2.1.zip.sha256
stage=$(mktemp -d)
python3 -m zipfile -e IQ-07B-RC2.1.zip "$stage"
cd "$stage"
sha256sum -c SHA256SUMS
deno check --no-config --cached-only supabase/functions/generate-assessment-recommendations/index.ts
deno run --no-config --cached-only --allow-read=. docs/iq-07/bolt-rc2.1/entry.mjs
```

Require all native tests passing, 24 extracted entry probes passing with zero network attempts, 30 internal archive checksums passing, and exact single-expression runtime delta. The historical RC2 manifest is for provenance only; RC2.1-SOURCE.sha256 is the successor 14-file source manifest, to be checked against the exact checkout. Record candidate commit, generated ZIP digest, manifest, tool versions, stdout/stderr and exit codes; preserve the original archive unchanged. Publish the verified successor archive and sidecar only under Management-controlled qualification authority. Stop on any failure. No live smoke tests, database commands, or managed deployment are authorized. The generated ZIP remains HOLD.

## Developer execution evidence
The corrected service body was retrieved by exact Git blob and compared to frozen RC2 with one literal replacement. Adapted V8 execution (imports removed, injected HTTP/abort/timer/clock primitives and forbidden dependency stubs) passed 63 closed-ingress probes: seven non-enabled values × three methods × three origin conditions. All returned exact SERVICE_UNAVAILABLE, 503, no-store; zero body getter reads, RPC calls and provider calls. Native Node 22.16.0 available locally; GitHub DNS resolution failed. Deno unavailable locally. Native regression and package-generation execution remain outstanding; no claim of a built or verified successor ZIP. No hosted run initiated.

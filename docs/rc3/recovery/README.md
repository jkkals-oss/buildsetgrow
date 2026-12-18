# RC3 launch recovery

## What changed

Starting branch head 5b8f5b477b7affe5ed1682465670d22919616931 already contained the Bolt patch and Vite fix. The uploaded archive matched the tracked copy. All five declared hashes matched. The 12-path patch applied with `git apply -p3` to an isolated 45601d3c28dfdcca5a6df2055ab7853f7d84a346 tree. Every resulting file matched the starting branch bytes. None changed the frontend. See [handoff identities](handoff.sha256). Keep the original ZIP privately. Its 98,395-byte gated source is the historical reference, distinct from the patched function entry. It must never be installed or retried.

Prior commits already tracked the handoff and execution artifacts. This branch tip excludes them. Prior Git history still contains them. The original two hosted migration records and transient deploy state are historical only. The active function source, config, deployment state file and migration set match 45601d3. No database operation followed from this source reconciliation. Use only the isolated artifact below for Bolt staging.

## Frontend

Chromium 156 against e1ca206 failed before React mounted. Two module loads expected JSON but Vite served text/javascript. The root heading timed out. The serve-only transformation already in 5b8f5b4 removes JSON import attributes specifically from shared/assessment/v1/authority.mjs during Vite development. Native Node and Deno retain them. No further UI or router change was needed. Both direct routes worked locally. The real Bolt hostname and iframe were not exercised.

[Browser results](browser.log) cover desktop 1440 and mobile 390 in development and preview. Each journey selected revenue and trajectory, submitted local synthetic answers, checked 1,920 hours and $67,200, and downloaded a PDF with the expected file signature. The test rejects uncaught errors, console errors, failed requests, external URLs, fetch/XHR and non-GET requests. [Screenshots](../screenshots) are from development. For Bolt, load this branch, restart Vite and hard-refresh the preview. If blank again, collect the exact preview URL/path, commit, first console exception, failed module URL, status and Content-Type with cache disabled. Exclude cookies and credentials.

## Private evidence and qualification hold

The historical temporary gate accepted a reproducible input and fixed key. It is absent from the restored public service and staging ZIP. Future qualification evidence handling belongs to the existing encrypted IQ-06 broker, never the public endpoint. The broker checkpoints exact POST entity bytes and then exact bounded response bytes in the existing private CMS receipt before decoder access. A successful final seal atomically replaces the checkpoint. Request headers are excluded. The response header allowlist contains content type, date, processing time and retry-after. Request ID is recorded separately. Records include model, IDs, latency, reported usage, estimated cost under existing pricing and diagnostics. Unavailable metadata stays unknown. There is no estimate of actual billing from missing usage.

Inspect request.json and response.json under files in the privately decrypted receipt. Verify size and SHA-256 of the base64-decoded bodyBase64. records.json supplies stage, path, condition and available original validator detail. A label that cannot be resolved falls back to the root. A timeout may have no body. Above 256 KiB the retained prefix is marked overLimit and rejected. A partial receipt stays uncertain. No retries. [Private mock outcomes](private-mocks.log) and [public fallback checks](fallback.log) use synthetic data only.

Bolt reports one HTTP 200 response rejected as INVALID_OUTPUT, zero accepted personalized assessments, no retry. The original body, detailed diagnostics and exact transmitted bytes are unavailable. The rejection cause remains unknown. Reconstructing the canonical request does not verify the original transmission. Hosted containment, existing record preservation and billing were not independently checked. The previous NO_PRIOR_DISPATCH condition cannot be satisfied. Management must explicitly resolve the consumed assignment and approve any fresh inference scope, evidence custody and spend before any further generation.

## Contract probe and approval request

The first request matches the frozen QF-01 payload, prompt and schema. The prompt cites Section 5 without embedding its bounds. The transmitted schema accepts strings without a maximum length and does not express all cross-field minima. A 1,200-unit summary passed, 1,201 failed. A demand constraint with no references and a conflict with one valid reference also failed. These are synthetic examples of missing model guidance. They do not establish the historical cause.

Smallest proposed prompt addition for those examples, pending approval:

> Limit diagnosis.summary to 1,200 UTF-16 code units. Unless primaryConstraint is none_identified or unclear, supply at least one valid constraintEvidenceRefs entry. Each conflict needs at least two distinct supplied evidence IDs.

The remaining Section 5 limits should also be provided if Management authorizes a full bounds appendix. Any prompt change requires new request and provenance hashes. No prompt, schema, validator, campaign or financial safeguard was changed.

## Staging package for Bolt

This is a closed-ingress package. No provider call or personalized assessment can be obtained by installing it. No deployment is authorized here.

1. Verify the downloaded bolt-closed.zip with the SHA-256 in SHA256SUMS. Extract in an empty staging directory. From that directory run `sha256sum -c /absolute/path/to/bolt-files.sha256`.
2. In a separate Bolt staging copy, use only supabase/functions/generate-assessment-recommendations/index.ts and its adjacent runtime.mjs from the ZIP. Keep both together. Replace only the matching function section in supabase/config.toml with the supplied section. Preserve unrelated settings. The archive requires no static_files, parent imports, migrations, private executor, secret changes or npm runtime dependencies.
3. Leave ingress and AI disabled. Stop before publishing. Only after separate Management approval would Bolt deploy that single function to the designated non-production target. A closed POST must return HTTP 503 SERVICE_UNAVAILABLE. Do not send QF-01 again.

esbuild produces JavaScript. Labeling the generated module as TypeScript caused strict Deno checking to fail. The thin TypeScript entry loads local runtime.mjs. The bundler verifies pinned sources and both prompt blobs, inlines their exact strings and fixes ingress to false. Deno checked the extracted entry. A local stub captured Deno.serve and verified HTTP 503 before parsing with zero network calls even when the environment toggle was simulated as true.

## Targeted reproduction

Use Node 24, the locked site dependencies, Playwright Core 1.66 with /usr/bin/chromium, Deno 2, Git, Python 3.12 and OpenSSL CMS. The bundling script uses esbuild 0.25.12. Run from the repository root with no credentials.

```sh
set -eu
out=$(mktemp -d)
npm run build
node docs/rc3/recovery.mjs "$out/shots"
node docs/rc3/contract-probe.mjs
node --test --test-name-pattern='terminal fallback|closed transport|successful restraint' supabase/tests/current.test.mjs
sha256sum --strict -c iq06/SOURCES.sha256
python3 -IB iq06/check.py -v
sh docs/rc3/build-bundle.sh "$out/function"
deno check "$out/function/index.ts"
deno run --no-prompt --allow-read="$out/function" docs/rc3/verify-bundle.mjs "$out/function/index.ts"
```

## Latency

Show local deterministic results immediately. With consent, let the existing submit continue independently of rendering. Keep the capability and immutable snapshot for the existing recover operation. Only show personalized output after complete status and current snapshot validation. Leave deterministic output available on failure. The 30-second client window, 15-second provider limit and 25-second server lifetime cannot accommodate the observed roughly 64 seconds. Recovery reads state and cannot revive an expired claim. First measure a configuration that fits the deadline or separately approve aligned timeouts after confirming gateway and function wall-clock limits. Returning early from the Edge handler also requires a supported background lifetime. No queue, background work, deadlines or polling were changed.

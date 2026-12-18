# Bolt handoff for one private RC3 assessment

**Hold for Management.** This package grants no permission to run. Install only after Management releases this exact candidate and assignment for one synthetic inference in the existing Bolt project. Never replay QF-01#1. Its HTTP 200 rejection remains unexplained. Do not use the historical gate, IQ-06 runners or production assessment function.

## Package and scope

Use this branch commit's [private.zip](private.zip), SHA-256 `0d9c328611bc640d41289d09183edfab6801734bba6763c3d7a6a24a51597a07`. [identity.json](identity.json) binds BSG-RC3-BOLT-01#1 to the original synthetic QF-01 inputs with a distinct assessment key, snapshot, validator, schema, [prompt](prompt.md) and [POST body](request.json). Only instructions change in the provider request. Model gpt-6.3-astra, medium reasoning, 8192 maximum output tokens, store false, strict v0.1.3. This is an independent private assessment. It does not write production assessment or usage rows or inherit production spend caps. Count this attempt separately.

The original campaign, request, runtime bindings and shared prompt remain frozen. The four commercial criteria still require semantic review. Mechanical acceptance alone cannot establish financial accuracy or usefulness.

## Installation and one invocation

1. Verify the ZIP checksum from the repository root with `sha256sum bolt/private.zip`. The archive contains only index.ts and its sibling runtime.mjs. No build, additional secrets, certificates, browser tokens, database migrations or configuration toggles are needed.
2. In the existing Bolt project verify the standard server-only SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY and existing OPENAI_API_KEY are available. Never print or paste values. Confirm an existing trusted server-side invoke facility can supply the service-role bearer. Use only that facility. If unavailable, stop. Do not use an anonymous or logged-in user session.
3. Use the project's existing private Storage service. Reserve the fixed **private** bucket `bsg-rc3-private` (if absent, provision an empty private bucket in existing Storage only when permitted). No public or client policies including wildcard policies, signed links, lifecycle deletion, or client write access. Verify encryption at rest and access restricted to trusted server operations. Allow JSON, binary, HTML and PDF uploads and enough space for each. Confirm prefix `rc3-bolt-01-1/` has never been used. Never empty, replace or rename it to unblock a run. The request object is the permanent lock across restarts. Do not run against a second project.
4. Confirm existing function and gateway limits accommodate the prior 64-second observation, up to 120 seconds of private provider time plus storage and rendering. If insufficient, stop. Do not adjust production deadlines. Install both ZIP entries together as a separate temporary private Bolt function named `bsg-rc3-private`, entry index.ts, with gateway JWT verification enabled. Keep public assessment ingress closed and global AI disabled. No browser route, CORS, schedules, webhooks, retries or public preview integration.
5. From the existing trusted server context use the following invocation pattern. The first call checks secret presence and bucket privacy only. It does not verify RLS policies, quota, model access or lifetime. Require HTTP 200 and “private bucket and secrets present”. Never send request bodies, authorization headers or raw provider content to logs.

```js
const invoke = action => fetch(Deno.env.get('SUPABASE_URL') + '/functions/v1/bsg-rc3-private', {
  method: 'POST', redirect: 'error',
  headers: {
    Authorization: 'Bearer ' + Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
    'x-bsg-action': action
  }
})
const check = await invoke('check')
```

6. Only under Management's release, after all checks pass, issue this single separate POST once. Do not automate a second call even on connection loss.

```js
const result = await invoke('execute BSG-RC3-BOLT-01#1 eb76c4b27133335a024876018d1d64e6cc78b0c2db463cfcb507bf1ab19161d3')
```

7. Inspect private objects directly. A 403 is closed. A 409, disconnect, uncertain result, missing receipt or incomplete write requires stopping and preserving all objects. Never reset the claim. Allow any in-flight operation to finish, then remove the temporary function and verify the original function remains closed. Keep the bucket private and preserve the lock. Record the attempt and actual provider usage privately.

## Evidence and delivery

The function uses create-only uploads and verifies every stored object by reading it back and comparing SHA-256. request.json and claim.json precede dispatch. response.bin is the original response entity as received through Fetch, before UTF-8 decoding or JSON validation. receipt.json records HTTP metadata, completeness, length and hash. Transport failure may leave no body. A failed storage checkpoint stops processing. No retry or fallback generation occurs.

Read result.json for outcome, usage if available, stage, condition and diagnostic paths. For rejections, inspect response.bin privately at the indicated message text and nested JSON path. Preserve invalid bytes. Never substitute regenerated output. A partial stream or lost worker cannot establish completeness. No operator should expose evidence in Git, browser logs or customer files.

On acceptance verify the PDF digest against result.json. Download report.html privately as a file and open locally. It contains the validated display projection and a download link with the identical assessment.pdf embedded. Reopening either works offline. intelligence.json and presentation.json remain private. Check evidence, relevance, sequencing, commercial safeguards F01–F04 and PDF readability before sharing the synthetic result with Management. A valid restraint outcome can have zero recommendations.

## Offline reproduction

Node 24, locked dependencies, unzip and pdftotext. Run from repository root with no runtime secrets.

```sh
npm ci
node bolt/prepare.mjs
node shared/intelligence/v0.1.3/tests.mjs
node bolt/test.mjs
```

Optional reproducible build with esbuild 0.25.12 and Python 3 via `sh bolt/build.sh`. Recheck the ZIP digest. The test replaces Deno.serve and fetch before loading the actual bundled module, uses only mock responses and checks extracted PDF text. No hosted test is implied.

## Production delivery recommendation

Render the local deterministic projection immediately. With consent keep the existing submit running independently of rendering. Retain the idempotency key and snapshot in the current lifecycle, recover pending or uncertain submissions through the existing recover operation, and project only a matching validated complete result. Invalidate stale responses on edits. Reuse the persisted response for repeat viewing and PDF export. Keep deterministic results on failure.

The claiming handler awaits generation and finish. Recovery cannot extend an expired claim. First establish whether acceptable output fits the existing 15-second provider, 25-second server and 30-second client windows. The historical 63.69-second run did not. If that latency persists, separately approve aligned provider, claim, server and client windows within the hosted gateway limit. Only if the gateway cannot wait, return generating after claim and finish under a supported bounded background lifetime using the same attempt and persistence controls. No new queue or polling system is needed for this path. Production adoption of the revised prompt requires separate provenance rebinding and a reviewed release.

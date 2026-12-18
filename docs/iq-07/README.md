# IQ-07 • BuildSetGrow managed release runbook

**Preparation only. Hold managed changes, public traffic and inference.** This package adds operator files outside the RC1 application. It does not authorize any deployment. Use the frozen SHA for all candidate artifacts. Never deploy the preparation branch.

| Identity | Required value or proof |
|---|---|
| Repository | jkkals-oss/buildsetgrow, engineering/bsg-06-integrated-release |
| Candidate and tree | 04e916315413fded861d7229f67dd02cd4feeba1 / bb39284cfe5be700729792606c3bf81403565858 |
| Contract | a12c22d96b3b982ba8531ee58228ce197c4f6e9a, BSG-INTEGRATION-v0.1.2 |
| Independent closeout | [a4fe748, run 49657779063](https://github.com/jkkals-oss/buildsetgrow/tree/a4fe748d2458203e37c07a8d12df962115fc2080/qualification/bsg-05/continuation/integrated-rc1/final). 25 tested-scope passes, 66 partial, 21 unexercised. Preserve the 112-control register. |
| Database | Contract-reported Bolt reference **mzbsvfmzlxouzrwgaleo**. Confirm workspace, project owner, environment tier, region, database name, cluster identifier, API host and project-specific role credentials in the console. |
| Function | Source functions-deploy-state.json projectId **73071816**, recorded hash cab61c3903c6c6db302d29e19aa71dc26a4fe6980ba10cd19aceae3d3adf0d4d. Obtain a Bolt mapping to the database and site, actual function revision, gateway URL and previous deploy ID. The recorded hash does not establish a running version. |
| Site | Capture actual Bolt hosting project/site ID, repository link, published ref and commit, custom domains, TLS, redirects, build settings, last known-good deploy and automatic publication rules. netlify.toml documents Node 22, npm run build and dist. Confirm actual host settings. Verify /assessment/, /privacy and /#contact with SPA fallback. |

**Stop on any ambiguous mapping.** Never derive the function URL or database host from either identifier. Keep sensitive inventories in the operator's restricted change record. Record identifiers and evidence references only.

## Work split and approval sequence

1. **GitHub and local, completed.** Verify source, independent findings and file hashes. Rehearse on disposable PostgreSQL. Stage and type-check imports and prompt offline. Reuse [RC1 evidence](../bsg-06/README.md). No Bolt generation requests are needed.
2. **Bolt operator, read-only first.** In one console session collect all identity fields above, migration ledger and schema, role visibility, package settings, secret presence only, gateway limits, backups, log retention and scheduler capability. Use [01-inspect.sql](01-inspect.sql) and the history procedure below. Do not paste credentials, answer data or raw logs into GitHub, chat or a Bolt prompt.
3. **After separate managed change approval.** Use an existing isolated target with ingress restricted, AI false and no provider egress. If isolation is unavailable, stop before writes. Record owner, maintenance window, rollback operator and recovery point. Apply only missing verified migrations. Test the restricted Edge artifact with [the smoke procedure](#managed-smoke). Do not expose an originless public writer as a staging mechanism.
4. **Separate successor review.** Production binding, trusted identity integration and accurate connected disclosures require source changes. Requalify their exact SHA with BSG-05. Management gates public deterministic traffic separately from IQ-06 provider qualification and eventual inference. No action here enables either.

## Local verification and results

Run from a full checkout of this preparation branch with RC1 history. Use Bash, Git, sha256sum, Deno 2, Node 24, pg 8 on NODE_PATH and local PostgreSQL tools. No managed credentials required. The verification script stages only hashed dependencies and does not start the listener.

```sh
bash docs/iq-07/verify.sh
# Disposable local cluster only, as a non-root user
set -eu
socket=$(mktemp -d /tmp/iq07-XXXXXX)
initdb -D "$socket" -A trust -E UTF8 --locale=C
pg_ctl -D "$socket" -o "-k $socket -c listen_addresses=''" -l "$socket/log" start
trap 'pg_ctl -D "$socket" stop' EXIT
node docs/iq-07/rehearse.cjs "$socket"
```

Executed locally with Node 24.22.3, Deno 2.9.9, pg 8.23.1 and PostgreSQL 19.0 from the embedded 19 beta package. All 14 SHA-256 comparisons, offline import, prompt and routing checks passed. The fresh Unix-only cluster passed inspection, synthetic ledger query, rollback then commit of authority DDL, detection of an enabled fixture flag, emergency disablement, monitoring, overdue assessment and rate event cleanup, disabled handler smoke through service_role SQL, zero usage and scoped deletion. Clusters stopped. The ledger was synthetic and direct SQL replaced PostgREST. No managed environment was inspected or altered.

## Migration decision and execution

**Read-only discovery.** Execute 01 with owner-level catalog visibility. If supabase_migrations.schema_migrations exists, confirm its columns and use [02-history.sql](02-history.sql). Otherwise export the Bolt migration history through its read-only UI. Record versions, order, success, timestamps, applied source IDs and checksums where available. Reconcile out-of-band SQL and later migrations. Compare exported SQL to [SHA256SUMS](SHA256SUMS). If normalization changed bytes, require a reviewed semantic diff and matching catalog definitions. Missing history or partial application means stop and reconcile with the owner. Do not edit the ledger to force a match.

| Version | Decision |
|---|---|
| 20261120081124 | Historical contact table. Inventory only. Current consultation code uses Formspree. Never apply this migration as an assessment prerequisite. |
| [20261215192317](../../supabase/migrations/20261215192317_create_assessment_infrastructure.sql) | Base three assessment tables. Apply only if both history and objects are absent and the approved change covers initialization. Existing tables require complete schema equivalence. Check the singleton exists with id 1 and ai_enabled false before proceeding. |
| [20261216000000](../../supabase/migrations/20261216000000_assessment_authority.sql) | Apply once after base verification. Exact RC1 SHA-256 f7c24bf7d4b99d8452883667d358c33064a21f37bbdfc425cd771984e15d87b5. An older backend revision used the same version. If present, compare the legacy submit branch, full function bodies and constraints. Skip an exact match. For drift require a separately reviewed forward migration with a new version. |

**Compatibility.** Require a supported release with native pg_catalog.gen_random_uuid(), PL/pgSQL, JSONB, timestamptz, row locking, data-modifying CTEs, partial indexes, transactional DDL, RLS and SECURITY DEFINER. PostgreSQL 13 introduced the native UUID generator, but version alone cannot establish support. Rehearse on the actual managed major version. Check public schema resolution for unqualified base objects, role existence, schema usage, object ownership, no untrusted schema creation or unsafe role inheritance, and that function owners can perform intended operations under effective RLS. Review policies, triggers, outbound and inbound FKs, dependent consumers, active writers, table sizes and space for new indexes. Authority changes usage nullability and revokes direct service writes. Existing consumers must tolerate both. Block on conflicting legacy writers, locks, or cascade surprises.

**Approved execution only.** Export baseline grants, function definitions and deployment revisions. Verify an encrypted recovery point and a tested isolated restore with an agreed recovery window. Drain assessment traffic. Use the existing Bolt migration runner and its normal history recording. Select individual pinned files in order. Avoid a blanket push, reset, or re-running all SQL. Require atomic execution per file, with lock and statement limits sized from rehearsal (local example 3 s and 60 s). For a runner with explicit transaction support, the authority unit is BEGIN, SET LOCAL lock_timeout and statement_timeout, exact authority file, [03-check.sql](03-check.sql), then COMMIT only on success. Use ROLLBACK on error. With a runner-owned transaction do not nest BEGIN or append extra migration text. Run 03 as a separate immediate acceptance check under closed ingress and record the runner's actual transaction behavior.

Repeat 01 and history export after each change. Compare to approved delta, including all four RLS flags, validated constraints, no unexpected overloads or default grants, and fixed pg_catalog, pg_temp search path plus UTC. Require only service_role RPC execution apart from owner/admin, service_role SELECT/UPDATE on config only, and no anon/authenticated table or column rights. Inspect effective inherited privileges and PUBLIC grants. Verify REST schema refresh and service-only access to /rest/v1/rpc/assessment_v012 and assessment_cleanup_v012. Test real denials in isolation with synthetic records and rollback. Never probe a live cleanup RPC with NULL. Reject stale grants, unexpected exposure or missing schema cache entries.

## Edge package and server settings

Use supabase/functions/generate-assessment-recommendations/index.ts and sibling service.mjs. Keep the repository-relative layout of shared/assessment/v1/{contracts,deterministic,intelligence}.mjs and shared/intelligence/v0.1.2/{output.schema.json,validate.mjs,prompt.md}. Compare every staged file to the manifest. Verify the managed packager supports parent-directory imports, JSON import attributes, ES modules, top-level await, Web Streams, crypto.subtle, AbortSignal.any and Deno file reads. Inspect the actual build manifest for supabase/config.toml static_files entry ../shared/intelligence/v0.1.2/prompt.md and verify that ../../../shared/intelligence/v0.1.2/prompt.md resolves from import.meta.url in the deployed layout. Check the prompt hash in a restricted packaging test with no provider access. The entry catches a failed read and substitutes an empty prompt. Disabled smoke alone cannot prove availability. If the packager excludes shared files, stop for a reviewed packaging successor.

| Setting | Required state |
|---|---|
| SUPABASE_URL | Verified API base for the same target. Confirm the REST path is rooted at /rest/v1. |
| SUPABASE_SERVICE_ROLE_KEY | Server vault only. Confirm support for apikey plus Bearer headers and RPC access. Never embed a service credential in frontend variables. Rotate on exposure. |
| OPENAI_API_KEY | Withhold from the isolated qualification function or enforce provider egress denial. Do not remove shared production secrets. Confirm only presence and scope for future IQ-06. |
| ASSESSMENT_OVERALL_MS | Default 25000, valid positive integer up to 25000. DB lifetime 25000 ms, provider cap 15000 ms. Test gateway timeouts, cold start and 5 s stream/RPC limits under controlled delay. |
| ASSESSMENT_VERIFIED_ORIGINS | Empty denies browser origins. Only verified exact https://buildsetgrow.com and optionally https://www.buildsetgrow.com, comma separated, no slash or wildcard. No preview domains. |
| assessment_ai_config | Require one disabled row. Inherited gpt-4o-mini and 1024 tokens are unqualified defaults. Adapter caps output at 8192. Spend columns do not enforce a budget. |

**Access controls.** verify_jwt=false is intentional for anonymous assessment. CORS is not authentication. Requests without Origin reach the handler, including when the allowlist is empty. Require a verified gateway deny switch and restricted test ingress before deploying. Check body caps, sensitive logging defaults and upstream abuse controls, including malformed traffic that never reaches SQL.

**Transport.** Keep VITE_ASSESSMENT_TRANSPORT unset. The only opt-in is fixture on loopback. No production URL switch exists. A separately approved successor must bind createTransport to the exact verified HTTPS function URL (normally /functions/v1/generate-assessment-recommendations) with POST JSON, no cookies, redirects, caching or client secrets. Confirm CORS preflight and browser-readable retry behavior. RC1 returns Retry-After plus a JSON delay but does not explicitly expose the header cross-origin. Verify the JSON path. Remove fixture labels and revise local-only privacy copy for connected use before enabling. Preserve explicit review, decline, sample and reset behavior.

**Rate controls.** Default rolling minute limits are 30 new, 120 recovery/replay globally, 10 and 30 per verified client, three active claims. Existing entry supplies neither identity nor HMAC secret. No environment variable alone enables client limits. Require a trusted platform assertion with spoofable headers stripped, normalized identity supplied out of band and a dedicated high-entropy server secret passed to service as secret. Pass the verified identity as the handler's second argument. Store only HMAC-SHA256. Test missing identity global fallback, shared network fairness, rotation and counter expiry. Never trust caller forwarding headers. Record explicit residual-risk acceptance if operating globally only.

## Managed smoke

After identity, backup, migration, package, disabled flag and restricted ingress gates pass, use one approved synthetic run. [smoke.mjs](smoke.mjs) exports smoke(send, origin) with no configured host. The operator supplies a restricted Node 24 adapter equivalent to options => fetch(verifiedFunctionURL, options), pinned to the approved URL, and one verified origin. Never install this adapter in the public client. Do not enable request logging. Run once and retain the returned UUID only in the protected cleanup session.

1. Require allowed OPTIONS 204, disallowed OPTIONS 403, GET 405, malformed shape 400, exact no-store and origin behavior.
2. Absent recover must return generic 404. Submit, recover and replay must return 200 with the same UUID and digest, locally correlated deterministic results, AI_DISABLED, null intelligence and zero usage rows. Expected annual hours 540 and labor-time equivalent USD 13,500.
3. Changed context under the same capability must return 409 on submit and 404 on recovery without content. Stop on any divergence or unknown write. Never retry a submit after a timeout. Recover only with the original in-memory capability. If lost, reconcile in the restricted operator session.
4. Verify one synthetic parent, no generation or provider traffic, and expected aggregate counters. After deletion approval bind that specific non-null UUID to the cleanup procedure below. Verify absence. Confirm the default public build still sends no assessment traffic. Verify contact navigation without sending a real inquiry.

## Operations and rollback

- Run [04-monitor.sql](04-monitor.sql) as an authorized owner. Correlate aggregate gateway status counts and latency with DB activity. Capture no URL queries, bodies, raw IP, capabilities, free text, credentials or model output. During the change watch continuously, then review at 5 and 30 minutes and after the first retention cycle. Any unexpected dispatch, access, duplicate claim, data leak, mismatched digest or failed smoke stops rollout immediately. Investigate any overdue attempt, rising 429/503 counts, lock waits or latency approaching the deadline. Reconcile via permitted reads. Never restart inference.
- **Retention.** Before accepting data assign a named operator and backup or existing Bolt-supported scheduler. Require an approved cadence and evidence of timely deletion at 90 days and 24 hours. Measure sweep lag and escalate failed or missed runs. Read expiry is not erasure. Preview due counts with 04. The NULL sweep includes legacy rows, so confirm scope and any holds first. Under separate deletion authority execute SELECT public.assessment_cleanup_v012(NULL::uuid) once. Record UTC, parent count, event deltas and post-check. It removes child usage before parents and expired rate events in one transaction. The return value counts parents only. For individual deletion use a verified non-null UUID with a parameterized SELECT public.assessment_cleanup_v012($1::uuid) WHERE $1::uuid IS NOT NULL. Reject missing identifiers before SQL. Verify parent and usage absence. Do not promise deletion from backups or providers.
- **Emergency.** Incident lead closes ingress first, restores the local-only client and runs [05-disable.sql](05-disable.sql) under authorized ownership. Confirm disabled from a second session. This prevents new claims, not writes or already issued calls. Block provider egress if needed. Drain in-flight requests and reconcile ambiguous outcomes. Observe recovery and usage after deadlines. Purge cached client assets and verify old tabs cannot submit.
- **Rollback.** Abort open DDL transactions. After commit keep the additive schema, restore the known-good isolated site/Edge revision only if compatible with revoked table grants, otherwise keep the route closed. Never restore the old connectivity mock as a working assessment, drop tables, reverse nullability over unknown usage, regrant public access or mark migrations unapplied. For data corruption preserve evidence, restore the approved snapshot to an isolated target, reconcile intervening writes, retention and deletion requests including unrelated data, then obtain separate cutover approval. Verify history, grants, disabled flag and local-only behavior before handback.

See [qualification and sign-off](gates.md) for required negative cases and evidence.

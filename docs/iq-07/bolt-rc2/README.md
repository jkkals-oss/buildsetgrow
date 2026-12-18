# IQ-07B · RC2 Bolt operator instructions

**HOLD after publication.** No managed action or endpoint is authorized by this packet. BSG-05 qualification is separate. The ZIP is an offline handoff for a later approved window. Never run the SQL directory as a batch or upload the ZIP as a function.

| Source | Frozen Git revision |
|---|---|
| Accepted engineering candidate | `b81269d1db2b478e485da52dda8bd3120a71d5f8` |
| Preserved IQ-07B RC1 package | `c44897225ca933c30959347c5ddee818f2324279` |
| Original IQ-07 controls | `09f87f25c100d07173ecbb2a5368e46da0f08101` |

## 1 · Verify the handoff offline

Compare the ZIP digest with the published value before extraction. Use an empty directory. From the directory containing both downloads run the following.

```sh
sha256sum -c IQ-07B-RC2.zip.sha256
mkdir iq07b-verified
python3 -m zipfile -e IQ-07B-RC2.zip iq07b-verified
cd iq07b-verified
sha256sum -c SHA256SUMS
```

Require 27 successful checks. The root SHA256SUMS covers every other ZIP entry. RC2-SOURCE.sha256 is the complete 14-file candidate manifest for comparison in the frozen **source checkout**. Four reference files are deliberately excluded from execution inputs (contract, deployment metadata, contact and base migrations). Only the following two runtime files changed from the RC1 handoff. The authority migration, config and six shared dependencies are unchanged.

| Edge file | SHA-256 |
|---|---|
| index.ts | `0344fb474381ae8e91a73fac8ab746f3478e6409dc99a13b1d41851e85058065` |
| service.mjs | `1a41d9ae88e19a41a8fae1025a6eba4724cc5b223155785dd3d4d21f83ce23bc` |

SQL 01–05 and smoke.mjs are under `docs/iq-07/`. SQL 10–34 and local evidence are under `docs/iq-07/bolt-rc2/`. Stop on any discrepancy. Keep a restricted evidence record with approver, UTC window, operator, target, revision, hashes, before/after checks, incident owner and decision. Exclude credentials, request bodies, personal fields, capabilities and raw identifiers from logs.

## 2 · Reconcile the target before any write

The accepted RC1 packet recorded the following historical read-only inspection. No live inventory was performed for RC2. Recheck for drift in the same Bolt operator session before execution.

- Production origin https://buildsetgrow.com only. No www or wildcard approval. Database mzbsvfmzlxouzrwgaleo on PostgreSQL 17.12 aarch64. Edge project 73071816, function generate-assessment-recommendations, ID 23f9b656-4497-47d5-8011-3561a742166e, ACTIVE, verify_jwt false.
- Previously reported deployment digest cab61c3903c6c6db302d29e19aa71dc26a4fe6980ba10cd19aceae3d3adf0d4d agrees with deployment metadata. The main branch index.ts raw SHA-256 at 3d9216e92a03378a6f521f9f23e29ace753e2301 is bad24911666fdc4c0c6389b13576e866d91a3a8286b131b14f471b4d83be2a9a. Do not assume equivalent digest methods. Capture a restorable Bolt revision and confirm artifact identity before replacement.
- Applied versions 20261120081124 and 20261215192317 match the expected history. Leave both unchanged. Authority version 20261216000000 is absent. All three reported assessment RLS settings, absence of client grants/policies and absence of existing public SECURITY DEFINER functions fit the prerequisites. No full catalog or singleton values were supplied. Check those before any write.

| Object | Reported service_role before | Expected after |
|---|---|---|
| assessment_responses | SELECT, INSERT, UPDATE | No direct access |
| assessment_ai_usage | SELECT, INSERT | No direct access |
| assessment_ai_config | SELECT, UPDATE | SELECT, UPDATE |
| assessment_rate_events | Absent | No direct access |
| assessment_v012(jsonb), assessment_cleanup_v012(uuid) | Absent per expected baseline | EXECUTE for service_role and owner only |
| contact_submissions | Historical infrastructure | No change to data, RLS, policies or ACL |

Require the following prerequisites in a single authorized operator session.

1. Verify project mapping, Edge ID, live artifact identity and a compatible restorable revision. Record the previous revision separately from source hashes. Confirm a tested encrypted backup and isolated restore, rollback owner, maintenance window, bounded lock/statement timeouts and history-recording transaction semantics. Freeze assessment config and drain writers. Close gateway ingress including direct and originless access. Deny provider egress. Keep the website local. Leave contact service available.
2. Run 01-inspect.sql. Run 02-history.sql only with a readable version ledger, otherwise use verified Bolt history. Confirm existing contact and base versions above and the absence of authority version 20261216000000. Stop on missing, conflicting or partially applied versions. Never replay contact or base DDL. Compare the installed base to source digest `14556e502e4af4dc1f87e6af1afc77ac2bef36af59ee0f36cdfc770f19160061`.
3. Run 10-before.sql as owner on PostgreSQL 17.12. Require one disabled AI config row, expected columns, RLS, empty assessment policies and expected grants. Inspect defaults, nullability, unique keys, FKs, triggers, views, overloads, effective membership, schema creation rights, locks and any direct-write dependencies. Requalify any version or catalog drift. Run 15-contact.sql before and after each change. Compare ACL, RLS, policies and aggregate counts, accounting for legitimate concurrent submissions. Keep contact_submissions and Formspree untouched.

## 3 · Authority migration only after explicit approval

Select only `supabase/migrations/20261216000000_assessment_authority.sql` with SHA-256 `f7c24bf7d4b99d8452883667d358c33064a21f37bbdfc425cd771984e15d87b5`. Apply once through the approved ledger runner in one transaction. Use measured timeouts. Run 03-check.sql and 20-after.sql inside the transaction where supported, rolling back on any error. For runner-controlled commits execute both immediately afterward with ingress closed. Repeat 01, history and 15. Verify PostgREST schema visibility and effective anon/authenticated denials, including column grants, and service-only RPC access in isolation. Do not run disposable suites or a NULL cleanup probe on a managed target.

## 4 · Edge handoff with both gates closed

Under separate deployment authority, select only `generate-assessment-recommendations`. Preserve the following archive-root paths.

- `supabase/config.toml` and `supabase/functions/generate-assessment-recommendations/{index.ts,service.mjs}`
- `shared/assessment/v1/{contracts,deterministic,intelligence}.mjs`
- `shared/intelligence/v0.1.2/{output.schema.json,validate.mjs,prompt.md}`

Require verify_jwt=false, restricted gateway enforcement and static_files including ../shared/intelligence/v0.1.2/prompt.md relative to supabase. Verify the six shared files in the build manifest and runtime resolution of ../../../shared/intelligence/v0.1.2/prompt.md from index.ts. Its SHA-256 is `c38be8521cbc8892a77facbe4aea0447c9a07a8cbda797882dc22fc030fb4d81`. Stop on missing prompt, changed files, single-file deployment requirements or unsupported parent paths. Do not inline or regenerate the function.

| Gate | Required handback |
|---|---|
| Ingress | ASSESSMENT_INGRESS_ENABLED absent or false. Only exact lowercase true opens RC2. Recycle workers on changes. Keep ASSESSMENT_VERIFIED_ORIGINS empty. CORS cannot block originless writes when open. |
| Inference | ai_enabled=false verified independently. Deny provider egress. Leave OPENAI_API_KEY untouched. No IQ-06 credentials. Confirm target and service-role scope through protected metadata only. |
| Browser | Leave VITE_ASSESSMENT_TRANSPORT and VITE_ASSESSMENT_ENDPOINT unset. VITE_ASSESSMENT_DISABLED=true forces local fallback. No production pin, website deployment or fixture mode. |
| Limits | Provider 15,000 ms, lifetime and overall 25,000 ms. Global 30 new and 120 replay per minute, three active claims. Client 10/30 requires trusted gateway identity and HMAC in a successor. Do not trust forwarding headers. |

Record the new revision, deployment digest and operator evidence only after authorized deployment. Test closed ingress first with isolated direct-to-handler probes. Expect 503 INGRESS_DISABLED and no-store even for OPTIONS and originless POST, with zero database or provider calls. A gateway may deny earlier. Verify both boundaries separately.

**Conditional synthetic smoke.** Skip while ingress is closed. Only after separate restricted-ingress and synthetic-write approval, isolate the route to testers, verify the exact HTTPS destination and allow only https://buildsetgrow.com. Temporarily opening the Edge switch for this test requires explicit approval. Keep inference off and browser transport unbound. Use Node 24 and smoke(send,origin) from smoke.mjs with an operator-supplied adapter forwarding options unchanged to the verified destination. No redirects, retries or body logs. Expect OPTIONS 204/403, GET 405, malformed 400, absent recovery 404, submit/recover/replay 200 with identical snapshot and AI_DISABLED, changed answers 409/404. Confirm one parent, no AI usage or provider calls. Keep the UUID private. Under scoped deletion approval use a bound non-null UUID with `SELECT public.assessment_cleanup_v012($1::uuid) WHERE $1::uuid IS NOT NULL`. Verify removal. On every exit close ingress, clear test origins, recycle workers and repeat closed-state checks. Stop on ambiguous writes.

## 5 · Daily retention and disclosure

**Separate scheduling and deletion approval required.** No extension installer is included. The prior inspection reported no pg_cron, pg_net or jobs. Run 30-capability.sql read-only. Require authorized pg_cron availability, preload, UTC scheduler zone (UTC, GMT, Etc/UTC or Etc/GMT), correct database, active background workers, spare capacity, job logging, full job visibility and authority to schedule as the dedicated role. Session timezone alone cannot set the scheduler clock. pg_net is unnecessary. Stop if any prerequisite is absent. Escalate to the platform owner for an approved equivalent controlled daily sweep before claiming operational retention.

Run 04-monitor.sql and review legacy scope, holds, backlog, runtime and lock impact first. The NULL sweep affects **all due assessment records**, including legacy data, linked usage and expired rate events. It shares the config lock with submissions. Confirm no conflicting job or external scheduler. Require a protected private schema excluded from API exposure, a passwordless LOGIN NOINHERIT worker without external login path, memberships or public creation rights, and reviewed owner/default privileges.

After approval only, run 31-schedule.sql once. It registers one active `bsg-assessment-retention-v012` job as `bsg_retention_v012` at `0 3 * * *` (03:00 UTC daily). The private no-argument wrapper runs the existing cleanup transaction. The worker has no direct application table or public RPC access. Never put tokens in the job.

Use 32-watch.sql and 04-monitor.sql after registration and after each expected run. Check a single active job, exact database, zone, user, command and schedule. Observe two actual daily successes before operational sign-off. Interpret the first due time relative to installation. Alert on drift, duplicates, failures, missing success after the approved completion tolerance, overdue backlog, lock contention, unexpected usage, 5xx or latency. Escalate to the named owner and backup. Bound job history under approved housekeeping. Record sanitized counts, times and status only.

**Disclosure for review before connected release**

> Submitted assessments expire for recovery after 90 days. Assessment records and linked usage become eligible for deletion then. Abuse-prevention events become eligible after 24 hours. Cleanup is scheduled daily at 03:00 UTC. Normally deletion occurs at the next run, up to another day plus processing time after eligibility. Failures can delay deletion. Provider and backup retention may differ. Starting over or clearing your browser does not delete submitted records. Contact BuildSetGrow through the Privacy Policy to request deletion. Consultation is separate.

Under normal operation allow approximately 91 days for assessments and linked usage, and 48 hours for abuse events, plus processing time. These are not guaranteed maximums. Usage follows its parent’s creation time. The one-minute abuse calculation window is distinct from event retention. Check the connected notice and privacy policy against actual scheduler, processor, backup, incident and deletion practices before activation. The ZIP contains no frontend changes.

## 6 · Emergency shutdown and rollback

Close gateway ingress first. Remove ingress enablement, recycle workers, restore the verified local-only client and invalidate caches. Block provider egress. Under emergency authority run 05-disable.sql and verify ai_enabled=false from a second session. Drain and reconcile in-flight work. Confirm zero new writes, claims and provider calls. A frontend change alone cannot stop old clients.

Before migration commit use ROLLBACK. After commit retain additive schema and revoked privileges. Restore only a verified compatible Edge revision behind closed ingress or leave the route closed. Never substitute a connectivity mock. For scheduler rollback run 33-unschedule.sql, confirm worker drain and then run 34-remove.sql. Do not remove extensions or unrelated jobs. Unscheduling cannot recover deleted data. For corruption restore in isolation and reconcile contact writes, holds, retention and deletion requests before any approved cutover. Repeat contact, grant and disabled-state checks. Document residual risk and stop for Management disposition.

## Local verification

See results.txt for scope. In the source checkout, use bash docs/iq-07/bolt-rc2/verify.sh for package verification. Rehearse only with local PostgreSQL 17.12 and pg_cron binaries, Node 24 and pg 8.23.1 on a disposable host. Run local.sh with rehearsal, wrong-zone and then no arguments in separate invocations. The test harness is excluded from the archive.

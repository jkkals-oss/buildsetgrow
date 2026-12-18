# BuildSetGrow RC3 · integrated commercial successor installation and acceptance

**HOLD — source integration only.** The previous Bolt-RC3-014 ZIP and SOURCES.sha256 are historical; neither establishes readiness of this successor. Do not install that archive as the corrected release. See [integrated handoff](commercial-integrated.md) and [source manifest](commercial-integrated-sources.json).

Use the exact release in RELEASE.txt. This handoff supersedes the earlier connected installation instructions. Management retains authority over hosted changes, real testing and publication. This candidate is closed. No model invocation is required for the procedure below.

## 1. Verify and contain

1. Check the ZIP sidecar and unpack privately. Run `sha256sum -c SHA256SUMS` inside it. In the matching checkout run `sha256sum -c docs/rc3/final/SOURCES.sha256`. Use the locked npm dependencies. The older manifests refer to their historical commits.
2. Confirm owner, project reference, function invocation URL, canonical browser origin after redirects and backend SUPABASE_URL independently in Bolt. The project ref must be 20 lowercase letters or digits. The exact destination is `https://<verified-ref>.supabase.co/functions/v1/generate-assessment-recommendations`. Select exactly one of `https://buildsetgrow.com` or `https://www.buildsetgrow.com`. No alternate hostname, credentials, port, query, preview URL, fragment or redirect. Stop on unresolved identity. The PDF contact target https://buildsetgrow.com/#contact was checked against the public homepage and its contact section. That does not authorize any assessment endpoint.
3. Preserve installed function bytes, web build, secret references without values, project settings, grants, owner, function definitions, ledger, config row 1, aggregate record counts and usage state privately. Stop automatic synchronization and migration application. Retain the closed website or use local-only/ as the site root with the included SPA rewrite. Never serve the archive root.
4. Keep ASSESSMENT_INGRESS_ENABLED=false, ASSESSMENT_PROVIDER_ENABLED=false, ai_enabled=false and the web transport off. Disable all other writers. Verify retirement of previous workers, no open claims, and reconcile any uncertain dispatches. No new keys or projects. Stop on drift or evidence of active use.

## 2. Database order under separate approval

Compare definitions and constraints, not just migration timestamps. Do not replay foundation migrations or automatically change migration history. Use the existing owner and verify search_path, SECURITY DEFINER and service-role-only execution. Save pg_get_functiondef for public.assessment_v013(jsonb), public.assessment_v012(jsonb) and public.assessment_cleanup_v012(uuid). Confirm the legacy wrapper delegates to assessment_v013. Check the provider service has no direct table writes. Inspect usage rows with unknown or missing costs before enabling anything.

1. **20261218000000_commercial_binding.sql**. Only if the old v0.1.3 prompt 54e913dbec0b11b13f51fa0c03415e7e4047f3b2 and validator 838ddbacc6b718d3efb17e7789de37ef82e7967e are still bound, verify the entire previous RPC and apply the exact commercial transaction once. It requires disabled AI and one prior declaration. If commercial binding already exists, verify and skip. Require the accepted v0.1.3 prompt b4399ded548a129cbe29f71918a42d94ebefc5d8 and validator a858480143328d9f2f5b2e8294df5143bcfc7954.
2. **20261219000000_ranges_and_budget.sql**. Once only after step 1. Review the full replacement RPC against the deployed definition. The transaction locks configuration, checks prior binding, disabled AI and drained claims. It expands the version constraint and active index, adds nullable tariff approval and expiry, supports metered usage and replaces the cleanup and shared claim functions. Existing usage previously required zero reservation and null actual cost. Assessment linkage is now nullable to preserve financial holds after erasure. No new schema, table, migration replay, historical answer conversion or configuration activation.
3. **20261220000000_personalization_eligibility.sql**. After the exact metered authority of step 2, verify the whole prior RPC body, disabled AI and drained claims. Apply once only under separate approval. The migration verifies the exact preceding function body and patches the presence gate; no historical records or spending holds are rewritten. If already applied, verify the complete successor definition and grants and skip. Direct ineligible valid inputs retain deterministic storage without claims or usage reservations; existing recovery is unchanged. Stop on partial or unknown state.
4. Check counts, grants, retention and historical snapshot identities. Verify the 0.1.4 declaration against integration.json including all three blobs. Confirm both tariff settings are null and all gates remain off. If already at 0.1.4 verify all postconditions and skip only the individually verified completed steps. Stop on partial or unrecognized state.

## 3. Closed install and destination-bound frontend

Only after regenerated package equivalence and separate approval, install only connected/index.ts and connected/runtime.mjs as siblings in the existing generate-assessment-recommendations function. Merge only its supplied verify_jwt=false config stanza. Keep server-only credential references private. The closed/ pair hard-disables ingress regardless of environment. Do not deploy source.ts directly. Test closed POST and OPTIONS directly with synthetic bodies, expecting 503 SERVICE_UNAVAILABLE, no-store, no CORS allowance and zero database or provider activity.

Use frontend/ or the exact checkout with Node 24 and npm ci. An ordinary build has no approved endpoint. For an authorized private connected build use a separately reviewed JSON pin outside the checkout with fields endpoint and origin containing the verified literals. Have an independent reviewer check the environment URL against the project console. Keep all other VITE variables absent. The endpoint becomes public in browser code.

```sh
export VITE_ASSESSMENT_TRANSPORT=production
export VITE_ASSESSMENT_DISABLED=false
export VITE_ASSESSMENT_ENDPOINT="$VERIFIED_FUNCTION_URL"
node docs/rc3/connected/web.mjs "$PRIVATE_PIN_FILE" "$NEW_PRIVATE_DIRECTORY"
```

Hash and retain the build privately. Keep the production website local-only until separately authorized. Set ASSESSMENT_VERIFIED_ORIGINS to the identical single origin. Global-only limits remain in force. Never trust forwarded client identity. Origin checks are browser controls and do not authenticate a caller.

## 4. Timing and paid admission

With explicit configuration approval, change provider_ms and lifetime_ms together on disabled assessment_ai_config row 1. Require exactly one row matching the saved baseline. Check the changes before refreshing workers. Keep the provider switch and ingress off.

| Control | Candidate | Reported prior or rollback |
|---|---:|---:|
| provider_ms | 120000 | 15000 |
| lifetime_ms | 135000 | 25000 |
| ASSESSMENT_OVERALL_MS | 140000 | saved value or unset for 25000 |
| Compiled client window | 160000 | 160000 |
| Daily and monthly USD | 1 and 10 | 1 and 10 |
| Model and maximum output | gpt-6.3-astra and 8192 | gpt-4o-mini and 1024 |
| approved_tariff and tariff_until | null until separately approved | null |

The 140 s server window allows 5 s for ingress, 5 s per initial and finish RPC, 120 s for provider and about 5 s for remaining work. The claim has 15 s beyond provider time. Measure the remaining 10 s gateway margin, including cold starts. Bolt reported a 150 s idle gateway, 150/400 s worker wall times, 2 s CPU and 256 MB memory. Paid worker time does not extend gateway idle time.

### Tariff decision

[OpenAI API pricing](https://developers.openai.com/api/docs/pricing) and [Astra model documentation](https://developers.openai.com/api/docs/models/gpt-6.3-astra) list short-context Standard USD per million tokens of 8 input, 0.40 cached, 10 for 30-minute writes, 20 for 12-hour writes and 40 output. Long pricing starts above 272,000 input tokens. The candidate requests default service tier, medium reasoning, text only, no tools, no retries. No allowance for fast tier, regional surcharge or other fees.

**Before authorizing paid claims**, confirm exact model ID, default tier, rates, cache categories, reasoning counted within output, absence of surcharges and the maximum billable input for this payload format. The Edge rejects serialized provider bodies over 28,672 UTF-8 bytes. The policy allows 32,768 input tokens including 4,096 for provider framing beyond one token per serialized byte. This framing allowance is an engineering assumption, not a published provider guarantee. If the ceiling or tariff cannot be substantiated, keep approval null and provider disabled. Do not use sample averages or dashboard alerts as a substitute. Reprice and requalify on changes.

Only after those checks and explicit paid authorization, set model and max_output_tokens to the candidate pair, approved_tariff to astra-standard-v1 and tariff_until to a reviewed finite UTC expiry. The approval attests to all the above assumptions. Expiry must exceed the full 140 s execution window. Missing, expired, incompatible or oversized configurations fail closed. Provider, database AI and ingress switches are separate. No bulk enablement is included here.

The reservation is (32,768 × 20 + 8,192 × 40) / 1,000,000 = **$0.983040**. Expect at most one outstanding generation at launch. Even after completion another maximum reservation fits today only if other counted cost is at most $0.016960. Daily availability can therefore be very limited. Lowering the hold requires a newly verified ceiling. The ledger covers this claim path only. Independently exclude bypass callers and account for other project usage.

Admission locks configuration at READ COMMITTED and writes the usage row with its claim before dispatch. Actual reconciliation requires consistent model, tier, completed envelope, input/output totals and full cache breakdown. Charge uncached input, cached reads, short and long writes once each, plus output including reasoning, rounded up to microdollars. Otherwise hold the full amount. A priced outcome replaces the hold for admission without erasing its original amount. Count completed charges by the later creation or finish time and roll unresolved holds across every UTC day and month. Unpriced historical unknowns block paid use. The global submission, recovery and active limits still apply. Budget fallback stores the deterministic result with AI_UNCONFIGURED and no paid attempt.

To reconcile an unknown, keep paid admission closed. Match the usage row and any provider evidence, lock configuration then the row, and independently verify exact final cost or proof of no dispatch. Record verified actual_cost_usd and cost_known together in a reviewed transaction, preserve the original reservation, and use a conservative reconciliation timestamp for finished_at. Never set an unknown to zero on age or timeout. Stop and investigate any price or ceiling breach. Cleanup severs customer and attempt links and removes provider references while keeping unresolved financial rows. Review detached unknowns manually. Settled detached rows age out on subsequent retention sweeps.

## 5. Hosted acceptance under separate authorization

Use synthetic records only in existing protected isolated staging. If isolated staging or an approved origin is unavailable, defer the affected test. Keep the provider route blocked, no live key, no actual provider call. Capture redacted statuses, elapsed times, claim and usage counts, grants and artifact hashes only.

1. Verify direct /assessment navigation, reload, local disclosure and opt-out, no sample or local network submission, blank hours selection, all five choices, invalid rejection and no exact-hours entry. On desktop and mobile confirm 4 people, 31–40 hours, 52 weeks, $40 per hour yield 6,448–8,320 hours, $257,920–$332,800 equivalent and 1,612–2,080 hours worth $64,480–$83,200 illustratively. Check local download, revenue caveat, contact URL and both PDF pages.
2. Confirm closed probes. In authorized staging open ingress only for the single reviewed origin, leaving AI off. Approved OPTIONS should return 204 and exact CORS. Wrong, missing, null and lookalike origins should return 403 without storage. Valid POST should return deterministic AI_DISABLED. Deny direct anonymous table and RPC access. Verify global rate and active limits.
3. For authorized no-inference timing tests use the checkout's `sh docs/rc3/connected/mock.sh 80000`. Install only the isolated mock-only pair in staging. Inspect it for absence of provider endpoint and API key lookup. It deliberately substitutes the mock while keeping the service and RPC. Configure staging-only simulated claim settings and a finite test tariff. Do not propagate them to production. The mock lacks billable usage and deliberately leaves a hold. Reconcile it only with independent proof of zero provider egress between isolated test cases.
4. Verify immediate download while pending, one claim and one mock on same-key overlap, validated upgrade, matching personalized PDF, edit/reset invalidation, digest rejection, changed-key-content conflict and recovery of the same terminal state after interruption. Use the original capability while the tab remains open. Reload loses it. Never resubmit an uncertain outcome. Verify a fresh competing request receives deterministic fallback and PDF when the hold consumes available budget.
5. Test separate 119000 and 121000 ms mock cases. Expect completion then timeout fallback respectively. Check expiry fencing, no late settlement, UTC carry and conservative unknown handling. Verify server and gateway limits with protected no-inference delays where available. Inspect CPU, memory and cold-start margin. Confirm zero real usage. Verify earlier exact records recover without new claims. Test rejection of stale provenance and unsupported hours before a paid attempt.
6. Close staging, drain, reconcile holds, disable staging AI, remove mock bytes, restore closed bytes and verify 503. Confirm no exposure, no real charge and no unexpected mutation. Independent review and explicit management approval precede any paid sample or activation.

## 6. Rollback

Close public ingress, provider and database AI immediately. Restore the hard-closed bundle and local-only site. Confirm worker turnover, 503 and no new claims. Drain or fence existing attempts. Preserve reservations, usage, results and backups. Restore saved timing, model, tokens and origin while closed. Clear tariff authorization and expiry. Keep the successor schema and guarded RPC for data-preserving rollback after new writes. Never reopen the old unmetered claim path. Do not revert to an exact-hours submission UI for new records.

Only before any successor writes, under separate database approval, may the owner restore saved prior RPC and cleanup definitions, index and constraints in a reviewed transaction after confirming no newer records or detached rows depend on them. Verify ownership, grants, stored versions and counts. Keep unused additive columns if removal could lose evidence. Revert the commercial binding only if no newer outputs rely on its validator. After successor writes use a forward correction. Never delete history or edit the ledger automatically.

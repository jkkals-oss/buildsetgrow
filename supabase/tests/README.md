# Assessment backend regression

Use a fresh disposable local PostgreSQL cluster, a private Unix socket under /tmp and no TCP listener. The database suites change fixture configuration and delete fixture rows. Never point them at a linked project. Use the OS account as local cluster owner with the default postgres database. Create NOLOGIN roles anon, authenticated and service_role. Apply only the original assessment infrastructure migration followed by the assessment authority migration. No extensions are needed.

From repository root, with Node 24, Deno 2 and pg 8 available to Node, run the following once per clean cluster. Supply the actual private socket directory in place of /tmp/bsgfinal.

```sh
node --test shared/assessment/v1/contracts.test.mjs
node shared/intelligence/v0.1.2/tests.mjs
deno check supabase/functions/generate-assessment-recommendations/index.ts
deno test --allow-read=shared supabase/tests/service.test.mjs
node supabase/tests/authority.cjs /tmp/bsgfinal
node supabase/tests/integration.cjs /tmp/bsgfinal
```

The authority suite uses independent connections. The integration suite uses a rollback transaction with owner fixture setup and service_role RPC calls. It substitutes direct SQL for PostgREST and mocks the provider. The Deno suite needs no network permission.

## Operational gates

Keep AI disabled until separately authorized. The singleton configuration controls enablement, model, token cap (clamped to 8192), concurrency, sliding minute limits and deadlines. The original seeded model and cap are inherited, not qualified selections. Costs stay unknown without verified pricing. The handler requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. A missing OPENAI_API_KEY or unavailable prompt prevents generation. Confirm static file packaging and all pinned artifact identities in the actual runtime.

ASSESSMENT_VERIFIED_ORIGINS is a comma-separated subset of https://buildsetgrow.com and https://www.buildsetgrow.com. Empty configuration denies all browser origins. Originless callers still require valid requests and face global limits. The handler accepts a transport-verified identity and a server-only HMAC secret for client limits. The entry point supplies neither until gateway identity is verified. Never take identity from caller headers.

The service-only assessment_cleanup_v012 RPC takes one target UUID for scoped deletion. Explicit SQL NULL selects the retention sweep across all assessments aged 90 days and rate events aged 24 hours. Verify an existing authorized operator or scheduler, execution frequency and deletion evidence before release. No scheduler is installed here. Read expiry does not prove physical removal or provider and backup erasure.

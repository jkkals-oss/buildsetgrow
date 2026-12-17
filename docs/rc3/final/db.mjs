import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { userInfo } from "node:os";
import { readFileSync as read } from "node:fs";
import { newCapability } from "../../../shared/assessment/v1/contracts.mjs";
import { service } from "../../../supabase/functions/generate-assessment-recommendations/service.mjs";
import { fixture, intelligence } from "./fixture.mjs";
import { prepare } from "../../../shared/assessment/v1/ranges.mjs";
import { binding } from "../../../shared/assessment/v1/authority.mjs";
import legacy from "../../../bolt/assessment.json" with { type: "json" };
const host = process.argv[2];
assert.match(host, /^\/tmp\/db\w+$/);
const { Pool } = createRequire(import.meta.url)("pg");
const pool = new Pool({
  host,
  options: "-c timezone=UTC",
  user: userInfo().username,
  database: "postgres",
});
const sql = async (q, args) => (await pool.query(q, args)).rows;
const call = async (p) =>
  (await sql("select assessment_v013($1) data", [p]))[0].data;
const make = async (f = fixture) => {
  const p = await prepare({ ...f, idempotencyKey: newCapability() });
  return {
    op: "submit",
    version: f.contractVersion,
    answers: p.request.answers,
    confirmed: false,
    configured: true,
    artifacts: binding(f.contractVersion).artifacts,
    key: p.capabilityDigest,
    fingerprint: p.requestFingerprint,
    snapshot: p.snapshotDigest,
    results: p.results,
  };
};
try {
  await sql(
    "create role anon;create role authenticated;create role service_role",
  );
  for (const file of process.argv.slice(3, -2)) await sql(read(file, "utf8"));
  const old = await make(legacy);
  const saved = await call(old);
  for (const file of process.argv.slice(-2)) await sql(read(file, "utf8"));
  assert.deepEqual(await call({ ...old, op: "recover" }), saved);
  assert.equal((await call(await make(legacy))).error, "IDEMPOTENCY_CONFLICT");
  await assert.rejects(
    call({ ...(await make()), answers: { hours: "41" } }),
    /invalid weekly/,
  );
  await assert.rejects(
    call({ ...(await make()), artifacts: {} }),
    /invalid dependencies/,
  );
  const set = (changes) => sql("update assessment_ai_config set " + changes);
  await set(
    "ai_enabled=true,lifetime_ms=135000,provider_ms=120000,model='gpt-6.3-astra',max_output_tokens=8192",
  );
  const deny = async () =>
    assert.equal((await call(await make())).failure, "AI_UNCONFIGURED");
  await deny();
  await set(
    "approved_tariff='astra-standard-v1',tariff_until=now()-interval '1 second'",
  );
  await deny();
  await set("tariff_until=now()+interval '1 day',model='unknown'");
  await deny();
  await set("model='gpt-6.3-astra'");
  // Presence denial must occur even when the service-role caller declares configured.
  const usageBefore = await sql("select count(*) as n from assessment_ai_usage");
  for (const description of [undefined, "", " \t\r\n", "\u00a0\u2000\u2028\ufeff", null, 42]) {
    const fresh = await make();
    if (description === undefined) delete fresh.answers.businessDescription;
    else fresh.answers.businessDescription = description;
    const denied = await call(fresh);
    assert.equal(denied.failure, "AI_UNCONFIGURED");
    assert.equal(denied.claim, null);
    assert.deepEqual(denied.results, fresh.results);
    assert.deepEqual(await call({...fresh, op:"recover"}), denied);
    assert.deepEqual(await call(fresh), denied);
  }
  assert.deepEqual(await sql("select count(*) as n from assessment_ai_usage"), usageBefore);
  console.log("Direct configured RPC: six ineligible descriptions, recovery and replay; zero reservations");
  const race = await Promise.all(Array.from({ length: 6 }, () => make()));
  const rows = await Promise.all(race.map(call));
  assert.equal(rows.filter((r) => r.claim).length, 1);
  assert.equal(rows.filter((r) => r.failure === "AI_UNCONFIGURED").length, 5);
  const i = rows.findIndex((r) => r.claim);
  assert.equal((await call(race[i])).claim, null);
  const usage = () => sql("select * from assessment_ai_usage");
  assert.equal((await usage()).length, 1);
  assert.equal((await usage())[0].reserved_cost_usd, "0.983040");
  await sql(
    "update assessment_ai_usage set created_at=date_trunc('month',now())-interval '1 second'",
  );
  await deny();
  await call({
    ...race[i],
    op: "finish",
    id: rows[i].id,
    attempt: rows[i].claim.attempt,
    failure: "PROVIDER_TIMEOUT",
  });
  await deny();
  await sql("select assessment_cleanup_v012($1)", [rows[i].id]);
  await deny();
  assert.equal((await usage())[0].assessment_id, null);
  console.log(
    "Historical recovery, band and provenance rejection, missing/expired pricing, concurrent 1 of 6, duplicate, timeout, rollover and erasure passed",
  );
  // Isolate remaining cases in this disposable cluster.
  await sql("truncate assessment_ai_usage");
  let calls = 0;
  const provider = async (request) => {
    calls++;
    assert.equal(request.service_tier, "default");
    return Response.json({
      status: "completed",
      model: "gpt-6.3-astra",
      service_tier: "default",
      usage: {
        total_tokens: 1100,
        input_tokens: 1000,
        output_tokens: 100,
        input_tokens_details: {
          cached_tokens: 100,
          cache_write_tokens: 200,
          cache_write_tokens_details: {
            ttl_30m_tokens: 100,
            ttl_12h_tokens: 100,
          },
        },
      },
      output: [
        {
          type: "message",
          status: "completed",
          content: [
            { type: "output_text", text: JSON.stringify(intelligence) },
          ],
        },
      ],
    });
  };
  const handle = service({
    rpc: call,
    provider,
    overallMs: 140000,
    prompt014: read("shared/intelligence/v0.1.4/prompt.md", "utf8"),
  });
  const send = async (body) =>
    await (
      await handle(
        new Request("https://local.invalid", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
      )
    ).json();
  const record = () => ({ ...fixture, idempotencyKey: newCapability() });
  for (const description of [undefined, "", " \t\r\n", "\u00a0\u2000\u2028\ufeff"]) {
    const raw = record();
    raw.answers = {...raw.answers, businessDescription:description};
    if(description===undefined) delete raw.answers.businessDescription;
    const expected = await prepare(raw);
    const denied = await send(raw);
    assert.equal(denied.mode,"deterministic");
    assert.equal(denied.failureCode,"AI_UNCONFIGURED");
    assert.equal(denied.intelligence,null);
    assert.deepEqual(denied.results,expected.results);
    assert.equal(denied.snapshotDigest,expected.snapshotDigest);
    assert.deepEqual(await send({...raw,intent:"recover"}),denied);
    assert.deepEqual(await send(raw),denied);
  }
  assert.equal(calls,0);
  assert.equal((await usage()).length,0);
  console.log("Edge missing and blank descriptions: deterministic fallback, no dispatch or reservation");
  const same = record();
  const duplicates = await Promise.all([send(same), send(same)]);
  assert.ok(
    duplicates.some((r) => r.mode === "ai"),
    JSON.stringify(duplicates.map((r) => [r.failureCode, r.error])),
  );
  assert.equal(calls, 1);
  assert.equal((await usage())[0].actual_cost_usd, "0.012640");
  assert.equal((await send(record())).mode, "ai");
  const denied = await send(record());
  assert.equal(denied.failureCode, "AI_UNCONFIGURED");
  assert.equal(denied.mode, "deterministic");
  assert.deepEqual(denied.results.annualHours, { lower: 6448, upper: 8320 });
  assert.equal(calls, 2);
  await sql(
    "update assessment_ai_usage set created_at=date_trunc('day',now())-interval '1 second'",
  );
  await deny();
  await sql("update assessment_ai_usage set finished_at=created_at");
  // Prior calendar days have consumed $9.50, leaving today's allowance
  // untouched but less than one maximum reservation for the month.
  if (
    (await sql("select extract(day from now() at time zone 'UTC') as d"))[0].d >
    1
  ) {
    await sql(
      "insert into assessment_ai_usage(model,request_status,created_at,finished_at,actual_cost_usd,cost_known) select 'prior','complete',date_trunc('day',now())-interval '1 hour',date_trunc('day',now())-interval '1 hour',0.95,true from generate_series(1,10)",
    );
    await deny();
    console.log("Monthly contention with prior-day completed usage passed");
  }
  await set("monthly_spending_limit_usd=0.98");
  await deny();
  await set("monthly_spending_limit_usd=10");
  await sql(
    "update assessment_ai_usage set created_at=date_trunc('month',now())-interval '1 second',finished_at=date_trunc('month',now())-interval '1 second'",
  );
  const last = await make();
  const open = await call(last);
  assert.ok(open.claim);
  await call({
    ...last,
    op: "finish",
    id: open.id,
    attempt: open.claim.attempt,
    received: true,
    returnedModel: "gpt-6.3-astra",
    usage: { input: 100, output: 20 },
    failure: "INVALID_OUTPUT",
  });
  const unknown = (await usage()).find(
    (r) => r.attempt_id === open.claim.attempt,
  );
  assert.equal(unknown.cost_known, false);
  assert.equal(unknown.actual_cost_usd, null);
  await deny();
  console.log(
    "Handler, one dispatch for duplicate, cache reconciliation, daily and monthly denial, fallback and prior-period release passed",
  );
} finally {
  await pool.end();
}

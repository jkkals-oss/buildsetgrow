// Run after inherited suites on a disposable v012 database only.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { Client } = require("pg");
const host = process.argv[2];
assert.match(host, /^\/tmp\/bsg[a-z0-9_-]+$/i);
const db = new Client({
  host,
  database: "postgres",
  user: require("node:os").userInfo().username,
});
const q = async (sql, args) => (await db.query(sql, args)).rows;
const file = (p) => readFileSync(p, "utf8");
async function run() {
  const { service } = await import(
    "../functions/generate-assessment-recommendations/service.mjs"
  );
  const { sample } = await import(
    "../../shared/assessment/v1/deterministic.mjs"
  );
  const { newCapability } = await import(
    "../../shared/assessment/v1/contracts.mjs"
  );
  const prompt = file("shared/intelligence/v0.1.2/prompt.md"),
    prompt013 = file("shared/intelligence/v0.1.3/prompt.md");
  await db.connect();
  await q(
    "update assessment_ai_config set ai_enabled=true,active_limit=1,global_new=30;delete from assessment_rate_events",
  );
  let legacySubmit;
  let endpoint = "assessment_v012", calls = 0, hold = false;
  const started = Promise.withResolvers(), release = Promise.withResolvers();
  const rpc = async (p) => {
    if (endpoint === "assessment_v012" && p.op === "submit" && !legacySubmit)
      legacySubmit = structuredClone(p);
    await q("set role service_role");
    try {
      return (await q("select " + endpoint + "($1) as body", [p]))[0].body;
    } finally {
      await q("reset role");
    }
  };
  const provider = async (request) => {
    calls++;
    const input = JSON.parse(request.input), v = input.intelligenceVersion;
    assert.equal(request.store, false);
    assert.equal(request.instructions, v === "0.1.3" ? prompt013 : prompt);
    assert.deepEqual(
      request.text.format.schema,
      JSON.parse(file("shared/intelligence/v" + v + "/output.schema.json")),
    );
    if (v === "0.1.3") {
      assert.equal(
        input.context.commercialContext.materiality.status,
        "available",
      );
      assert(
        input.evidence.some((e) => e.id === "metric.labor_cost_revenue_ratio"),
      );
      assert(
        !/annualLaborCostUsd|hourlyRateUsd|idempotencyKey/.test(request.input),
      );
    }
    if (hold) {
      started.resolve();
      await release.promise;
    }
    const text = JSON.stringify({
      contractVersion: v,
      diagnosis: {
        summary: "Wait.",
        primaryConstraint: "none_identified",
        constraintEvidenceRefs: [],
        findings: [],
        unknowns: [],
        conflicts: [],
      },
      disposition: "no_immediate_investment",
      solutions: [],
      sequence: null,
      restraintRationale: "Wait.",
    });
    return Response.json({
      model: "mock",
      status: "completed",
      output: [{
        type: "message",
        status: "completed",
        content: [{ type: "output_text", text }],
      }],
    });
  };
  let touched = false;
  const denied = await service({
    ingress: false,
    rpc: () => {
      touched = true;
    },
    provider,
  })(
    new Proxy({}, {
      get() {
        touched = true;
        throw Error();
      },
    }),
  );
  assert.equal(denied.status, 503);
  assert.equal((await denied.json()).error.code, "SERVICE_UNAVAILABLE");
  assert.equal(touched, false);
  const handle = service({ rpc, provider, prompt, prompt013 });
  const old = {
    intent: "submit",
    assessmentVersion: "1",
    isSample: false,
    highHoursConfirmed: false,
    contractVersion: "0.1.2",
    answers: sample,
    idempotencyKey: newCapability(),
  };
  const next = {
    ...old,
    contractVersion: "0.1.3",
    answers: { ...sample, annualRevenueUsdBand: "100m_plus" },
    idempotencyKey: newCapability(),
  };
  async function send(data, status = 200, h = handle) {
    const res = await h(
      new Request("https://example.invalid", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      }),
    );
    const body = await res.json();
    assert.equal(res.status, status, JSON.stringify(body.error));
    return body;
  }
  const before = await send(old);
  assert.equal(before.mode, "ai");
  const rows = () => q("select * from assessment_responses order by id");
  const original = await rows();
  await q(file("supabase/migrations/20261217000000_assessment_v013.sql"));
  endpoint = "assessment_v013";
  assert.deepEqual(await rows(), original);
  assert.deepEqual(await send({ ...old, intent: "recover" }), before);
  await send({ ...next, idempotencyKey: old.idempotencyKey }, 409);
  await send(
    { ...next, idempotencyKey: old.idempotencyKey, intent: "recover" },
    404,
  );
  await send({ ...next, contractVersion: "0.1.4" }, 422);
  await assert.rejects(
    rpc({ version: "0.1.3", op: "submit", configured: true, artifacts: {} }),
    /dependencies/,
  );
  hold = true;
  const pending = send(next);
  await Promise.race([
    started.promise,
    pending.then(() => assert.fail("missing provider")),
  ]);
  await send({ ...next, intent: "recover" }, 202);
  await send({ ...old, idempotencyKey: newCapability() }, 429);
  release.resolve();
  const result = await pending;
  assert.equal(result.mode, "ai");
  assert.deepEqual(await send({ ...next, intent: "recover" }), result);
  await send({ ...next, intent: "recover", answers: sample }, 404);
  await q(
    "delete from assessment_rate_events;update assessment_ai_config set global_new=1,client_replay=1",
  );
  const client = "a".repeat(64);
  const keyed = service({
    rpc: (p) => rpc({ ...p, client }),
    prompt,
    prompt013,
  });
  await send({ ...old, intent: "recover" }, 200, keyed);
  await send({ ...next, intent: "recover" }, 429, keyed);
  await send({ ...next, idempotencyKey: newCapability() }, 200, keyed);
  await send({ ...old, idempotencyKey: newCapability() }, 429);
  await q("update assessment_ai_config set global_new=30");
  const mismatch = await send(
    { ...next, idempotencyKey: newCapability() },
    200,
    service({ rpc, provider, prompt, prompt013: prompt }),
  );
  assert.equal(mismatch.failureCode, "AI_UNCONFIGURED");
  assert.equal(calls, 2);
  const saved = await rows();
  assert.equal(
    saved.find((r) => r.id === result.requestId).responses.annualRevenueUsdBand,
    "100m_plus",
  );
  await q(file("supabase/rollback/assessment_v013.sql"));
  await assert.rejects(
    rpc({ version: "0.1.3", op: "recover" }),
    /permission denied/,
  );
  endpoint = "assessment_v012";
  assert.deepEqual(await send({ ...old, intent: "recover" }), before);
  assert.deepEqual(await rows(), saved);
  // Exercise the service-only wrapper after direct v013 access is revoked.
  const approved = require("../../shared/assessment/v1/integration.json").runtime["0.1.2"];
  assert.deepEqual(legacySubmit.artifacts, approved);
  assert.equal(legacySubmit.configured, true);
  const fresh = { ...legacySubmit, key: "b".repeat(64) };
  const usage = () => q("select count(*) from assessment_ai_usage");
  const priorUsage = await usage();
  for (const artifacts of [undefined, {}, ...Object.keys(approved).map(
    key => ({ ...approved, [key]: "wrong" }),
  )]) {
    await assert.rejects(rpc({ ...fresh, artifacts }), /invalid dependencies/);
  }
  assert.deepEqual(await rows(), saved);
  assert.deepEqual(await usage(), priorUsage);
  await q("update assessment_ai_config set ai_enabled=false");
  const disabled = await rpc({ ...fresh, configured: false, artifacts: undefined });
  assert.equal(disabled.failure, "AI_DISABLED");
  assert.equal(disabled.claim, null);
  assert.deepEqual(await usage(), priorUsage);
  console.log("legacy wrapper rejected missing, empty and five mismatched identities before claim; disabled path passed");

  if (process.argv[3]) {
    const root = process.argv[3];
    const legacy = await import(root + "/supabase/functions/generate-assessment-recommendations/service.mjs");
    const historical = legacy.service({
      rpc, provider, prompt: file(root + "/shared/intelligence/v0.1.2/prompt.md"),
    });
    assert.deepEqual(await send({ ...old, intent: "recover" }, 200, historical), before);
    const disabledRequest = { ...old, idempotencyKey: newCapability() };
    assert.equal((await send(disabledRequest, 200, historical)).failureCode, "AI_DISABLED");
    assert.equal(calls, 2);
    await q("update assessment_ai_config set ai_enabled=true");
    const submitted = { ...old, idempotencyKey: newCapability() };
    const generated = await send(submitted, 200, historical);
    assert.equal(generated.mode, "ai");
    assert.deepEqual(await send({ ...submitted, intent: "recover" }, 200, historical), generated);
    assert.equal(calls, 3);
    console.log("RC2.1 archived service after rollback: recovery, disabled, configured mock and replay passed");
  }
  console.log(
    "pre-migration recovery, mock RC3, shared limits, rollback passed",
  );
}
run().finally(() => db.end());

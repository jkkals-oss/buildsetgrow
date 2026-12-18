// Disposable Unix socket only. Use after authority.cjs on the same test cluster.
const assert = require("node:assert/strict");
const { Client } = require("pg");
const { readFileSync } = require("node:fs");
assert.match(process.argv[2], /^\/tmp\/[a-z0-9_-]+$/i);
const db = new Client({
  host: process.argv[2],
  database: "postgres",
  user: require("node:os").userInfo().username,
});
async function run() {
  const { service } = await import(
    "../functions/generate-assessment-recommendations/service.mjs"
  );
  const { newCapability } = await import(
    "../../shared/assessment/v1/contracts.mjs"
  );
  const { sample } = await import(
    "../../shared/assessment/v1/deterministic.mjs"
  );
  const prompt = readFileSync(
    __dirname + "/../../shared/intelligence/v0.1.3/prompt.md",
    "utf8",
  );
  await db.connect();
  await db.query("begin");
  assert.equal(
    (await db.query("select count(*) from assessment_responses")).rows[0].count,
    "0",
  );
  await db.query(
    "update assessment_ai_config set ai_enabled=false,global_new=3;set local role service_role",
  );
  const rpc = async (p) =>
    (await db.query("select assessment_v013($1) data", [p])).rows[0].data;
  let calls = 0;
  const release = Promise.withResolvers(), started = Promise.withResolvers();
  const provider = async () => {
    calls++;
    started.resolve();
    await release.promise;
    const text = JSON.stringify({
      contractVersion: "0.1.3",
      diagnosis: {
        summary: "Restraint.",
        primaryConstraint: "none_identified",
        constraintEvidenceRefs: [],
        findings: [],
        unknowns: [],
        conflicts: [],
      },
      disposition: "no_immediate_investment",
      solutions: [],
      sequence: null,
      restraintRationale: "No material opportunity.",
    });
    return Response.json({
      model: "mock",
      usage: {
        input_tokens: 12,
        output_tokens: 10,
        output_tokens_details: { reasoning_tokens: 4 },
      },
      status: "completed",
      output: [{
        type: "message",
        status: "completed",
        content: [{ type: "output_text", text }],
      }],
    });
  };
  const handle = service({ rpc, provider, prompt013:prompt });
  const data = {
    contractVersion: "0.1.3",
    assessmentVersion: "1",
    answers: {...sample,annualRevenueUsdBand:"1m_under_5m"},
    isSample: false,
    highHoursConfirmed: false,
    intent: "submit",
    idempotencyKey: newCapability(),
  };
  const send = (changes = {}, handler = handle) =>
    handler(
      new Request("https://example.invalid", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...data, ...changes }),
      }),
    );
  const { digest } = await import("../../shared/assessment/v1/contracts.mjs");
  const legacyKey = newCapability();
  await db.query("reset role");
  await db.query(
    "insert into assessment_responses(assessment_version,responses,results,idempotency_key) values('legacy','{\"private\":true}','{}',$1)",
    [await digest(legacyKey)],
  );
  await db.query("set local role service_role");
  for (
    const [intent, status, code] of [["submit", 409, "IDEMPOTENCY_CONFLICT"], [
      "recover",
      404,
      "RECOVERY_UNAVAILABLE",
    ]]
  ) {
    const result = await send({ intent, idempotencyKey: legacyKey });
    assert.equal(result.status, status);
    assert.deepEqual(await result.json(), {
      contractVersion: "0.1.3",
      error: { code },
    });
  }
  assert.equal((await (await send()).json()).failureCode, "AI_DISABLED");
  await db.query(
    "reset role;update assessment_ai_config set ai_enabled=true;set local role service_role",
  );
  assert.equal((await (await send()).json()).failureCode, "AI_DISABLED");
  assert.equal(
    (await (await send(
      { idempotencyKey: newCapability() },
      service({ rpc, prompt013:prompt }),
    )).json()).failureCode,
    "AI_UNCONFIGURED",
  );
  data.idempotencyKey = newCapability();
  const running = send();
  await Promise.race([
    started.promise,
    running.then(() => assert.fail("no claim")),
  ]);
  assert.equal((await send({ intent: "recover" })).status, 202);
  assert.equal((await send()).status, 202);
  release.resolve();
  const body = await (await running).json();
  assert.equal(body.mode, "ai");
  assert.deepEqual(await (await send({ intent: "recover" })).json(), body);
  assert.equal(calls, 1);
  assert.equal((await send({ idempotencyKey: newCapability() })).status, 429);
  await db.query("reset role");
  const audit = (await db.query("select * from assessment_ai_usage")).rows[0];
  assert.equal(audit.output_tokens, 10);
  assert.equal(audit.reasoning_tokens, 4);
  assert.equal(audit.validation_outcome, "passed_mechanical");
  assert.equal(audit.actual_cost_usd, null);
  await db.query(
    "update assessment_responses set created_at=now()-interval '90 days';set local role service_role",
  );
  assert.equal((await send({ intent: "recover" })).status, 404);
  assert.equal((await (await send()).json()).error.code, "ASSESSMENT_EXPIRED");
  await db.query("rollback");
  console.log("integrated handler and service-role RPC passed");
}
run().finally(() => db.end());

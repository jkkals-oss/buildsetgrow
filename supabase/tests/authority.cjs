// Run only on a disposable local cluster with both assessment migrations applied.
const assert = require("node:assert/strict");
const { Pool } = require("pg");
assert.match(process.argv[2], /^\/tmp\/[a-z0-9_-]+$/i);
const db = new Pool({
  host: process.argv[2],
  database: "postgres",
  user: require("node:os").userInfo().username,
});
const q = async (sql, args) => (await db.query(sql, args)).rows;
const submit = {
  op: "submit",
  key: "a".repeat(64),
  fingerprint: "b".repeat(64),
  snapshot: "c".repeat(64),
  answers: {},
  results: {},
  confirmed: false,
  configured: true,
  artifacts: require("../../shared/assessment/v1/integration.json").runtime["0.1.2"],
};
const servicePool = new Pool({
  host: process.argv[2],
  database: "postgres",
  user: require("node:os").userInfo().username,
  options: "-c role=service_role",
  max: 16,
});
const call = async (fields = {}) =>
  (await servicePool.query("select assessment_v012($1) as data", [{
    ...submit,
    ...fields,
  }])).rows[0]
    .data;
async function run() {
  assert.equal(
    (await q("select count(*) from assessment_responses"))[0].count,
    "0",
  );
  for (const role of ["anon", "authenticated", "service_role"]) {
    for (
      const table of [
        "assessment_responses",
        "assessment_ai_usage",
        "assessment_ai_config",
        "assessment_rate_events",
      ]
    ) {
      const { rls, access } = (await q(
        "select relrowsecurity rls,has_table_privilege($1,oid,'select,insert,update,delete') as access from pg_class where oid=$2::regclass",
        [role, table],
      ))[0];
      assert(rls);
      assert.equal(
        access,
        role === "service_role" && table === "assessment_ai_config",
      );
    }
    for (
      const fn of ["assessment_v012(jsonb)", "assessment_cleanup_v012(uuid)"]
    ) {
      assert.equal(
        (await q("select has_function_privilege($1,$2,'execute') ok", [
          role,
          fn,
        ]))[0].ok,
        role === "service_role",
      );
    }
  }
  for (const role of ["anon", "authenticated"]) {
    const session = await db.connect();
    try {
      await session.query("set role " + role);
      for (
        const sql of [
          "select assessment_v012('{}')",
          "select assessment_cleanup_v012(null)",
          ...[
            "assessment_responses",
            "assessment_ai_usage",
            "assessment_ai_config",
            "assessment_rate_events",
          ].flatMap(
            (table) => [
              "select * from " + table,
              "delete from " + table + " where false",
              "insert into " + table + " default values",
            ],
          ),
        ]
      ) {
        await assert.rejects(session.query(sql), { code: "42501" });
      }
    } finally {
      session.release(true);
    }
  }
  assert.equal(
    (await servicePool.query("select current_user")).rows[0].current_user,
    "service_role",
  );
  await q(
    "insert into assessment_responses(assessment_version,responses,results,idempotency_key) values('legacy','{\"private\":true}','{}',$1)",
    [submit.key],
  );
  assert.deepEqual(await call(), { error: "IDEMPOTENCY_CONFLICT" });
  assert.deepEqual(await call({ op: "recover" }), {
    error: "RECOVERY_UNAVAILABLE",
  });
  assert.equal((await q("select * from assessment_ai_usage")).length, 0);
  await q("delete from assessment_responses where assessment_version='legacy'");
  assert.equal((await call({ op: "recover" })).error, "RECOVERY_UNAVAILABLE");
  await q("update assessment_ai_config set ai_enabled=true");
  const all = await Promise.all(Array.from({ length: 16 }, () => call()));
  assert.equal(new Set(all.map((x) => x.id)).size, 1);
  assert.equal(all.filter((x) => x.claim).length, 1);
  const { id, claim } = all.find((x) => x.claim);
  assert.equal((await q("select * from assessment_ai_usage")).length, 1);
  assert.equal(
    (await call({ fingerprint: submit.key })).error,
    "IDEMPOTENCY_CONFLICT",
  );
  assert.equal(
    (await call({ op: "recover", fingerprint: submit.key })).error,
    "RECOVERY_UNAVAILABLE",
  );
  const finish = {
    id,
    op: "finish",
    attempt: claim.attempt,
    failure: "PROVIDER_ERROR",
    usage: { input: 20, output: 8, reasoning: 3 },
  };
  await assert.rejects(call({ ...finish, snapshot: submit.key }));
  const concurrent = await Promise.all(
    ["1", "2", "3", "4"].map((x) => call({ key: x.repeat(64) })),
  );
  assert.equal(concurrent.filter((x) => x.error === "RATE_LIMITED").length, 2);
  assert.equal((await call(finish)).failure, "PROVIDER_ERROR");
  assert.equal(
    (await call({ ...finish, failure: "INVALID_OUTPUT" })).failure,
    "PROVIDER_ERROR",
  );
  assert.equal(
    (await q(
      "select output_tokens from assessment_ai_usage where assessment_id=$1",
      [id],
    ))[0].output_tokens,
    8,
  );
  await q(
    "update assessment_responses set generation_started_at=now()-interval '2 min',deadline_at=now()-interval '1 min' where generation_status='generating'",
  );
  const active = concurrent.find((x) => x.claim);
  assert.equal(
    (await call({
      ...finish,
      key: (await q(
        "select idempotency_key from assessment_responses where id=$1",
        [active.id],
      ))[0].idempotency_key,
      id: active.id,
      attempt: active.claim.attempt,
    })).failure,
    "GENERATION_EXPIRED",
  );
  await q("update assessment_ai_config set client_replay=1");
  await call({ client: submit.key });
  assert.equal((await call({ client: submit.key })).error, "RATE_LIMITED");
  assert.equal((await q("select assessment_cleanup_v012($1) n", [id]))[0].n, 1);
  await assert.rejects(call(finish));
  await q(
    "update assessment_responses set created_at=now()-interval '91 days';update assessment_rate_events set happened=now()-interval '25 hours'",
  );
  assert.equal((await q("select assessment_cleanup_v012(null) n"))[0].n, 2);
  for (
    const table of [
      "assessment_responses",
      "assessment_ai_usage",
      "assessment_rate_events",
    ]
  ) assert.equal((await q("select * from " + table)).length, 0);
  console.log("authority suite passed");
}
run().finally(() => Promise.all([db.end(), servicePool.end()]));

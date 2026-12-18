// Use only a freshly initialized, Unix-socket-only local cluster.
const { Client } = require("pg"), assert = require("node:assert/strict");
const read = (file) =>
  require("node:fs").readFileSync(__dirname + "/" + file, "utf8");
const host = process.argv[2];
assert.match(host, /^\/tmp\/iq07-[a-zA-Z0-9]+$/);
const db = new Client({
  host,
  user: require("node:os").userInfo().username,
  database: "postgres",
});
const q = (sql, params) => db.query(sql, params);
const file = (path) => q(read(path));
const migration = (name) => file("../../supabase/migrations/" + name + ".sql");
async function run() {
  await db.connect();
  assert.equal(
    (await q(
      "select inet_server_addr() is null and current_setting('listen_addresses')='' and current_setting('data_directory')=$1 as isolated",
      [host],
    )).rows[0].isolated,
    true,
  );
  await q(
    "create role anon;create role authenticated;create role service_role;create schema supabase_migrations;create table supabase_migrations.schema_migrations(version text primary key)",
  );
  await file("01-inspect.sql");
  await file("02-history.sql");
  await migration("20261215192317_create_assessment_infrastructure");
  await file("01-inspect.sql");
  for (const action of ["rollback", "commit"]) {
    await q(
      "begin;set local lock_timeout='3s';set local statement_timeout='60s'",
    );
    await migration("20261216000000_assessment_authority");
    await file("03-check.sql");
    await q(action);
    assert.equal(
      (await q(
        "select to_regclass('public.assessment_rate_events') is null as absent",
      )).rows[0].absent,
      action === "rollback",
    );
    console.log("authority " + action + " verified");
  }
  await file("01-inspect.sql");
  await file("04-monitor.sql");
  await q("update assessment_ai_config set ai_enabled=true where id=1");
  await assert.rejects(
    file("03-check.sql"),
    /unexpected release configuration/,
  );
  await file("05-disable.sql");
  await file("03-check.sql");
  await q(
    "insert into assessment_responses(assessment_version,responses,results,idempotency_key,created_at) values ('legacy','{}','{}','test',now()-interval '91 days');insert into assessment_rate_events values(now()-interval '25 hours',true,null)",
  );
  assert.equal(
    (await q("select assessment_cleanup_v012(null::uuid) n")).rows[0].n,
    1,
  );
  assert.equal(
    (await q("select count(*) n from assessment_rate_events")).rows[0].n,
    "0",
  );
  const { smoke } = await import("./smoke.mjs");
  const { service } = await import(
    "../../supabase/functions/generate-assessment-recommendations/service.mjs"
  );
  const origin = "https://buildsetgrow.com";
  const handler = service({
    origins: [origin],
    rpc: async (p) =>
      (await q("select public.assessment_v012($1) result", [p])).rows[0].result,
  });
  await q("set role service_role");
  const id = await smoke(
    (options) => handler(new Request("http://local.invalid", options)),
    origin,
  );
  await q("reset role");
  assert.equal(
    (await q("select count(*) n from assessment_ai_usage")).rows[0].n,
    "0",
  );
  assert.equal(
    (await q("select public.assessment_cleanup_v012($1::uuid) n", [id])).rows[0]
      .n,
    1,
  );
  console.log("disabled service smoke and scoped removal passed");
  console.log(
    "inspection, synthetic history, guard, disablement, monitoring and purge passed",
  );
}
run().finally(() => db.end());

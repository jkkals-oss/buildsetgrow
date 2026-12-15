const { Client } = require("pg"), assert = require("node:assert/strict");
const fs = require("node:fs"), host = process.argv[2];
assert.match(host, /^\/tmp\/iq07-[A-Za-z0-9]+$/);
const db = new Client({
  host,
  user: require("node:os").userInfo().username,
  database: "postgres",
});
const q = async (sql) => (await db.query(sql)).rows;
const file = (path) => q(fs.readFileSync(path, "utf8"));
const root = "../../../supabase/";
const contact = () =>
  q("select c.relacl::text,c.relrowsecurity,p.polname,p.polcmd,p.polroles::text,p.polwithcheck::text,(select jsonb_agg(to_jsonb(c0)) from contact_submissions c0) as synthetic_rows from pg_class c join pg_policy p on p.polrelid=c.oid where c.oid='contact_submissions'::regclass");
async function run() {
  await db.connect();
  const [env] = await q(
    "select version(),current_setting('data_directory') dir,current_setting('listen_addresses') address,current_setting('server_version_num') num",
  );
  console.log(env.version);
  assert.equal(env.dir, host);
  assert.equal(env.address, "");
  assert.equal(env.num, "170012");
  await q(
    "create role anon;create role authenticated;create role service_role",
  );
  if(process.argv[3]==="wrong-zone"){
    await q("create extension pg_cron");
    await assert.rejects(file("31-schedule.sql"), /Unverified cron execution environment/);
    await q("rollback");
    assert.equal((await q("select count(*) n from cron.job"))[0].n,"0");
    console.log("non-UTC scheduler denied before job creation");
    return;
  }
  await file(root + "migrations/20261120081124_create_contact_submissions.sql");
  await q(
    "set role anon; insert into contact_submissions(full_name,email,company,role,needs,service) values('synthetic','test@example.invalid','example','owner','test','test');reset role",
  );
  const before = await contact();
  await file("15-contact.sql");
  await file(
    root + "migrations/20261215192317_create_assessment_infrastructure.sql",
  );
  for (const action of ["rollback", "commit"]) {
    await q("begin");
    await file("10-before.sql");
    await file(root + "migrations/20261216000000_assessment_authority.sql");
    await file("../03-check.sql");
    await file("20-after.sql");
    await q(action);
    assert.deepEqual(await contact(), before);
    console.log(action, "passed with contact data and ACL preserved");
  }
  await assert.rejects(file("10-before.sql"), /Authority footprint/);
  for (const test of ["authority.cjs", "integration.cjs"]) {
    require("node:child_process").execFileSync(process.execPath, [
      root + "tests/" + test,
      host,
    ], { stdio: "inherit" });
  }
  await file("../05-disable.sql");
  await q("update assessment_ai_config set client_replay=30");
  await file("../03-check.sql");
  await file("20-after.sql");
  await file("30-capability.sql");
  await q("create extension pg_cron");
  await file("30-capability.sql");
  await q(
    "insert into assessment_responses(assessment_version,responses,results,idempotency_key,created_at) values ('legacy','{}','{}','old',now()-interval '91 days'),('legacy','{}','{}','recent',now()); insert into assessment_ai_usage(assessment_id,model,request_status) select id,'fixture','skipped' from assessment_responses; insert into assessment_rate_events values(now()-interval '25 hours',true,null),(now(),false,null)",
  );
  await file("31-schedule.sql");
  const daily = async () => {
    const rows = await q("select schedule,username,active,current_setting('cron.timezone') zone from cron.job where jobname='bsg-assessment-retention-v012' and database=current_database()");
    assert.deepEqual(rows,[{schedule:"0 3 * * *",username:"bsg_retention_v012",active:true,zone:"UTC"}]);
    await file("32-watch.sql");
  };
  await daily();
  await assert.rejects(file("31-schedule.sql"), /Duplicate job/);
  await q("rollback");
  console.log("03:00 UTC daily job, duplicate rejection and monitoring passed");
  await q("set role bsg_retention_v012");
  for (
    const sql of [
      "select public.assessment_cleanup_v012(null)",
      "select public.assessment_v012(null)",
      "select * from public.contact_submissions",
      "select * from public.assessment_responses",
    ]
  ) await assert.rejects(q(sql), { code: "42501" });
  await q("reset role");
  // Disposable cluster only. Exercise the registered command without waiting for 03:00.
  await q("select cron.alter_job(jobid,schedule=>'5 seconds') from cron.job where jobname='bsg-assessment-retention-v012'");
  let succeeded=false;
  for (let i = 0; i < 85; i++) {
    const [r] = await q(
      "select status,return_message from cron.job_run_details order by runid desc limit 1",
    );
    if (r?.status === "failed") throw Error(r.return_message);
    if (r?.status === "succeeded") {succeeded=true;break;}
    await new Promise((r) => setTimeout(r, 1000));
  }
  assert.ok(succeeded);
  await q("select cron.alter_job(jobid,schedule=>'0 3 * * *') from cron.job where jobname='bsg-assessment-retention-v012'");
  await daily();
  const [stats] = await q(
    "select (select count(*) from assessment_responses) parents,(select count(*) from assessment_ai_usage) children,(select count(*) from assessment_rate_events) events,(select idempotency_key from assessment_responses limit 1) survivor",
  );
  assert.deepEqual(stats, {
    parents: "1",
    children: "1",
    events: "1",
    survivor: "recent",
  });
  console.log("scheduled worker passed", stats);
  await file("33-unschedule.sql");
  await file("34-remove.sql");
  await file("15-contact.sql");
  assert.deepEqual(await contact(), before);
  assert.equal((await q("select count(*) n from cron.job"))[0].n, "0");
  await file("../03-check.sql");
  await file("20-after.sql");
  console.log(
    "unschedule, role removal, disabled state and contact preservation passed",
  );
}
run().finally(() => db.end());

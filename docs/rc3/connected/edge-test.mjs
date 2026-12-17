// Run with Deno read permission for the generated connected runtime only.
import assessment from "../../../bolt/assessment.json" with { type: "json" };
const origin = "https://buildsetgrow.com";
const check = (ok, msg) => {
  if (!ok) throw Error(msg);
};
let handle,
  calls = 0,
  expected = false;
Deno.serve = (fn) => {
  handle = fn;
};
globalThis.fetch = async (url, init) => {
  calls++;
  const { p } = JSON.parse(init.body);
  check(
    String(url) === "https://local.invalid/rest/v1/rpc/assessment_v013" &&
      p.client === null &&
      p.configured === expected,
    "unexpected dispatch",
  );
  return Response.json({
    id: crypto.randomUUID(),
    snapshot: p.snapshot,
    results: p.results,
    status: "failed",
    failure: "AI_DISABLED",
    output: null,
  });
};
const config = {
  SUPABASE_URL: "https://local.invalid",
  SUPABASE_SERVICE_ROLE_KEY: "mock",
  OPENAI_API_KEY: "mock",
};
Deno.env.get = (name) => config[name];
let version = 0;
async function load() {
  await import("file://" + Deno.args[0] + "?test=" + ++version);
}
async function request(site, status, method = "POST") {
  const req = new Request("https://local.invalid", {
    method,
    headers: {
      ...(site ? { origin: site } : {}),
      "content-type": "application/json",
    },
    body: method === "POST" ? JSON.stringify(assessment) : null,
  });
  const r = await handle(req);
  check(r.status === status, "status " + r.status + " expected " + status);
  if (status >= 400)
    check(
      !req.bodyUsed && !r.headers.has("access-control-allow-origin"),
      "early denial",
    );
  else check(r.headers.get("access-control-allow-origin") === origin, "CORS");
  if (status === 200)
    check((await r.json()).intelligenceStatus === "disabled", "disabled");
}
await load();
await request(origin, 503);
config.ASSESSMENT_INGRESS_ENABLED = "true";
config.ASSESSMENT_VERIFIED_ORIGINS = "https://unapproved.invalid";
await load();
await request(origin, 503);
config.ASSESSMENT_VERIFIED_ORIGINS = origin;
await load();
for (const site of [
  null,
  "null",
  "https://www.buildsetgrow.com",
  origin + ".invalid",
])
  await request(site, 403);
await request(origin, 204, "OPTIONS");
check(!calls, "unexpected RPC");
await request(origin, 200);
config.ASSESSMENT_PROVIDER_ENABLED = "true";
config.ASSESSMENT_OVERALL_MS = "145000";
await load();
await request(origin, 200);
config.ASSESSMENT_OVERALL_MS = "140000";
expected = true;
await load();
await request(origin, 200);
check(calls === 3, "RPC count");
console.log(
  "Connected gate, origin, preflight, global limits, provider interlock and disabled RPC passed",
);

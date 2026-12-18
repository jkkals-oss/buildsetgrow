// Run inside the extracted archive with no network or environment permissions.
import assert from "node:assert/strict";
const target = new URL(
  "./supabase/functions/generate-assessment-recommendations/index.ts",
  "file://" + Deno.cwd() + "/",
);
const prompt = await Deno.readTextFile(
  new URL("../../../shared/intelligence/v0.1.2/prompt.md", target),
);
assert.ok(prompt.startsWith("# BSG-03-PROMPT-v0.1.2"));
let handler, attempts = 0;
Deno.serve = (fn) => {
  handler = fn;
};
globalThis.fetch = () => {
  attempts++;
  throw Error("Network forbidden");
};
for (const flag of [undefined, "false", "TRUE", "1", " true ", "true"]) {
  handler = undefined;
  Deno.env.get = (k) =>
    k === "ASSESSMENT_INGRESS_ENABLED"
      ? flag
      : k === "ASSESSMENT_VERIFIED_ORIGINS"
      ? "https://buildsetgrow.com"
      : undefined;
  await import(target.href + "?test=" + encodeURIComponent(String(flag)));
  assert.equal(typeof handler, "function");
  for (
    const [method, origin, status] of [
      ["POST", null, 400],
      ["GET", null, 405],
      ["OPTIONS", "https://buildsetgrow.com", 204],
      ["OPTIONS", "https://invalid.example", 403],
    ]
  ) {
    const r = await handler(
      new Request("https://local.invalid/", {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(origin ? { origin } : {}),
        },
        ...(method === "POST" ? { body: "{" } : {}),
      }),
    );
    assert.equal(r.status, flag === "true" ? status : 503);
    assert.equal(r.headers.get("cache-control"), "no-store");
    if (flag !== "true") {
      assert.deepEqual(await r.json(), {
        contractVersion: "0.1.2", error: { code: "SERVICE_UNAVAILABLE" },
      });
    }
  }
}
assert.equal(attempts, 0);
console.log(
  "Extracted entry, prompt, exact ingress switch, CORS and 24 no-egress probes passed",
);

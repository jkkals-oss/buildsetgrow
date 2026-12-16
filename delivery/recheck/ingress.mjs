import assert from "node:assert/strict";
let handler,
  reads = 0,
  attempts = 0,
  count = 0;
Deno.serve = (fn) => {
  handler = fn;
};
globalThis.fetch = () => {
  attempts++;
  throw Error("forbidden");
};
for (const flag of [undefined, "", "TRUE", "True", " true ", "false", "1"]) {
  Deno.env.get = (k) => (k === "ASSESSMENT_INGRESS_ENABLED" ? flag : undefined);
  await import(
    "../../supabase/functions/generate-assessment-recommendations/index.ts?case=" +
      count
  );
  for (const method of ["GET", "POST", "OPTIONS"])
    for (const origin of [
      null,
      "https://buildsetgrow.com",
      "https://invalid.example",
    ]) {
      const response = await handler({
        method,
        headers: new Headers(origin ? { origin } : {}),
        get body() {
          reads++;
          throw Error("forbidden");
        },
      });
      assert.equal(response.status, 503);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.deepEqual(await response.json(), {
        contractVersion: "0.1.2",
        error: { code: "SERVICE_UNAVAILABLE" },
      });
      count++;
    }
}
assert.deepEqual([count, reads, attempts], [63, 0, 0]);
console.log("63 denials, zero body reads and zero fetches");

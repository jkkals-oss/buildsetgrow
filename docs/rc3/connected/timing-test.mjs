import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { delayedMock } from "./delay.mjs";
import { service } from "../../../supabase/functions/generate-assessment-recommendations/service.mjs";
import { fixture } from "../final/fixture.mjs";
globalThis.fetch = () => assert.fail("offline only");
const ms = Number(process.argv[2] || 80000);
const mock = delayedMock(ms);
let calls = 0,
  row,
  deadline;
const rpc = async (p) => {
  if (p.op === "finish") {
    assert.ok(Date.now() < deadline);
    assert.equal(p.attempt, row.attempt);
    row = {
      ...row,
      status: p.failure ? "failed" : "complete",
      failure: p.failure ?? null,
      output: p.output ?? null,
    };
  } else if (!row) {
    assert.equal(p.op, "submit");
    assert.ok(p.configured);
    deadline = Date.now() + 135000;
    row = {
      id: crypto.randomUUID(),
      attempt: crypto.randomUUID(),
      snapshot: p.snapshot,
      results: p.results,
      status: "generating",
      failure: null,
      output: null,
    };
    return {
      ...row,
      claim: {
        timeout: 120000,
        tokens: 8192,
        attempt: row.attempt,
        model: "gpt-6.3-astra",
        tariff: "astra-standard-v1",
        lifetime: 135000,
        effort: "medium",
      },
    };
  }
  return row;
};
const handler = service({
  rpc,
  overallMs: 140000,
  prompt014: readFileSync("shared/intelligence/v0.1.4/prompt.md", "utf8"),
  provider: (...args) => {
    calls++;
    return mock(...args);
  },
});
const send = (intent) =>
  handler(
    new Request("https://local.invalid", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...fixture, intent }),
    }),
  );
const start = Date.now();
const first = send("submit");
await new Promise((r) => setTimeout(r, 500));
assert.equal((await send("recover")).status, 202);
const response = await first;
assert.equal(response.status, 200);
const body = await response.json();
if (ms > 120000) assert.equal(body.failureCode, "PROVIDER_TIMEOUT");
else assert.equal(body.intelligenceStatus, "complete");
assert.deepEqual(await (await send("recover")).json(), body);
assert.equal(calls, 1);
console.log(
  ms,
  Date.now() - start,
  body.intelligenceStatus,
  "one mock, recovery matched",
);

// Real-time default budget regression. All four delays fit individual timers.
import assert from "node:assert/strict";
import { sample } from "../../shared/assessment/v1/deterministic.mjs";
import { newCapability } from "../../shared/assessment/v1/contracts.mjs";
import { service } from "../functions/generate-assessment-recommendations/service.mjs";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const stages = [];
let start;
const elapsed = () => Math.round(performance.now() - start);
function mark(stage) {
  stages.push(stage);
  console.log(stage, elapsed());
}
const rpc = async (p, signal) => {
  mark(p.op);
  if (p.op === "finish") {
    await wait(4700);
    signal.throwIfAborted();
    throw Error("deadline missing");
  }
  await wait(4000);
  return {
    id: crypto.randomUUID(),
    snapshot: p.snapshot,
    results: p.results,
    status: "generating",
    failure: null,
    output: null,
    claim: { timeout: 15000, attempt: crypto.randomUUID(), tokens: 8192 },
  };
};
const handler = service({
  rpc,
  prompt: "fixture",
  provider: async () => {
    mark("provider");
    await wait(14000);
    return new Response(null, { status: 500 });
  },
});
const body = new ReadableStream({
  async pull(c) {
    mark("stream");
    await wait(3500);
    c.enqueue(
      new TextEncoder().encode(
        JSON.stringify({
          contractVersion: "0.1.2",
          assessmentVersion: "1",
          intent: "submit",
          idempotencyKey: newCapability(),
          answers: sample,
          highHoursConfirmed: false,
          isSample: false,
        }),
      ),
    );
    c.close();
  },
});
const request = new Request("http://127.0.0.1/", {
  method: "POST",
  body,
  duplex: "half",
  headers: { "Content-Type": "application/json" },
});
start = performance.now();
const response = await handler(request);
const total = elapsed();
console.log("total ms", total, "status", response.status);
assert.deepEqual(stages, ["stream", "submit", "provider", "finish"]);
assert(total >= 24980 && total < 25500);
assert.equal(response.status, 503);
assert.deepEqual(await response.json(), {
  contractVersion: "0.1.2",
  error: { code: "SERVICE_UNAVAILABLE" },
});

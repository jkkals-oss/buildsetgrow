// Offline only. Supply the privately held response path. No provider adapter.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  prepare,
  intelligenceInput,
} from "../../../shared/assessment/v1/rc3.mjs";
import { binding } from "../../../shared/assessment/v1/authority.mjs";
import { createCoordinator } from "../../../src/68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentLifecycle.mjs";
import assessment from "../../../bolt/assessment.json" with { type: "json" };
const raw = readFileSync(process.argv[2], "utf8");
assert.equal(
  createHash("sha256").update(raw).digest("hex"),
  "9280e375a6775bf90d5f3a96d3fc2bef5cfcd548e3cc93725ce17a6064af61d6",
);
const { validate, schema, decodeProvider } = binding("0.1.3");
const prepared = await prepare(assessment);
const { evidence } = intelligenceInput(prepared);
const historical = execFileSync("git", [
  "show",
  "0289143fc3dee26b59ed52dba183456400c38059:shared/intelligence/v0.1.3/validate.mjs",
]);
const old = await import(
  "data:text/javascript;base64," + historical.toString("base64")
);
assert.throws(
  () => old.decodeProvider(raw, schema, evidence),
  /^Error: \$: aggregate string bound$/,
);
export const intelligence = decodeProvider(raw, schema, evidence);
assert.deepEqual(
  JSON.parse(JSON.stringify(intelligence)),
  JSON.parse(JSON.parse(raw).output[0].content[0].text),
);
const units = (x) =>
  typeof x === "string"
    ? x.length
    : x && typeof x === "object"
      ? Object.values(x).reduce((a, v) => a + units(v), 0)
      : 0;
assert.equal(units(intelligence), 18319);
for (const n of [18499, 18500, 18501]) {
  const copy = structuredClone(intelligence);
  copy.diagnosis.summary += "x".repeat(n - units(copy));
  assert.equal(units(copy), n);
  assert.deepEqual(
    validate(copy, schema, evidence),
    n > 18500 ? ["$: aggregate string bound"] : [],
  );
}
const broken = structuredClone(evidence);
broken.find((e) => e.id === "metric.labor_cost_revenue_ratio").value =
  '{"lowerRatio":2,"upperRatio":1,"lowerInclusive":false,"upperInclusive":true}';
assert.match(
  validate(intelligence, schema, broken).join(),
  /invalid available materiality/,
);
for (const mutate of [
  (x) => (x.diagnosis.constraintEvidenceRefs = ["invented"]),
  (x) => x.diagnosis.findings.push(x.diagnosis.findings[0]),
  (x) => (x.diagnosis.summary = "x".repeat(1201)),
  (x) => (x.solutions[0].dependsOn = [x.solutions[0].id]),
]) {
  const x = structuredClone(intelligence);
  mutate(x);
  assert.ok(validate(x, schema, evidence).length);
}
assert.throws(() => decodeProvider(raw + " ".repeat(262145), schema, evidence));
assert.deepEqual(
  validate(
    {
      ...intelligence,
      disposition: "no_immediate_investment",
      solutions: [],
      sequence: null,
      restraintRationale: "Confirm the assumptions first.",
    },
    schema,
    evidence,
  ),
  [],
);
export async function reply(body) {
  const { results, snapshotDigest } = await prepare(body);
  assert.equal(snapshotDigest, prepared.snapshotDigest);
  const id = crypto.randomUUID();
  return {
    contractVersion: "0.1.3",
    assessmentVersion: "1",
    requestId: id,
    snapshotId: id,
    snapshotDigest,
    persistenceStatus: "stored",
    generationStatus: "complete",
    intelligenceStatus: "complete",
    results,
    intelligence,
    mode: "ai",
    failureCode: null,
    retryAfterSeconds: null,
  };
}
const response = await reply(assessment);
for (const scenario of [
  "success",
  "edit",
  "reset",
  "mismatch",
  "failure",
  "expired",
]) {
  let calls = 0,
    state,
    time = 0,
    resolve,
    start;
  const sent = new Promise((r) => (start = r));
  const c = createCoordinator({
    notify: (v) => (state = v),
    now: () => time,
    transport: async (b) => {
      calls++;
      assert.equal(b.intent, "submit");
      start();
      return new Promise((r) => (resolve = r));
    },
  });
  const submit = () => c.submit(assessment.answers, false, false);
  submit();
  submit();
  assert.equal(state.intelligence, "pending");
  await sent;
  time = scenario === "expired" ? 160001 : 79819;
  if (scenario === "edit") c.suspend();
  if (scenario === "reset") c.reset();
  resolve({
    status: scenario === "failure" ? 503 : 200,
    body:
      scenario === "mismatch"
        ? { ...response, snapshotDigest: "0".repeat(64) }
        : response,
  });
  await new Promise((r) => setImmediate(r));
  assert.equal(calls, 1);
  assert.equal(
    state.intelligence,
    { success: "complete", reset: "not_requested", mismatch: "rejected" }[
      scenario
    ] ?? "unavailable",
  );
  assert.equal(
    !!c.reportContext(assessment.answers)?.response,
    scenario === "success",
  );
  c.reset();
}
console.log(
  "Historical rejection, retained acceptance, boundaries, financial/grounding/structure controls, zero result and six coordinator cases passed",
);

import assert from "node:assert/strict";
import { fixture, reply, intelligence } from "./fixture.mjs";
import {
  version,
  prepare,
  calculate,
  materialityProjection,
  intelligenceInput,
} from "../../../shared/assessment/v1/ranges.mjs";
import { binding } from "../../../shared/assessment/v1/authority.mjs";
import { reportProjection } from "../../../shared/assessment/v1/report.mjs";
import { service } from "../../../supabase/functions/generate-assessment-recommendations/service.mjs";
import { createCoordinator } from "../../../src/68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentLifecycle.mjs";
import legacy from "../../../bolt/assessment.json" with { type: "json" };
import { readFileSync } from "node:fs";
const make = (changes) => ({
  ...fixture,
  answers: { ...fixture.answers, ...changes },
});
const handle = service({ rpc: () => assert.fail("should not reach RPC") });
for (const hours of [
  "",
  undefined,
  null,
  [],
  {},
  0,
  "0",
  "1",
  "10",
  "40",
  "41",
  "168",
  "h1_11",
  "h31_40 ",
  { lower: 1, upper: 10 },
]) {
  const body = make({ hours });
  assert.throws(() => calculate(body.answers));
  await assert.rejects(prepare(body));
  const res = await handle(
    new Request("https://local.invalid", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
  assert.equal(res.status, 422);
  assert.equal((await res.json()).contractVersion, version);
}
const pair = (lower, upper) => ({ lower, upper });
const digests = new Set();
for (const [hours, l, u] of [
  ["none", 0, 0],
  ["h1_10", 1, 10],
  ["h11_20", 11, 20],
  ["h21_30", 21, 30],
  ["h31_40", 31, 40],
]) {
  const p = await prepare(make({ hours })),
    r = p.results;
  digests.add(p.snapshotDigest);
  assert.deepEqual(r.annualHours, pair(208 * l, 208 * u));
  assert.deepEqual(r.annualLaborCostUsd, pair(8320 * l, 8320 * u));
  assert.deepEqual(
    r.hypotheticalScenario.annualHoursAvailable,
    pair(52 * l, 52 * u),
  );
  assert.deepEqual(
    r.hypotheticalScenario.annualLaborValueUsd,
    pair(2080 * l, 2080 * u),
  );
  assert.deepEqual(materialityProjection(p).bounds, {
    lowerRatio: (l * 8320) / 1e7,
    upperRatio: (u * 8320) / 5e6,
    lowerInclusive: l === 0,
    upperInclusive: true,
  });
  assert.equal(
    reportProjection({ prepared: p, response: await reply(make({ hours })) })
      .state,
    "personalized",
  );
}
assert.equal(digests.size, 5);
const prepared = await prepare(fixture);
const response = await reply(fixture);
const altered = await prepare(make({ hours: "h1_10" }));
assert.throws(() =>
  reportProjection({
    prepared: { ...altered, snapshotDigest: prepared.snapshotDigest },
    response,
  }),
);
assert.deepEqual(
  (await prepare(make({ basis: "annual", salary: "83200", rate: "" }))).results
    .annualLaborCostUsd,
  pair(257920, 332800),
);
for (const changes of [{ rate: "0" }, { people: "0" }])
  assert.equal(
    materialityProjection(await prepare(make(changes))).bounds.lowerInclusive,
    true,
  );
for (const annualRevenueUsdBand of [
  "not_sure",
  "prefer_not_to_disclose",
  "under_500k",
  "",
])
  assert.equal(
    materialityProjection(await prepare(make({ annualRevenueUsdBand }))).bounds,
    null,
  );
assert.deepEqual(
  materialityProjection(
    await prepare(make({ annualRevenueUsdBand: "100m_plus" })),
  ).bounds,
  {
    lowerRatio: 0,
    upperRatio: 332800 / 1e8,
    lowerInclusive: false,
    upperInclusive: true,
  },
);
const contradictory = await prepare(
  make({ revenueTrajectory12m: "pre_revenue_newly_established" }),
);
assert.equal(materialityProjection(contradictory).status, "conditional");
assert.ok(
  !intelligenceInput(contradictory).evidence.some(
    (e) => e.id === "metric.labor_cost_revenue_ratio",
  ),
);
const { schema, validate } = binding(version);
const { evidence } = intelligenceInput(prepared);
const x = structuredClone(intelligence);
x.diagnosis.constraintEvidenceRefs = ["metric.annual_hours_range"];
assert.deepEqual(validate(x, schema, evidence), []);
x.diagnosis.constraintEvidenceRefs = ["metric.annual_hours"];
assert.ok(validate(x, schema, evidence).length);
evidence.find((e) => e.id === "metric.annual_hours_range").value.lower++;
assert.ok(validate(intelligence, schema, evidence).length);
assert.throws(() => intelligenceInput(prepared));
const historical = await prepare(legacy);
assert.equal(historical.results.annualHours, 960);
assert.equal(
  historical.snapshotDigest,
  JSON.parse(readFileSync("bolt/identity.json")).snapshot,
);
assert.equal(
  reportProjection({ prepared: historical }).diagnostics.annualLaborCostUsd,
  38400,
);
const { annualRevenueUsdBand, revenueTrajectory12m, ...base } = legacy.answers;
const older = await prepare({
  ...legacy,
  contractVersion: "0.1.2",
  answers: { ...base, hours: "41" },
  highHoursConfirmed: true,
});
assert.equal(older.results.annualHours, 3936);
for (const action of ["suspend", "reset"]) {
  let resolve, start, state;
  const sent = new Promise((r) => (start = r));
  const c = createCoordinator({
    notify: (v) => (state = v),
    transport: () =>
      new Promise((r) => {
        resolve = r;
        start();
      }),
  });
  c.submit(fixture.answers, false, false);
  await sent;
  c[action]();
  resolve({ status: 200, body: response });
  await new Promise((r) => setImmediate(r));
  assert.notEqual(state.intelligence, "complete");
  assert.ok(!c.reportContext(fixture.answers)?.response);
  c.reset();
}
console.log(
  "Five bands, 15 invalid values, monetary intervals, materiality, evidence, stale responses and historical versions passed",
);

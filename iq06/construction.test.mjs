import { test } from "node:test";
import assert from "node:assert/strict";
import { build as construct } from "../qualification/bsg-07/commercial-revision/build.mjs";
import { build as normalize } from "../qualification/bsg-07/iq06-executable/normalize.mjs";
import plan from "../qualification/bsg-05/continuation/evaluation/independent-campaign.json" with { type: "json" };
import revision from "../qualification/bsg-07/commercial-revision/revision.json" with { type: "json" };
import side from "../qualification/bsg-07/commercial-revision/campaign-sidecar.json" with { type: "json" };
import frozen from "../qualification/bsg-07/iq06-executable/normalized-campaign.json" with { type: "json" };
import * as current from "../shared/assessment/v1/rc3.mjs";
import { calculate } from "../shared/assessment/v1/deterministic.mjs";
import { canonicalJSON } from "../shared/assessment/v1/contracts.mjs";
const build = (s) => normalize(s, current, calculate, canonicalJSON);
test("historical assignments and normalized comparisons", () => {
  assert.deepEqual(construct(plan, revision), side);
  assert.deepEqual(build(side), frozen);
  assert.deepEqual(frozen.generations.slice(0, 60), plan.generations);
  assert.deepEqual(frozen.comparisons.slice(0, 38), plan.comparisons);
  assert.equal(frozen.normalizedChecks.filter((x) => x.pass).length, 48);
});
for (const [name, mutate] of Object.entries({
  extra: (s) => s.supplement.generations.push(s.base.generations[0]),
  duplicate: (s) => (s.base.generations[0] = s.base.generations[1]),
  nonsynthetic: (s) => (s.base.fixtures[0].synthetic = false),
  absent: (s) => (s.base.comparisons[0].left = "unassigned"),
  confound: (s) => {
    const pair = s.supplement.comparisons[0];
    const f = [...s.base.fixtures, ...s.supplement.fixtures].find(
      (x) => x.id === pair.left.split("#")[0],
    );
    f.answers.businessChallenge = "Unrelated backlog";
  },
}))
  test("reject " + name, () => {
    const s = structuredClone(side);
    mutate(s);
    assert.throws(() => build(s));
  });

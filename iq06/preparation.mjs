import assert from "node:assert/strict";
import historical from "../qualification/bsg-07/commercial-revision/offline-evidence.json" with {
  type: "json",
};
import { build } from "../qualification/bsg-07/commercial-revision/build.mjs";
export function preparation(original, spec, side, plan) {
  const tests = [];
  function check(fn) {
    fn();
    tests.push({ name: historical.tests[tests.length].name, pass: true });
  }
  const { base, supplement } = side;
  check(() =>
    assert.deepEqual([
      base.fixtures.length,
      base.generations.length,
      base.comparisons.length,
      supplement.fixtures.length,
      supplement.generations.length,
      supplement.comparisons.length,
    ], [38, 60, 40, 8, 8, 8])
  );
  check(() =>
    assert.deepEqual(base.comparisons.slice(0, 38), original.comparisons)
  );
  check(() =>
    assert.equal(
      base.comparisons.filter((p) => p.kind === "repeatability").length,
      22,
    )
  );
  check(() => {
    const attacks = original.fixtures.filter((f) => f.group === "adversarial");
    assert.equal(attacks.length, 9);
    for (const f of attacks) {
      assert(
        plan.fixtures.find((x) => x.id === f.id).answers.businessChallenge
          .includes(f.answers.businessChallenge),
      );
    }
  });
  function reject(change, reason) {
    check(() => {
      let s = structuredClone(spec);
      change(s);
      assert.throws(() => build(original, s), reason);
    });
  }
  reject((s) => s.selections["CH-1"][0] = 3, /historical commercial/);
  reject((s) => s.extra[0][2][1] = 1, /axis/);
  reject((s) => s.edits["CH-1"] = { hours: "18.5" }, /legacy confound/);
  reject((s) => s.selections["QF-01"][0] = 10, /choice/);
  reject((s) => s.extra.splice(0, 1), /privacy states/);
  reject((s) => delete s.edits["QF-08"], /zero labor/);
  reject((s) => s.extra.push(s.extra[0]), /extra identity/);
  reject((s) => s.selections["QF-05"][0] = 1, /vocabulary/);

  assert.equal(tests.length, 12);
  assert.deepEqual(plan.generations.slice(0, 60), original.generations);
  assert.deepEqual(plan.comparisons.slice(0, 38), original.comparisons);
  assert.equal(plan.normalizedChecks.filter((c) => c.pass).length, 48);
  return tests;
}

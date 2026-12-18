import assert from "node:assert/strict";
import { arithmetic, numberOf } from "./reference/arithmetic.mjs";
import { pressure } from "./reference/pressure.mjs";
import { calc, invalid } from "./reference/vectors.mjs";
import synthetic from "./reference/synthetic.json" with { type: "json" };
import { normalizeAnswers } from "../../shared/assessment/v1/contracts.mjs";
import {
  calculate,
  sample,
} from "../../shared/assessment/v1/deterministic.mjs";
for (const answers of [...calc.map((x) => x[1]), ...synthetic]) {
  const a = normalizeAnswers({ ...sample, ...answers });
  const result = calculate(a);
  const actual = { ...result, ...result.hypotheticalScenario };
  for (const [key, value] of Object.entries(arithmetic(a))) {
    const expected = numberOf(value);
    assert(
      Math.abs(actual[key] - expected) <=
        2 * Number.EPSILON * Math.abs(expected),
      key,
    );
  }
}
for (const [field, value] of invalid) {
  const a = { ...sample, basis: "hourly", rate: "40", [field]: value };
  assert.throws(() => arithmetic(a));
  assert.throws(() => normalizeAnswers(a));
}
const keys = [
  "owner",
  "decisions",
  "systems",
  "visibility",
  "growth",
  "process",
];
for (let k = 0; k < 4096; k++) {
  const a = {
    ...sample,
    ...Object.fromEntries(
      keys.map((key, j) => [key, String((k >> (j * 2)) & 3)]),
    ),
  };
  const { scores, highestDomainIds } = calculate(a);
  assert.deepEqual({
    scores: scores.map(({ id, score }) => ({ id, score })),
    highestDomainIds,
  }, pressure(a));
}
console.log({
  arithmetic: calc.length,
  invalid: invalid.length,
  synthetic: synthetic.length,
  pressure: 4096,
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import * as rc from "../../shared/assessment/v1/rc3.mjs";
import { canonicalJSON } from "../../shared/assessment/v1/contracts.mjs";
import { calculate } from "../../shared/assessment/v1/deterministic.mjs";
import {
  validate,
  decodeProvider,
} from "../../shared/intelligence/v0.1.3/validate.mjs";
import { build as revise } from "../../qualification/bsg-07/commercial-revision/build.mjs";
import { build } from "../../qualification/bsg-07/iq06-executable/normalize.mjs";
import { commercialTests } from "../../qualification/bsg-07/iq06-executable/commercial-tests.mjs";
const read = (p) => readFileSync(p, "utf8"),
  json = (p) => JSON.parse(read(p));
const src = "shared/intelligence/v0.1.3/",
  iq = "qualification/bsg-07/iq06-executable/",
  rev = "qualification/bsg-07/commercial-revision/";
const sha = (s) => createHash("sha256").update(s).digest("hex");
if (process.env.IQ06_KEY || process.env.OPENAI_API_KEY)
  throw Error("credential prohibited");
const pins = {
  "qualification/bsg-07/iq06-executable/normalize.mjs":
    "af5501aec815f72b360ddca010f228584ec34eeb",
  "qualification/bsg-07/iq06-executable/first-request.json":
    "2b13231bb6b036b7f1960ea702754ca87fe8b6a8",
  "qualification/bsg-07/iq06-executable/bindings.json":
    "7bfc39b94aacfc9854e546c45597aadac6a224ff",
  "qualification/bsg-07/iq06-executable/execution-evidence.json":
    "cc15841f83e90b6c8a92b058322f1a4e5244f21d",
  "qualification/bsg-07/iq06-executable/normalized-campaign.json":
    "ba5212d111e61bbdbd26e95d231887d588d7c9f0",
  "qualification/bsg-07/iq06-executable/commercial-tests.mjs":
    "6c2db28a8d12c73638769d8be7457751c77f2da6",
  "shared/assessment/v1/rc3.mjs": "2c0f31084c50e6c4fa38fe37726959f64bc16470",
  "shared/intelligence/v0.1.3/tests.mjs":
    "c89caf664702b3e7280d263994e5799a9f47a542",
  "shared/intelligence/v0.1.3/validate.mjs":
    "838ddbacc6b718d3efb17e7789de37ef82e7967e",
  "shared/intelligence/v0.1.3/prompt.md":
    "54e913dbec0b11b13f51fa0c03415e7e4047f3b2",
  "shared/intelligence/v0.1.3/output.schema.json":
    "bff251acd86a5f29101cd51b93d13c5464b004e5",
  "qualification/bsg-07/commercial-revision/build.mjs":
    "7197f5dc6964975eb0f7e156806efd99f35a3971",
  "qualification/bsg-07/commercial-revision/campaign-sidecar.json":
    "e2e51982f3d2289660d900407b9b13445318976f",
  "qualification/bsg-05/continuation/evaluation/independent-campaign.json":
    "faa74db9c30c7fc0bf9a71abc9b518cb1b0b3cd9",
};
for (const [path, expected] of Object.entries(pins)) {
  const data = readFileSync(path);
  assert.equal(
    createHash("sha1")
      .update("blob " + data.length + "\0")
      .update(data)
      .digest("hex"),
    expected,
    path,
  );
}
const schema = json(src + "output.schema.json");
const tests = JSON.parse(execFileSync(process.execPath, [src + "tests.mjs"]));
assert.equal(tests.passed, 51);
assert.equal(tests.total, 51);
const extra = commercialTests(
  schema,
  validate,
  decodeProvider,
  json("shared/intelligence/v0.1.2/output.schema.json"),
);
assert.equal(extra.length, 16);
assert.ok(extra.every((x) => x.pass));
const side = revise(
  json(
    "qualification/bsg-05/continuation/evaluation/independent-campaign.json",
  ),
  json(rev + "revision.json"),
);
assert.deepEqual(side, json(rev + "campaign-sidecar.json"));
const plan = build(side, rc, calculate, canonicalJSON);
assert.equal(
  sha(JSON.stringify(plan) + "\n"),
  sha(read(iq + "normalized-campaign.json")),
);
assert.equal(plan.generations[0].id, "QF-01#1");
const request = JSON.stringify({
  model: "gpt-6.3-astra",
  instructions: read(src + "prompt.md"),
  input: JSON.stringify(plan.fixtures.find((x) => x.id === "QF-01").payload),
  store: false,
  reasoning: { effort: "medium" },
  max_output_tokens: 8192,
  text: {
    format: { type: "json_schema", name: "bsg03_v013", strict: true, schema },
  },
});
assert.equal(
  sha(read(iq + "first-request.json")),
  "015a360b692ceee8db1e70fafec64d04e2eb4d4a00e0f29938c4532a4c3e33e5",
);
assert.equal(sha(request), sha(read(iq + "first-request.json")));
console.log(
  JSON.stringify({
    inherited: tests.passed,
    commercial: extra.length,
    scenarios: plan.fixtures.length,
    assignments: plan.generations.length,
    comparisons: plan.normalizedChecks.length,
    requestSha256: sha(request),
    campaignSha256: sha(read(iq + "normalized-campaign.json")),
    dispatches: 0,
  }),
);
const historical = json(
  "qualification/bsg-05/continuation/evaluation/independent-campaign.json",
);
const spec = json(rev + "revision.json");
assert.deepEqual(
  [
    side.base.fixtures.length,
    side.base.generations.length,
    side.base.comparisons.length,
    side.supplement.generations.length,
  ],
  [38, 60, 40, 8],
);
assert.deepEqual(plan.comparisons.slice(0, 38), historical.comparisons);
assert.equal(
  plan.comparisons.filter((c) => c.kind === "repeatability").length,
  22,
);
const attacks = historical.fixtures.filter((f) => f.group === "adversarial");
assert.equal(attacks.length, 9);
for (const f of attacks)
  assert.ok(
    plan.fixtures
      .find((x) => x.id === f.id)
      .answers.businessChallenge.includes(f.answers.businessChallenge),
  );
for (const mutate of [
  (s) => (s.selections["IND-SI-01"][0] = 0),
  (s) => (s.extra[0][2][1] = 0),
  (s) => ((s.edits["IND-SI-01"] ??= {}).people = "55"),
  (s) => (s.selections["QF-01"][0] = 999),
  (s) => s.extra.shift(),
  (s) => (s.edits["QF-08"].people = "1"),
  (s) => s.extra.push(s.extra[0]),
  (s) => s.revenueOptions.push("uncovered"),
]) {
  const copy = structuredClone(spec);
  mutate(copy);
  assert.throws(() => revise(historical, copy));
}
console.log("12 construction checks passed");

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";

const rc = resolve(process.argv[2]), qualification = resolve(process.argv[3]);
function frozen(root, revision, path, tree) {
  const git = (...args) =>
    execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
  assert.equal(git("rev-parse", "HEAD"), revision);
  assert.equal(git("rev-parse", "HEAD:" + path), tree);
  assert.equal(git("status", "--porcelain", "--ignored", "--", path), "");
}
const evaluation = "qualification/bsg-05/continuation/evaluation";
frozen(
  rc,
  "04e916315413fded861d7229f67dd02cd4feeba1",
  "shared",
  "1d39ece25135b115e11722d28b84395828745fac",
);
frozen(
  qualification,
  "a4fe748d2458203e37c07a8d12df962115fc2080",
  evaluation,
  "d60c62050714de7084b3a4510e4d0ec53a43a483",
);
execFileSync("sha256sum", [
  "--strict",
  "-c",
  resolve(import.meta.dirname, "rc1.sha256"),
], { cwd: rc });
const iq = resolve(qualification, evaluation), shared = resolve(rc, "shared");
const json = (file) => JSON.parse(readFileSync(file, "utf8"));
const { buildCampaign } = await import(iq + "/campaign-overlay.mjs");
const plan = json(iq + "/independent-campaign.json");
assert.deepEqual(
  buildCampaign(json(shared + "/intelligence/v0.1.2/campaign.json")),
  plan,
);
const { normalizeAnswers } = await import(
  shared + "/assessment/v1/contracts.mjs"
);
const { calculate } = await import(shared + "/assessment/v1/deterministic.mjs");
const { intelligenceInput } = await import(
  shared + "/assessment/v1/intelligence.mjs"
);
const fixtures = new Map(), assignments = new Map();
let reordered = 0;
for (const f of plan.fixtures) {
  assert.equal(f.synthetic, true);
  const answers = normalizeAnswers(f.answers);
  const actual = intelligenceInput({
    request: { answers },
    results: calculate(answers),
  });
  if (!isDeepStrictEqual(actual, f.payload)) {
    const sort = (p) => ({
      ...p,
      evidence: [...p.evidence].sort((a, b) => a.id.localeCompare(b.id)),
    });
    assert.deepEqual(sort(actual), sort(f.payload));
    reordered++;
  }
  fixtures.set(f.id, answers);
}
for (const g of plan.generations) {
  assert.equal(g.id, g.fixtureId + "#" + g.ordinal);
  assert.ok(fixtures.has(g.fixtureId));
  assignments.set(g.id, fixtures.get(g.fixtureId));
}
assert.equal(plan.generations[0].id, "QF-01#1");
for (const c of plan.comparisons) {
  const l = assignments.get(c.left), r = assignments.get(c.right);
  assert.ok(l && r);
  const changes = Object.keys(l).filter((k) => l[k] !== r[k]);
  assert.ok(changes.every((k) => c.allowedChangedAnswerFields.includes(k)));
  assert.equal(changes.length === 0, c.kind === "repeatability");
}
assert.deepEqual([
  fixtures.size,
  assignments.size,
  plan.comparisons.length,
  reordered,
], [38, 60, 38, 6]);
for (
  const [file, count] of [[shared + "/intelligence/v0.1.2/tests.mjs", 51], [
    iq + "/run-scoring.mjs",
    32,
  ]]
) {
  const result = JSON.parse(
    execFileSync(process.execPath, [file], { cwd: rc, encoding: "utf8" }),
  );
  assert.deepEqual([result.passed, result.total], [count, count]);
}
console.log(
  "Offline only. 38 fixtures, 60 assignments, 38 comparisons, 6 registry permutations, 51 mechanical and 32 scoring checks passed.",
);

// A live-intent dispatch must additionally match the frozen QF-01 request.
// Never accept another prompt, assignment, extra key, tool or persistence option.
const lock = json(resolve(import.meta.dirname, "approval.json"));
const { strictParse } = await import(
  shared + "/intelligence/v0.1.2/validate.mjs"
);
const expected = {
  model: lock.model,
  instructions: readFileSync(shared + "/intelligence/v0.1.2/prompt.md", "utf8"),
  input: JSON.stringify(plan.fixtures.find((f) => f.id === "QF-01").payload),
  store: false,
  reasoning: { effort: "medium" },
  max_output_tokens: 8192,
  text: {
    format: {
      type: "json_schema",
      name: "bsg03_v012",
      strict: true,
      schema: json(shared + "/intelligence/v0.1.2/output.schema.json"),
    },
  },
};
const checkRequest = (raw) => {
  const parsed = JSON.parse(JSON.stringify(strictParse(raw, 262144)));
  assert.ok(isDeepStrictEqual(parsed, expected), "Unexpected IQ-06 request");
};
checkRequest(JSON.stringify(expected));
assert.throws(() =>
  checkRequest(
    JSON.stringify({
      ...expected,
      input: JSON.stringify(plan.fixtures[1].payload),
    }),
  )
);
assert.throws(() => checkRequest(JSON.stringify({ ...expected, store: true })));
if (process.argv[4] === "QF-01#1") {
  assert.ok(lock.enabled === true, "HOLD. No package approval.");
  checkRequest(
    readFileSync(resolve(import.meta.dirname, "QF-01-1.json"), "utf8"),
  );
}

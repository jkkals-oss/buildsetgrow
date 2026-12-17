// Static review only. No database connection or migration execution.
import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { createHash } from "node:crypto";
const sql = read(
  "supabase/migrations/20261218000000_commercial_binding.sql",
  "utf8",
);
assert.equal(
  createHash("sha256").update(sql).digest("hex"),
  "c92fde096faa657cf2f59690ac0e0a2bfa71c847679770b038243fb66d1700a8",
);
const baseline = read(
  "supabase/migrations/20261217000000_assessment_v013.sql",
  "utf8",
);
const [prior, next] = [...sql.matchAll(/constant text := '([^']+)'/g)].map(
  (m) => m[1],
);
assert.equal(baseline.split(prior).length, 2);
assert.ok(!baseline.includes(next));
const { runtime } = JSON.parse(read("shared/assessment/v1/integration.json"));
assert.deepEqual(JSON.parse(next), runtime["0.1.3"]);
assert.deepEqual(
  Object.keys(JSON.parse(next)).filter(
    (k) => JSON.parse(next)[k] !== JSON.parse(prior)[k],
  ),
  ["promptBlob", "validatorBlob"],
);
assert.equal(baseline.replace(prior, next).replace(next, prior), baseline);
const c = JSON.parse(
  read("qualification/bsg-07/iq06-executable/normalized-campaign.json"),
);
assert.deepEqual(
  [c.fixtures.length, c.generations.length, c.comparisons.length],
  [46, 68, 48],
);
assert.deepEqual(
  [...new Set(c.fixtures.map((f) => f.answers.size))],
  ["10–25"],
);
assert.deepEqual(
  c.fixtures.find((f) => f.id === "QF-01").answers,
  JSON.parse(read("bolt/assessment.json")).answers,
);
const ids = [
  ...read("docs/rc3/connected/sample.md", "utf8").matchAll(/^\| (QF-\d+) /gm),
].map((m) => m[1]);
assert.equal(new Set(ids).size, 8);
for (const id of ids) assert.ok(c.fixtures.some((f) => f.id === id));
console.log("Static migration and frozen fixture checks passed");

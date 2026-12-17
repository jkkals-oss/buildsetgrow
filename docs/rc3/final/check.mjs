import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync as read } from "node:fs";
import {
  version,
  prepare,
  intelligenceInput,
} from "../../../shared/assessment/v1/ranges.mjs";
import { binding } from "../../../shared/assessment/v1/authority.mjs";
const dir = "shared/intelligence/v" + version + "/";
const { schema, artifacts } = binding(version);
const manifest = JSON.parse(read("shared/assessment/v1/integration.json"));
for (const [key, file] of Object.entries({
  schemaBlob: "output.schema.json",
  promptBlob: "prompt.md",
  validatorBlob: "validate.mjs",
})) {
  const bytes = read(dir + file);
  const id = createHash("sha1")
    .update("blob " + bytes.length + "\0")
    .update(bytes)
    .digest("hex");
  assert.equal(artifacts[key], id);
  assert.equal(manifest.files[dir + file], id);
}
assert.ok(
  read("supabase/migrations/20261219000000_ranges_and_budget.sql", "utf8")
    .replaceAll(" ", "")
    .includes(JSON.stringify(artifacts)),
);
const cases = JSON.parse(read("docs/rc3/final/sample.json"));
for (const { id, answers, snapshotDigest } of cases.scenarios) {
  const p = await prepare({
    contractVersion: version,
    assessmentVersion: "1",
    intent: "submit",
    idempotencyKey: "A".repeat(43),
    isSample: false,
    highHoursConfirmed: false,
    answers,
  });
  assert.equal(p.snapshotDigest, snapshotDigest);
  const request = {
    model: "gpt-6.3-astra",
    instructions: read(dir + "prompt.md", "utf8"),
    input: JSON.stringify(intelligenceInput(p)),
    store: false,
    service_tier: "default",
    reasoning: { effort: "medium" },
    max_output_tokens: 8192,
    text: {
      format: { type: "json_schema", name: "bsg03_v014", strict: true, schema },
    },
  };
  const body = JSON.stringify(request);
  assert.ok(Buffer.byteLength(body) <= 28672);
  console.log(
    id,
    Buffer.byteLength(body),
    createHash("sha256").update(body).digest("hex"),
  );
}

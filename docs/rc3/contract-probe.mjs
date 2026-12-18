// Offline, synthetic counterexamples. Never reads historical model output.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { decodeProvider } from "../../shared/intelligence/v0.1.3/validate.mjs";
const base = "qualification/bsg-07/iq06-executable/";
const bytes = readFileSync(base + "first-request.json");
assert.equal(
  createHash("sha256").update(bytes).digest("hex"),
  "015a360b692ceee8db1e70fafec64d04e2eb4d4a00e0f29938c4532a4c3e33e5",
);
const request = JSON.parse(bytes),
  input = JSON.parse(request.input),
  schema = request.text.format.schema;
const campaign = JSON.parse(readFileSync(base + "normalized-campaign.json"));
assert.deepEqual(
  input,
  campaign.fixtures.find((f) => f.id === "QF-01").payload,
);
assert.deepEqual(
  schema,
  JSON.parse(readFileSync("shared/intelligence/v0.1.3/output.schema.json")),
);
assert.equal(
  request.instructions,
  readFileSync("shared/intelligence/v0.1.3/prompt.md", "utf8"),
);
const zero = {
  contractVersion: "0.1.3",
  disposition: "no_immediate_investment",
  solutions: [],
  sequence: null,
  restraintRationale: "Review the evidence first.",
  diagnosis: {
    summary: "Review operations.",
    primaryConstraint: "none_identified",
    constraintEvidenceRefs: [],
    findings: [],
    unknowns: [],
    conflicts: [],
  },
};
function decode(diagnosis) {
  const text = JSON.stringify({
    ...zero,
    diagnosis: { ...zero.diagnosis, ...diagnosis },
  });
  return decodeProvider(
    JSON.stringify({
      status: "completed",
      output: [
        {
          type: "message",
          status: "completed",
          content: [{ type: "output_text", text }],
        },
      ],
    }),
    schema,
    input.evidence,
  );
}
const d = schema.properties.diagnosis.properties;
assert.deepEqual(d.summary, { type: "string" });
assert.equal(
  decode({ summary: "a".repeat(1200) }).diagnosis.summary.length,
  1200,
);
assert.throws(
  () => decode({ summary: "a".repeat(1201) }),
  /diagnosis.summary: string bound/,
);
assert.ok(d.primaryConstraint.enum.includes("demand"));
assert.equal(d.constraintEvidenceRefs.minItems, undefined);
assert.throws(
  () => decode({ primaryConstraint: "demand" }),
  /constraint: evidence required/,
);
assert.equal(d.conflicts.items.properties.evidenceRefs.minItems, undefined);
assert.throws(
  () =>
    decode({
      conflicts: [
        {
          id: "c1",
          description: "Test conflict",
          implication: "Review",
          evidenceRefs: [input.evidence[0].id],
        },
      ],
    }),
  /conflict needs two refs/,
);
console.log(
  "QF-01 input, prompt and schema match. Confirmed three undisclosed mechanical constraints.",
);

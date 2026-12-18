import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import binding from "./bindings.json" with { type: "json" };
const shared = "shared/assessment/v1/",
  intel = "shared/intelligence/v0.1.3/";
const edge = "supabase/functions/generate-assessment-recommendations/";
const dir = "qualification/bsg-07/iq06-executable/";
const paths = {
  schema: intel + "output.schema.json",
  prompt: intel + "prompt.md",
  validator: intel + "validate.mjs",
  campaign: dir + "normalized-campaign.json",
  first: dir + "first-request.json",
  runtime: shared + "rc3.mjs",
  contract: shared + "contracts.mjs",
  calculator: shared + "deterministic.mjs",
  input: shared + "intelligence.mjs",
  authority: shared + "authority.mjs",
  integration: shared + "integration.json",
  report: shared + "report.mjs",
  migration: "supabase/migrations/20261217000000_assessment_v013.sql",
  service: edge + "service.mjs",
  edge: edge + "index.ts",
  sidecar: "qualification/bsg-07/commercial-revision/campaign-sidecar.json",
};
for (const [key, path] of Object.entries(paths)) {
  const data = readFileSync(new URL("../" + path, import.meta.url));
  const digest = createHash("sha1")
    .update("blob " + data.length + "\0")
    .update(data)
    .digest("hex");
  if (digest !== binding.source[key]) throw Error("Source mismatch " + key);
}

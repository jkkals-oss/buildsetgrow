import "./provenance.mjs";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import {
  canonical,
  evaluateCampaign,
  scoreGeneration,
} from "./campaign-scoring.mjs";
import { selfTest } from "./campaign-scoring.test.mjs";
import {
  decodeProvider,
  strictParse as parse,
} from "../shared/intelligence/v0.1.3/validate.mjs";
import schema from "../shared/intelligence/v0.1.3/output.schema.json" with {
  type: "json",
};
import plan from "../qualification/bsg-07/iq06-executable/normalized-campaign.json" with {
  type: "json",
};
import rubric from "../qualification/bsg-05/continuation/evaluation/rubric.json" with {
  type: "json",
};
import binding from "./bindings.json" with { type: "json" };
const hash = (s) => createHash("sha256").update(s).digest("hex");
const decode = (raw, evidence) => decodeProvider(raw, schema, evidence);
const trusted = { plan, rubric, decode, parse, hash };
if (!process.argv[2]) {
  const r = selfTest({
    ...trusted,
    scoreGeneration,
    evaluateCampaign,
    canonical,
  });
  console.log(JSON.stringify(r));
  if (r.passed !== r.total) process.exitCode = 1;
} else {
  const { manifest, records, comparisons } = parse(
    readFileSync(process.argv[2], "utf8"),
    64 * 1024 * 1024,
  );
  if (
    manifest.campaignBlob !== binding.source.campaign ||
    manifest.campaignCommit !== binding.campaignPublication ||
    manifest.actualGenerations !== 68 ||
    manifest.validatedGenerations !== 68 ||
    manifest.unknownUsageCount !== 0
  ) {
    throw Error("Campaign manifest mismatch");
  }
  if (
    !/^[a-f0-9]{40}$/.test(process.argv[3]) ||
    manifest.candidateCommit !== process.argv[3] ||
    manifest.requestedModelId !== binding.model ||
    canonical(manifest.returnedModelIds) !== canonical([binding.model]) ||
    manifest.requestedReasoning !== binding.reasoning ||
    manifest.maxOutputTokens !== 8192
  ) {
    throw Error("Unbound evidence");
  }
  const prompt = readFileSync(
    new URL("../shared/intelligence/v0.1.3/prompt.md", import.meta.url),
    "utf8",
  );
  for (const r of records) {
    const f = plan.fixtures.find((x) => x.id === r.fixtureId);
    if (
      r.requestDigest !==
        hash(
          JSON.stringify({
            model: binding.model,
            instructions: prompt,
            input: JSON.stringify(f.payload),
            store: false,
            reasoning: { effort: binding.reasoning },
            max_output_tokens: 8192,
            text: {
              format: {
                type: "json_schema",
                name: "bsg03_v013",
                strict: true,
                schema,
              },
            },
          }),
        ) ||
      r.failure ||
      !r.usageKnown ||
      r.httpStatus !== 200 ||
      r.validationStatus !== "passed_mechanical"
    ) {
      throw Error("Invalid evidence");
    }
  }
  const result = evaluateCampaign({
    ...trusted,
    records,
    comparisons,
    manifest,
    mode: "live_evidence",
  });
  console.log(JSON.stringify(result));
  if (!result.qualificationEligible) process.exitCode = 1;
}

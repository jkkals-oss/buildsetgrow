// Private QF-01#1 preparation: computes RPC claim parameters from the frozen
// shared modules and cross-verifies every value against the frozen request.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash, createHash as ch } from "node:crypto";
import { prepare, intelligenceInput } from "../../shared/assessment/v1/rc3.mjs";
import schemaFile from "../../shared/intelligence/v0.1.3/output.schema.json" with { type: "json" };

const fail = (m) => { throw new Error("GATE: " + m); };
const sha256 = (s) => createHash("sha256").update(s).digest("hex");
const gitBlob = (s) => {
  const b = Buffer.from(s, "utf8");
  return ch("sha1").update(Buffer.concat([Buffer.from(`blob ${b.length}\0`), b])).digest("hex");
};

const frozenText = readFileSync("qualification/bsg-07/iq06-executable/first-request.json", "utf8");
const frozenSha = sha256(frozenText);
if (frozenSha !== "015a360b692ceee8db1e70fafec64d04e2eb4d4a00e0f29938c4532a4c3e33e5") fail("frozen request hash");
const frozen = JSON.parse(frozenText);

const campaign = JSON.parse(readFileSync("qualification/bsg-07/iq06-executable/normalized-campaign.json", "utf8"));
const qf01 = campaign.fixtures.find((f) => f.id === "QF-01");
if (!qf01 || qf01.synthetic !== true) fail("QF-01 fixture");

const canonicalRequest = {
  contractVersion: "0.1.3",
  assessmentVersion: "1",
  intent: "submit",
  idempotencyKey: "A".repeat(43),
  isSample: false,
  highHoursConfirmed: qf01.highHoursConfirmed === true,
  answers: qf01.answers,
};
const prepared = await prepare(canonicalRequest);

// The request body sent to the provider must be the frozen input, byte-exact.
const input = intelligenceInput(prepared);
if (frozen.input !== JSON.stringify(input)) fail("frozen input != intelligenceInput(prepared)");

// Instructions and schema inside the frozen request must be the frozen v0.1.3 artifacts.
const prompt = readFileSync("shared/intelligence/v0.1.3/prompt.md", "utf8");
if (frozen.instructions !== prompt) fail("frozen instructions != prompt.md");
if (gitBlob(prompt) !== "54e913dbec0b11b13f51fa0c03415e7e4047f3b2") fail("prompt git-blob digest");
if (JSON.stringify(frozen.text.format.schema) !== JSON.stringify(schemaFile)) fail("frozen schema != output.schema.json");
if (gitBlob(readFileSync("shared/intelligence/v0.1.3/output.schema.json")) !== "bff251acd86a5f29101cd51b93d13c5464b004e5") fail("schema git-blob digest");
if (frozen.model !== "gpt-6.3-astra" || frozen.reasoning?.effort !== "medium" ||
    frozen.max_output_tokens !== 8192 || frozen.store !== false ||
    frozen.text.format.name !== "bsg03_v013" || frozen.text.format.strict !== true ||
    frozen.text.format.type !== "json_schema") fail("frozen execution parameters");

const evidence = {
  frozenRequestSha256: frozenSha,
  idempotencyKey: canonicalRequest.idempotencyKey,
  claim: {
    key: prepared.capabilityDigest,
    fingerprint: prepared.requestFingerprint,
    snapshot: prepared.snapshotDigest,
  },
  confirmed: canonicalRequest.highHoursConfirmed,
  answers: prepared.request.answers,
  results: prepared.results,
  artifacts: {
    schemaVersion: "0.1.3",
    validatorVersion: "0.1.3",
    schemaBlob: "bff251acd86a5f29101cd51b93d13c5464b004e5",
    promptBlob: "54e913dbec0b11b13f51fa0c03415e7e4047f3b2",
    validatorBlob: "838ddbacc6b718d3efb17e7789de37ef82e7967e",
  },
  executionParameters: {
    model: frozen.model, reasoning: frozen.reasoning.effort,
    maxOutputTokens: frozen.max_output_tokens, store: frozen.store,
    preflightMs: 10000, providerTimeoutMs: 120000, retries: 0,
  },
};
writeFileSync("qualification/bsg-07/iq06-executable/qf01-prepared.json", JSON.stringify(evidence, null, 2));
console.log("prepared OK; snapshot:", prepared.snapshotDigest);

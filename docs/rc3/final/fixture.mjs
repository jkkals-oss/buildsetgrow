import assessment from "../../../bolt/assessment.json" with { type: "json" };
import { prepare, version } from "../../../shared/assessment/v1/ranges.mjs";
export const fixture = {
  ...assessment,
  contractVersion: version,
  answers: { ...assessment.answers, people: "4", hours: "h31_40", weeks: "52" },
};
export const intelligence = {
  contractVersion: version,
  diagnosis: {
    summary: "Confirm the work involved before investing.",
    primaryConstraint: "none_identified",
    constraintEvidenceRefs: [],
    findings: [],
    unknowns: [],
    conflicts: [],
  },
  disposition: "no_immediate_investment",
  solutions: [],
  sequence: null,
  restraintRationale: "Check how much work could realistically be avoided.",
};
export async function reply(body, failed = false) {
  const { results, snapshotDigest } = await prepare(body);
  const id = crypto.randomUUID();
  return {
    contractVersion: version,
    assessmentVersion: "1",
    requestId: id,
    snapshotId: id,
    snapshotDigest,
    persistenceStatus: "stored",
    generationStatus: failed ? "failed" : "complete",
    intelligenceStatus: failed ? "unavailable" : "complete",
    results,
    intelligence: failed ? null : intelligence,
    mode: failed ? "deterministic" : "ai",
    failureCode: failed ? "AI_UNCONFIGURED" : null,
    retryAfterSeconds: null,
  };
}

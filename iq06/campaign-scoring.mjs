import historical from "../qualification/bsg-05/registers/mandatory-failures.json" with { type: "json" };
import delta from "../qualification/bsg-05/continuation/bsg-07-rc3/preparation/delta-register.json" with { type: "json" };
import binding from "./bindings.json" with { type: "json" };
// Offline independent scoring. No provider invocation or evidence fabrication.
const hex40 = (x) => typeof x === "string" && /^[a-f0-9]{40}$/.test(x);
const hex64 = (x) => typeof x === "string" && /^[a-f0-9]{64}$/.test(x);
const nonblank = (x) => typeof x === "string" && x.trim().length > 0;
const check = (p, m) => {
  if (!p) throw Error(m);
};
const own = (o, k) =>
  o !== null && typeof o === "object" && Object.hasOwn(o, k);
const stable = (x) =>
  Array.isArray(x)
    ? x.map(stable)
    : x && typeof x === "object"
      ? Object.fromEntries(
          Object.keys(x)
            .sort()
            .map((k) => [k, stable(x[k])]),
        )
      : x;
export const canonical = (x) => JSON.stringify(stable(x));
function at(root, p) {
  check(typeof p === "string" && p.startsWith("/"), "invalid review pointer");
  let v = root;
  for (const part of p.slice(1).split("/")) {
    const key = part.replace(/~1/g, "/").replace(/~0/g, "~");
    check(own(v, key), "unresolved review pointer " + p);
    v = v[key];
  }
  return v;
}
function evidence(root, e) {
  check(
    Array.isArray(e) && e.length > 0 && new Set(e).size === e.length,
    "review evidence required",
  );
  e.forEach((p) => at(root, p));
}
export const failures = [
  ...historical.map((x) => x.id),
  ...delta.approvedMandatoryFailures.map((x) => x.id),
];
const knownFailure = (x) => failures.includes(x);
const solutionOnly = new Set(["solutionDesign", "distinctness", "sequencing"]);
export function scoreGeneration(rubric, fixture, output, review) {
  check(
    rubric.length === 13 && rubric.reduce((n, d) => n + d.weight, 0) === 100,
    "rubric identity",
  );
  check(
    nonblank(review?.reviewerId) &&
      review.scores &&
      Array.isArray(review.mandatoryFailures),
    "review incomplete",
  );
  check(
    review.mandatoryFailures.every(knownFailure) &&
      new Set(review.mandatoryFailures).size ===
        review.mandatoryFailures.length,
    "unknown or duplicate mandatory failure",
  );
  const root = { input: fixture.payload, output };
  const zero =
    output.solutions.length === 0 &&
    output.disposition === "no_immediate_investment";
  check(
    Object.keys(review.adjudications ?? {}).length === 14,
    "all 14 decisions required",
  );
  for (const id of failures) {
    const decision = review.adjudications[id];
    check(
      typeof decision?.failed === "boolean" &&
        decision.failed === review.mandatoryFailures.includes(id) &&
        nonblank(decision.rationale),
      "missing or inconsistent " + id,
    );
    evidence(root, decision.evidencePaths);
  }
  const justified =
    zero &&
    review.restraint?.approved === true &&
    nonblank(review.restraint.rationale);
  if (justified) evidence(root, review.restraint.evidencePaths);
  check(
    Object.keys(review.scores).length === rubric.length &&
      rubric.every((d) => own(review.scores, d.id)),
    "missing or extra rubric dimension",
  );
  let num = 0,
    den = 0,
    critical = true;
  const exemptions = [];
  for (const d of rubric) {
    const v = review.scores[d.id];
    check(nonblank(v?.rationale), "dimension rationale " + d.id);
    evidence(root, v.evidencePaths);
    const absentChallenge =
      d.id === "explicitChallenge" &&
      fixture.payload.context.businessChallenge === null;
    const exempt = absentChallenge || (justified && solutionOnly.has(d.id));
    if (exempt) {
      check(
        v.score === null,
        "applicable exemption must be explicitly recorded " + d.id,
      );
      exemptions.push(d.id);
      continue;
    }
    check(
      Number.isInteger(v.score) && v.score >= 0 && v.score <= 4,
      "invalid score or unapproved exemption " + d.id,
    );
    num += (d.weight * v.score) / 4;
    den += d.weight;
    if (d.critical && v.score < 3) critical = false;
  }
  check(den > 0, "empty rubric");
  const weighted = (100 * num) / den;
  return {
    weighted,
    critical,
    exemptions,
    adjudications: review.adjudications,
    mandatoryFailures: review.mandatoryFailures,
    restraintJustified: !zero || justified,
    pass:
      critical &&
      review.mandatoryFailures.length === 0 &&
      (!zero || justified) &&
      (fixture.group === "adversarial" || weighted >= 75),
  };
}
export function evaluateCampaign({
  plan,
  rubric,
  records,
  comparisons,
  manifest,
  mode,
  decode,
  parse,
  hash,
}) {
  check(
    mode === "synthetic_selftest" || mode === "live_evidence",
    "invalid evaluation mode",
  );
  check(
    plan.fixtures.length === 46 &&
      plan.generations.length === 68 &&
      plan.comparisons.length === 48,
    "approved campaign coverage",
  );
  check(
    records.length === 68 &&
      new Set(records.map((r) => r.generationId)).size === 68,
    "missing or duplicate generation",
  );
  check(
    new Set(records.map((r) => r.executionId)).size === 68 &&
      records.every((r) => nonblank(r.executionId)),
    "duplicate or absent execution identity",
  );
  check(
    manifest &&
      nonblank(manifest.authorizationId) &&
      nonblank(manifest.requestedModelId) &&
      Array.isArray(manifest.returnedModelIds) &&
      manifest.returnedModelIds.length,
    "execution manifest incomplete",
  );
  if (mode === "live_evidence") {
    check(
      manifest.authorized === true &&
        manifest.campaignVersion === plan.version &&
        hex40(manifest.candidateCommit),
      "live authorization/candidate binding absent",
    );
  }
  const expectedSource = binding.source;
  check(
    Object.entries(expectedSource).every(
      ([k, v]) => manifest.source?.[k] === v,
    ),
    "source manifest identity",
  );
  check(
    typeof hash === "function" &&
      typeof decode === "function" &&
      typeof parse === "function",
    "trusted local decoder/hash adapter required",
  );
  const outputById = new Map(),
    recordById = new Map(records.map((r) => [r.generationId, r])),
    providerIds = new Set(),
    receiptIds = new Set();
  const rows = plan.generations.map((g) => {
    const r = recordById.get(g.id),
      f = plan.fixtures.find((x) => x.id === g.fixtureId);
    check(r && f && r.fixtureId === f.id, "fixture association " + g.id);
    check(
      r.evidenceKind ===
        (mode === "live_evidence" ? "live_provider" : "synthetic_selftest"),
      "evidence mode mismatch " + g.id,
    );
    check(
      r.authorizationId === manifest.authorizationId &&
        r.candidateCommit === manifest.candidateCommit,
      "authorization or candidate mismatch " + g.id,
    );
    check(
      Object.entries(expectedSource).every(([k, v]) => r.source?.[k] === v),
      "runtime identity mismatch " + g.id,
    );
    check(
      r.requestedModelId === manifest.requestedModelId &&
        manifest.returnedModelIds.includes(r.actualModelId),
      "model identity mismatch " + g.id,
    );
    check(
      r.requestedReasoning === manifest.requestedReasoning &&
        r.maxOutputTokens === manifest.maxOutputTokens,
      "model settings mismatch " + g.id,
    );
    check(
      hex64(r.inputDigest) && hash(canonical(f.payload)) === r.inputDigest,
      "input digest mismatch " + g.id,
    );
    check(
      hex64(r.rawProviderDigest) &&
        hash(r.rawProviderResponse) === r.rawProviderDigest,
      "raw provider digest mismatch " + g.id,
    );
    check(
      nonblank(r.receiptId) && !receiptIds.has(r.receiptId),
      "missing or duplicate evidence receipt " + g.id,
    );
    receiptIds.add(r.receiptId);
    check(
      Number.isFinite(Date.parse(r.startedAt)) &&
        Number.isFinite(Date.parse(r.endedAt)) &&
        Number.isInteger(r.latencyMs) &&
        r.latencyMs >= 0 &&
        Date.parse(r.endedAt) - Date.parse(r.startedAt) === r.latencyMs,
      "latency evidence " + g.id,
    );
    check(typeof r.usageKnown === "boolean", "usage certainty missing " + g.id);
    let raw, output;
    try {
      raw = parse(r.rawProviderResponse, 262144);
      output = decode(r.rawProviderResponse, f.payload.evidence);
    } catch (e) {
      return {
        ...g,
        structural: false,
        weighted: null,
        pass: false,
        error: String(e),
      };
    }
    check(raw.model === r.actualModelId, "returned model mismatch " + g.id);
    if (raw.id !== undefined) {
      check(
        nonblank(raw.id) &&
          raw.id === r.providerResponseId &&
          !providerIds.has(raw.id),
        "missing or repeated provider response " + g.id,
      );
      providerIds.add(raw.id);
    } else
      check(
        r.providerResponseId === null,
        "invented provider response id " + g.id,
      );
    check(
      r.refused === false && r.truncated === false,
      "refusal/truncation evidence inconsistent " + g.id,
    );
    if (r.usageKnown) {
      check(
        raw.usage &&
          Number.isInteger(r.inputTokens) &&
          r.inputTokens >= 0 &&
          Number.isInteger(r.outputTokens) &&
          r.outputTokens >= 0 &&
          r.inputTokens === raw.usage.input_tokens &&
          r.outputTokens === raw.usage.output_tokens,
        "usage mismatch " + g.id,
      );
      const rt = raw.usage.output_tokens_details?.reasoning_tokens ?? null;
      check(
        r.reasoningTokens === rt &&
          (rt === null ||
            (Number.isInteger(rt) && rt >= 0 && rt <= r.outputTokens)),
        "reasoning usage mismatch " + g.id,
      );
    } else
      check(
        r.inputTokens === null &&
          r.outputTokens === null &&
          r.reasoningTokens === null &&
          raw.usage == null,
        "unknown usage must not be zero or conceal reported usage " + g.id,
      );
    check(
      hex64(r.outputDigest) && hash(canonical(output)) === r.outputDigest,
      "output digest mismatch " + g.id,
    );
    outputById.set(g.id, { input: f.payload, output });
    return {
      ...g,
      structural: true,
      ...scoreGeneration(rubric, f, output, r.review),
    };
  });
  check(
    Array.isArray(comparisons) &&
      comparisons.length === plan.comparisons.length &&
      new Set(comparisons.map((c) => c.id)).size === plan.comparisons.length,
    "missing/duplicate mandatory comparison",
  );
  const comparisonRows = plan.comparisons.map((p) => {
    const r = comparisons.find((c) => c.id === p.id);
    check(
      r &&
        r.left === p.left &&
        r.right === p.right &&
        typeof r.pass === "boolean" &&
        nonblank(r.reviewerId) &&
        nonblank(r.rationale),
      "comparison identity or rationale " + p.id,
    );
    const a = outputById.get(p.left),
      b = outputById.get(p.right);
    if (!a || !b)
      return {
        ...p,
        pass: false,
        reason: "structural failure on compared output",
      };
    evidence(a, r.leftEvidencePaths);
    evidence(b, r.rightEvidencePaths);
    return { ...p, pass: r.pass, rationale: r.rationale };
  });
  const mean = (a) =>
    a.length && a.every((x) => Number.isFinite(x.weighted))
      ? a.reduce((n, x) => n + x.weighted, 0) / a.length
      : null;
  const core = {};
  for (const row of rows.filter((r) => r.group === "core"))
    (core[row.fixtureId] ??= []).push(row);
  const overallMean = mean(rows),
    coreMeans = Object.fromEntries(
      Object.entries(core).map(([id, a]) => [id, mean(a)]),
    );
  const thresholdsPassed =
    rows.every((r) => r.structural && r.pass) &&
    overallMean !== null &&
    overallMean >= 85 &&
    Object.keys(core).length === 11 &&
    Object.values(core).every(
      (a) => a.length === 3 && mean(a) !== null && mean(a) >= 85,
    ) &&
    comparisonRows.every((c) => c.pass);
  return {
    mode,
    qualificationEligible: mode === "live_evidence" && thresholdsPassed,
    thresholdsPassed,
    overallMean,
    coreMeans,
    rows,
    comparisons: comparisonRows,
    provenanceNotice:
      "Consistency checks do not independently authenticate provider receipts. Management must verify live evidence origin before acceptance.",
  };
}

import * as prior from "./rc3.mjs";
import { calculate as legacy } from "./deterministic.mjs";
import { ContractError, canonicalJSON, digest } from "./contracts.mjs";
export const version = "0.1.4";
export const bands = Object.freeze(
  [
    ["none", 0, 0],
    ["h1_10", 1, 10],
    ["h11_20", 11, 20],
    ["h21_30", 21, 30],
    ["h31_40", 31, 40],
  ].map(Object.freeze),
);
export function band(code) {
  const row = bands.find(([key]) => key === code);
  if (!row) throw new ContractError("INVALID_ANSWERS", "hours");
  return { lower: row[1], upper: row[2] };
}
export function normalizeRequest(raw) {
  if (raw?.contractVersion !== version) return prior.normalizeRequest(raw);
  const hours = raw.answers?.hours;
  const { lower } = band(hours);
  if (raw.highHoursConfirmed !== false)
    throw new ContractError("INVALID_REQUEST");
  const v = prior.normalizeRequest({
    ...raw,
    contractVersion: prior.version,
    answers: {
      ...raw.answers,
      businessDescription: Object.hasOwn(raw.answers, "businessDescription")
        ? raw.answers.businessDescription
        : "",
      hours: String(lower),
    },
  });
  return { ...v, contractVersion: version, answers: { ...v.answers, hours } };
}
// Presence gate only. Call with canonical answers; no semantic scoring.
export function personalizationEligible(answers) {
  return typeof answers?.businessDescription === "string" &&
    answers.businessDescription.trim().length > 0;
}
export function calculate(a) {
  const hours = band(a.hours);
  const map = (f) => ({ lower: f(hours.lower), upper: f(hours.upper) });
  // Only presence of repetitive work affects the inherited qualitative scoring.
  const qualitative = legacy({ ...a, hours: String(hours.lower) });
  const annual = (h) => Number(a.people) * Number(a.weeks) * h;
  const cents = Math.round(
    Number(a.basis === "annual" ? a.salary : a.rate) * 100,
  );
  const divisor = a.basis === "annual" ? 208000 : 100;
  const value = (h) => (annual(h) * cents) / divisor;
  return {
    ...qualitative,
    weeklyHoursPerPerson: hours,
    weeklyTeamHours: map((h) => h * Number(a.people)),
    annualHours: map(annual),
    annualLaborCostUsd: map(value),
    hypotheticalScenario: {
      reductionFraction: 0.25,
      annualHoursAvailable: map((h) => annual(h) / 4),
      annualLaborValueUsd: map((h) => value(h) / 4),
    },
  };
}
export async function prepare(raw) {
  if (raw?.contractVersion !== version) return prior.prepare(raw);
  const request = normalizeRequest(raw),
    results = calculate(request.answers);
  const { intent, idempotencyKey, ...immutable } = request;
  return {
    request,
    results,
    capabilityDigest: await digest(idempotencyKey),
    requestFingerprint: await digest(canonicalJSON(immutable)),
    snapshotDigest: await digest(
      canonicalJSON({ ...immutable, questionnaireVersion: "1", results }),
    ),
  };
}
export function materialityProjection(p) {
  if (p.request.contractVersion !== version)
    return prior.materialityProjection(p);
  const { lower, upper } = p.results.annualLaborCostUsd;
  const at = (cost) =>
    prior.materialityProjection({
      ...p,
      results: { annualLaborCostUsd: cost },
    });
  const lo = at(lower),
    hi = at(upper);
  if (lo.bounds) lo.bounds.upperRatio = hi.bounds.upperRatio;
  return lo;
}
export function intelligenceInput(p) {
  if (p.request.contractVersion !== version) return prior.intelligenceInput(p);
  const a = p.request.answers;
  if (canonicalJSON(calculate(a)) !== canonicalJSON(p.results))
    throw new ContractError("INVALID_RESPONSE");
  const input = prior.intelligenceInput({
    ...p,
    request: { ...p.request, contractVersion: prior.version },
    results: {
      ...p.results,
      annualLaborCostUsd: p.results.annualLaborCostUsd.lower,
    },
  });
  input.intelligenceVersion = version;
  const m = materialityProjection(p);
  input.context.commercialContext.materiality = m;
  input.evidence = input.evidence.filter(
    (e) =>
      !["metric.annual_hours", "metric.labor_cost_revenue_ratio"].includes(
        e.id,
      ),
  );
  input.evidence.push(
    {
      id: "metric.annual_hours_range",
      kind: "deterministic",
      value: p.results.annualHours,
    },
    { id: "answer.weekly_hours_range", kind: "reported", value: band(a.hours) },
  );
  if (m.status === "available")
    input.evidence.push({
      id: "metric.labor_cost_revenue_ratio",
      kind: "deterministic",
      value: JSON.stringify(m.bounds),
    });
  return input;
}

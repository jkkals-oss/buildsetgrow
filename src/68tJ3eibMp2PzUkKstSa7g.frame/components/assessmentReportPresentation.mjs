// Presentation mapping only. Report data and materiality arithmetic are owned by Thread 1.
import { reportProjection } from "../../../shared/assessment/v1/report.mjs";
import { canonicalJSON } from "../../../shared/assessment/v1/contracts.mjs";
const num = (v) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(v);
const usd = (v) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(v);
// Outward rounding, with open/inclusive semantics explicitly identified as approximations.
export function materialityText(m) {
  const prefix =
    "Modeled annual labor-cost equivalent relative to reported revenue (not savings or actual loss): ";
  if (!m?.bounds)
    return prefix + "Unavailable — positive revenue interval not established.";
  const b = m.bounds;
  const lo = Math.floor(b.lowerRatio * 10000) / 100,
    hi = Math.ceil(b.upperRatio * 10000) / 100;
  if (b.lowerRatio === 0 && b.upperRatio === 0)
    return (
      prefix +
      "0% for the reported positive revenue interval." +
      (m.status === "conditional"
        ? " Conditional on the reported band applying."
        : "")
    );
  return (
    prefix +
    "approximately " +
    num(lo) +
    "% to " +
    num(hi) +
    "% (outward-rounded; underlying lower bound " +
    (b.lowerInclusive ? "inclusive" : "exclusive") +
    ", upper bound " +
    (b.upperInclusive ? "inclusive" : "exclusive") +
    ")." +
    (m.status === "conditional"
      ? " Conditional on the reported band applying to this pre-revenue / newly established business."
      : "")
  );
}
export function makeReportPresentation({
  answers,
  results,
  fictional = false,
  view = {},
  context = null,
}) {
  // Local diagnostic projection requires no capability or hash generation. Connected AI requires the exact prepared snapshot.
  const prepared = context?.prepared ?? {
    request: { contractVersion: "0.1.3", answers },
    results,
  };
  if (
    context &&
    canonicalJSON(prepared.request.answers) !== canonicalJSON(answers)
  )
    throw Error("Superseded report snapshot");
  const response =
    !fictional && view.intelligence === "complete"
      ? (context?.response ?? null)
      : null;
  if (view.intelligence === "complete" && !fictional && !response)
    throw Error("Current personalized snapshot unavailable");
  const r = reportProjection({
    prepared,
    response,
    fictional,
    unavailable: ["unavailable", "disabled", "rejected"].includes(
      view.intelligence,
    ),
  });
  const sections = [];
  const add = (heading, paragraphs) =>
    sections.push({
      heading,
      paragraphs: paragraphs.filter((x) => typeof x === "string" && x.length),
    });
  if (r.state === "personalized") {
    personalized(r, add, response.intelligence.diagnosis, answers);
    return {
      title: "Business assessment",
      stateLabel: r.guidanceLabel,
      stateNotice:
        "Based on your answers and AI analysis. Verify assumptions before investing. Review commercially sensitive details before sharing.",
      sections,
    };
  }
  add("Business context", [
    r.business.industry + " | " + r.business.size + " | " + r.business.priority,
    "Reported revenue: " +
      (r.business.commercial.annualRevenueLabel ?? "Not answered"),
    "Revenue trajectory: " +
      (r.business.commercial.revenueTrajectoryLabel ?? "Not answered"),
    materialityText(r.business.commercial.materiality),
  ]);
  const x = r.diagnostics;
  add("Financial findings", [
    "Weekly team hours: " + num(x.weeklyTeamHours),
    "Annual repetitive operational hours: " + num(x.annualHours),
    "Modeled annual labor-cost equivalent: " + usd(x.annualLaborCostUsd),
    "Hypothetical 25% reduction: " +
      num(x.hypotheticalScenario.annualHoursAvailable) +
      " hours; " +
      usd(x.hypotheticalScenario.annualLaborValueUsd) +
      " modeled value.",
  ]);
  add(
    "Operational pressure",
    x.scores.map((s) => s.title + ": " + s.score + "/100"),
  );
  add("Commercial opportunities", [
    ...x.growthOpportunities.map((g) =>
      [g.title, g.detail].filter(Boolean).join(" — "),
    ),
    "Reported growth barrier: " + x.barrierLabel,
  ]);
  for (const s of r.recommendations) add(s.title, [s.detail, s.reason]);
  add("Implementation sequence", [x.implementationApproach]);
  add("Methodology", [r.methodology]);
  return {
    title: r.label,
    stateLabel: r.state === "sample" ? "Fictional sample" : r.guidanceLabel,
    stateNotice:
      "Exported findings may contain commercially sensitive information. Review before sharing. " +
      (r.state === "diagnostic"
        ? "Personalized analysis not included in this report."
        : ""),
    sections,
  };
}
function personalized(
  r,
  add,
  { primaryConstraint: constraint, findings },
  answers,
) {
  const { diagnosis: d, diagnostics: x, sequence: q, business: b } = r;
  // Surface operational evidence and a commercial signal first. Preserve every other finding below.
  const answersOnly = (pattern) =>
    d.findings.filter((_, i) =>
      findings[i].evidenceRefs.some((ref) => pattern.test(ref)),
    );
  const commercial = answersOnly(
    /^answer\.(customer_data|customer_experience|product|revenue_channels)$/,
  );
  const operations = answersOnly(/^answer\./).filter(
    (f) => !commercial.includes(f),
  );
  const key = [...operations.slice(0, 2), ...commercial.slice(0, 1)];
  if (!key.length) key.push(...d.findings.slice(0, 2));
  const status = {
    reported: "You reported",
    deterministic: "Calculated from your answers",
    hypothesis: "Worth testing",
    unknown: "Still unclear",
    conflicting: "Conflicting signals",
  };
  const method = {
    configure_existing: "Adjust your current tools",
    integrate_existing: "Connect your current tools",
    targeted_extension: "Extend a specific feature",
    new_product: "Consider a new product",
    evaluate_first: "Evaluate the options first",
  };
  const readiness = {
    explore: "Explore now",
    conditional: "Proceed only if the conditions below are met",
    defer: "Wait for now",
  };
  const finding = (f) => status[f.status] + " — " + f.statement;
  add("Executive summary", [d.summary]);
  add("Key operational and commercial findings", [
    "Main constraint — " +
      {
        demand: "Generating demand",
        fulfillment: "Delivering on commitments",
        decision: "Decision-making",
        systems: "Systems and tools",
        commercial_capability: "Sales and customer development",
        mixed: "Several factors",
        none_identified: "None identified",
        unclear: "More information needed",
      }[constraint],
    ...key.map(finding),
    "Growth barrier — " + x.barrierLabel,
  ]);
  const h = x.hypotheticalScenario;
  add("Financial opportunity", [
    answers.people +
      " people × " +
      answers.hours +
      " hours per week × " +
      answers.weeks +
      " weeks = " +
      num(x.annualHours) +
      " hours a year, equivalent to " +
      usd(x.annualLaborCostUsd) +
      " in labor costs at " +
      usd(x.hourlyRateUsd) +
      " per hour" +
      (answers.basis === "annual"
        ? " (annual pay divided by 2,080 hours)"
        : "") +
      ".",
    "A hypothetical 25% reduction would free " +
      num(h.annualHoursAvailable) +
      " hours a year, valued at " +
      usd(h.annualLaborValueUsd) +
      ". This is an illustration, not guaranteed savings.",
    "Reported revenue — " +
      (b.commercial.annualRevenueLabel ?? "Not answered") +
      "  |  Trend — " +
      (b.commercial.revenueTrajectoryLabel ?? "Not answered"),
    materialityText(b.commercial.materiality),
  ]);
  if (r.restraintRationale)
    add("No immediate investment recommended", [r.restraintRationale]);
  for (const [i, s] of r.recommendations.entries())
    add("Priority " + (i + 1) + " · " + s.title, [
      s.problem,
      s.priorityRationale,
      method[s.implementation] + " · " + readiness[s.readiness],
      ...s.dependencies.map((t) => "Depends on — " + t),
      ...s.prerequisites.map((t) => "Before starting — " + t),
    ]);
  if (q)
    add("Recommended implementation sequence", [
      q.initialFocus,
      q.growthBarrierResponse,
      ...q.expansionConditions.map((t) => "Before expanding — " + t),
    ]);
  add("Supporting analysis", [
    x.scores.map((s) => s.title + " " + s.score + "/100").join("  ·  "),
    "Pressure scores reflect your answers, not industry benchmarks.",
    ...d.findings.filter((f) => !key.includes(f)).map(finding),
    ...d.unknowns.map((u) => u.question + " " + u.whyItMatters),
    ...d.conflicts.map((c) => c.description + " " + c.implication),
    r.methodology,
  ]);
  for (const [i, s] of r.recommendations.entries()) {
    add("How priority " + (i + 1) + " would work", [
      s.existingTechnologyConsideration,
      ...s.capabilities.map((t) => "• " + t),
      ...s.workflow.map(
        (w, j) => j + 1 + ". " + w.actor + " — " + w.action + " " + w.outcome,
      ),
    ]);
    add("Benefits and assumptions for priority " + (i + 1), [
      ...s.value.map((v) => v.explanation),
      ...s.assumptions.map(
        (a) =>
          "Assumption — " +
          a.statement +
          " If that changes — " +
          a.consequenceIfFalse,
      ),
      ...s.unlocks.map((t) => "What this makes possible — " + t),
    ]);
  }
  add("Next steps with BuildSetGrow", [
    "Review the findings with your team and confirm any open questions. If you want help, bring one workflow to a BuildSetGrow consultation to discuss what to test and how to measure it before committing to an investment.",
  ]);
}

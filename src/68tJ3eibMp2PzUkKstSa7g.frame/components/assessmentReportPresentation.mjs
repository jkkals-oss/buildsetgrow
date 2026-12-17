import {missingDescriptionNotice,observationHeading,observationNotice,observationText,reportedFindingText,explorationHeading,explorationNotice,considerationText,approachHeading,approachNotice} from "./assessmentCommercialPresentation.mjs";
import { band, personalizationEligible } from "../../../shared/assessment/v1/ranges.mjs";
// Presentation mapping only. Report data and materiality arithmetic are owned by Thread 1.
import { reportProjection } from "../../../shared/assessment/v1/report.mjs";
import { canonicalJSON } from "../../../shared/assessment/v1/contracts.mjs";
const formatNumber = (v) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(v);
const formatUsd = (v) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(v);
const span = (v, format) =>
  typeof v === "number"
    ? format(v)
    : v.lower === v.upper
      ? format(v.lower)
      : format(v.lower) + "–" + format(v.upper);
export const num = (v) => span(v, formatNumber);
export const usd = (v) => span(v, formatUsd);
const consultation =
  "Talk with BuildSetGrow about one practical next step at https://buildsetgrow.com/#contact";
export function materialityText(m) {
  if (!m?.bounds)
    return "A revenue comparison needs a reported range with a positive minimum.";
  const b = m.bounds;
  const lo = Math.floor(b.lowerRatio * 10000) / 100,
    hi = Math.ceil(b.upperRatio * 10000) / 100;
  const range =
    hi === 0 ? "0%" : "more than " + num(lo) + "% and up to " + num(hi) + "%";
  return (
    "The modeled labor value represents " +
    range +
    " of reported revenue (approximate). This does not measure savings or losses." +
    (m.status === "conditional"
      ? " This comparison applies only if the revenue range describes current sales."
      : "")
  );
}
export function currentReportProjection({
  answers,
  results,
  fictional = false,
  view = {},
  context = null,
}) {
  // Local diagnostic projection requires no capability or hash generation. Connected AI requires the exact prepared snapshot.
  const prepared = context?.prepared ?? {
    request: {
      contractVersion: results.weeklyHoursPerPerson ? "0.1.4" : "0.1.3",
      answers,
    },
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
  return reportProjection({
    prepared,
    response,
    fictional,
    unavailable: ["unavailable", "disabled", "rejected"].includes(
      view.intelligence,
    ),
  });
}
export function makeReportPresentation({answers,results,fictional=false,view={},context=null}) {
  const r=currentReportProjection({answers,results,fictional,view,context});
  const response=context?.response;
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
    r.business.industry + " · " + r.business.size + " employees",
    "Business objective — " +
      (r.business.priority === "Both"
        ? "Reduce operating costs and grow revenue"
        : r.business.priority),
    "Reported revenue: " +
      (r.business.commercial.annualRevenueLabel ?? "Not answered"),
    "Revenue trajectory: " +
      (r.business.commercial.revenueTrajectoryLabel ?? "Not answered"),
    materialityText(r.business.commercial.materiality),
  ]);
  const x = r.diagnostics;
  add("Reported business findings",["Reported information and modeled estimates, not a verified business diagnosis.",...reportedFindingText(x,{exporting:true})]);
  add("Financial findings", [
    (results.weeklyHoursPerPerson
      ? "Weekly hours per person: " +
        num(results.weeklyHoursPerPerson) +
        "   ·   "
      : "") +
      "Weekly team hours: " +
      num(x.weeklyTeamHours),
    "Annual repetitive operational hours: " + num(x.annualHours),
    "Modeled annual labor-cost equivalent: " + usd(x.annualLaborCostUsd),
    "Hypothetical 25% reduction: " +
      num(x.hypotheticalScenario.annualHoursAvailable) +
      " hours, worth " +
      usd(x.hypotheticalScenario.annualLaborValueUsd) +
      " in modeled labor value.",
  ]);
  add(
    "Operational pressure",
    x.scores.map((s) => s.title + ": " + s.score + "/100"),
  );
  add(observationHeading, [observationNotice,...observationText(x),"Reported growth barrier: " + x.barrierLabel]);
  add(explorationHeading, [explorationNotice,...considerationText(x).flatMap(c=>[c.title,c.detail])]);
  add(approachHeading, [x.implementationApproach,approachNotice]);
  add("Methodology", [r.methodology]);
  add("Next steps with BuildSetGrow", [consultation]);
  return {
    title: results.weeklyHoursPerPerson
      ? "Business growth assessment"
      : r.label,
    stateLabel: r.state === "sample" ? "Fictional sample" : "Calculated assessment — not personalized",
    stateNotice:
      "Exported findings may contain commercially sensitive information. Review before sharing. " +
      (!fictional&&!personalizationEligible(answers)
        ? missingDescriptionNotice
        : r.state === "diagnostic" ? "Personalized analysis not included in this report." : r.state === "unavailable" ? "Personalized recommendations are unavailable." : ""),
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
      (answers.hours.startsWith("h") || answers.hours === "none"
        ? num(band(answers.hours))
        : answers.hours) +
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
    consultation,
    "Review the findings with your team and confirm any open questions. If you want help, bring one workflow to a BuildSetGrow consultation to discuss what to test and how to measure it before committing to an investment.",
  ]);
}

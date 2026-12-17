# BuildSetGrow 0.1.4 • bounded repetitive work

This supersedes exact hours for new submissions. Keep assessmentVersion and questionnaireVersion at "1". The request and intelligence contractVersion is "0.1.4". Use highHoursConfirmed=false. answers.hours is a required exact string enum. No whitespace coercion, numeric submission or default is allowed.

| Value | Hours per person per week |
|---|---|
| none | 0 |
| h1_10 | 1–10 |
| h11_20 | 11–20 |
| h21_30 | 21–30 |
| h31_40 | 31–40 |

Normalize other answers under the 0.1.3 rules. The selection stays in the immutable answers. The result fields weeklyHoursPerPerson, weeklyTeamHours, annualHours, annualLaborCostUsd and both hypothetical quantities are closed {lower,upper} intervals, even at zero. Multiply both endpoints by people and then working weeks. Labor value uses the reported hourly amount or salary divided by 2,080, without rounding intermediate rates. The 25% illustration divides each annual endpoint by four. The same canonical SHA-256 snapshot construction includes the successor version, normalized answers and all result bounds. Verify results and recompute the digest before personalized export. Earlier exact versions can recover existing snapshots only.

For positive revenue [L,U) and positive modeled cost [a,b], the ratio is (a/U,b/L]. At open upper revenue use zero as the unattained lower limit. At zero cost use [0,0] when revenue is strictly positive. Under $500K and unreported revenue lack a positive minimum. Combined pre-revenue or newly established status makes any supported comparison conditional. Round displayed lower percentages down and upper percentages up. Never treat labor value as realized savings, loss, margin or spending capacity.

Send the weekly and annual intervals through answer.weekly_hours_range and metric.annual_hours_range and annualHours in signals. Exclude compensation, labor dollars and conditional ratios from affirmative evidence. Keep the 18,500 UTF-16 aggregate ceiling, 16,000 target, inherited byte and field limits, zero-solution outcome, evidence, sequence, commercial and refusal checks. The output schema retains its shape with the version pinned to 0.1.4. Mechanical validation cannot prove every financial statement in free prose. Independent review remains necessary.

The same-tree shared/assessment/v1/integration.json identifies the exact dependencies. New configured claims require the 0.1.4 declaration, an unexpired approved tariff, global admission and a durable reservation. Budget denials use the existing AI_UNCONFIGURED terminal fallback with no claim. No customer response exposes the internal balance.

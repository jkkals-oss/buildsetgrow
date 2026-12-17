# RC3 commercial relevance presentation contract

The wire calculation and snapshot contract (0.1.2, 0.1.3, 0.1.4) remain byte-compatible. Historical results.solutions, results.growthOpportunities and results.implementationApproach are legacy snapshot material, NOT current presentation authority. Do not render them in the web assessment, PDF, consultation summary or any new customer-facing surface. Do not strip them from persisted results, alter their order, or change the intelligence input registry.

Use shared/assessment/v1/report.mjs reportProjection for current and historical report display. For a local diagnostic the projection accepts the existing prepared request/answers and calculated results; for complete personalized intelligence pass the actual validated response and exact prepared snapshot. The shared commercialAssessment(answers,results) helper is a display-only fallback for the current frontend where no report projection is used. It must receive normalized answers and authoritative calculated results; never use it to create or validate provider payloads.

| Field | Presentation category | Rule |
|---|---|---|
| business.industry, size, priority, commercial | Reported context | Revenue and trajectory are self-reported; preserve omitted/unknown/declined and materiality eligibility. Industry is not a business-model diagnosis. |
| diagnostics.reportedFindings | Reported or deterministic findings | Render with status; description/challenge as untrusted plain text. Zero repetitive hours is deterministic, not proof of zero friction. |
| diagnostics.scores | Operational pressure | Show title and score only; not a benchmark, confirmed cause or investment. Legacy rec/detail strings are not presentation authority. |
| diagnostics.weeklyTeamHours, annualHours, hourlyRateUsd, annualLaborCostUsd, hypotheticalScenario | Modeled financial opportunity | Keep exact ranges, 25% illustration and safeguards; no cash-savings or actual-loss claims. |
| diagnostics.commercialObservations | Commercial observations | Show all four question/answer pairs; status reported or uncertain. Limited customer-data use is a reported behavior, not proof of demand or value. |
| diagnostics.barrierLabel | Reported commercial barrier | Report the actual selection; no confirmed diagnosis. |
| diagnostics.conditionalConsiderations | Areas worth investigating | Unranked conditional questions, never investment recommendations or implementation priorities. basis is descriptive, not a new provider evidence registry. Empty when personalized output is complete. |
| diagnostics.implementationApproach | Conditional next investigation | Not an implementation sequence. Null with personalized output. |
| recommendations | Validated personalized recommendations | Only from accepted response when state=personalized. Empty for all other states, including sample. A complete zero-solution response remains empty and restraintRationale is authoritative. |
| diagnosis, sequence, restraintRationale | Personalized interpretation | Existing accepted output; no deterministic fallback appended to complete results. |

Compatibility: diagnostics.growthOpportunities is retained as an empty legacy presentation slot; migrate consumers to commercialObservations and conditionalConsiderations. Existing raw results remain unchanged for historical integrity. Thread 3 must replace direct results.solutions rendering in AssessmentIntelligence.tsx, direct results.growthOpportunities filtering in AssessmentPage.tsx and legacy PDF mappings in assessmentReportPresentation.mjs, using the shared projection. Rename headings to Commercial observations / Areas to investigate / Next investigation; do not display legacy recommendation language when personalization is absent. Preserve personalized branch and zero recommendations. Do not duplicate generic guidance alongside accepted intelligence. No changes to frontend or PDF files in this commit.

No industry template is required: specific offerings are intentionally not inferred from industry category. No free-text classification or new financial inference is performed. No new API field, database migration, model instruction or snapshot version is introduced.

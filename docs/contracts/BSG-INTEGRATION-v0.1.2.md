# BSG-INTEGRATION-v0.1.2 — final consolidated candidate
Status: submitted for Management freeze; no implementation or release authority. December 15 2026. This file is the authoritative shared specification upon acceptance. All normative requirements are prospective, not evidence of execution.

## 1 Authority, source identity and precedence
Management amendments > this successor > pinned accepted component specifications as incorporated here > historical contracts for provenance > baseline for inherited behavior. Explicit final requirements override earlier candidate decisions, thresholds, sample behavior, schema version and proposed limits. Appendices retain historical text including superseded proposals; those proposals are NOT operative. No conflicting lower-level provision may silently override the main contract.
Baseline c8abc97b93233f8b39460d1fbc2a02f7b18ae478. AssessmentPage.tsx 450840288305a7c031a3872dd4d3fbb6e046dec9; migration ba741858ba32945f376982aa3f89915dc1b95d36; edge 41502c18a3b082c8ad4b97862f8d4d138ab84180; config 6211dfe3f45f8e61fc8604366187f2e899f78c60. BSG-01 closed source-only. v0.1.0 commit 7d1068c064ef215b8b0b60cf78e81194c3452d59 blob 7300e049fe15a71c71cff39a4d943e856432cbf1; v0.1.1 commit df834cc493708c0ee160afb31c8f9bb10059b9ee blob bdf77da504482fe8a1cfb31c7f70b0b9cfc87693. BSG-03 commit 29a212d6779434a8003cbb0b36f0c4e90dde5884, docs/bsg-03/: README.md 88cc76a55356eb9c27347aa88fcb33c375ba8aed; output.schema.json cb17770dbdf6a76ca6acb766f53890d991cba0bc; prompt.md 529c906703142d1cc0541d8f49b52510bb43e2f1; validate.mjs 17fa2bb5efd9b6d3353971abca9905d6340c2f69; validate.test.mjs 184be315341418f8d8b6d5d4d9bd659a2d1d0f3d; evaluation-targets.json 593114383cb5d7bb97cab5adc4bc364308cb740f. Preserve these unchanged. BSG-EXP-v0.1.0, BSG-QUAL-v0.1.0, BSG-QUAL-REC-v0.1.0 are originally conversation/Library publications, not Git commits; retrieved textual copies are included as historical appendices, not represented as byte-identical originals. Management accepts all four workstreams and the 112-control register. No historical source mutation.

## 2 Request and normalization (BE-MR03/05, EXP-REC01–03, REC-04, CON-R05)
Existing POST generate-assessment-recommendations, exact closed JSON object {contractVersion:"0.1.2",assessmentVersion:"1",intent:"submit"|"recover",idempotencyKey:string,isSample:false,highHoursConfirmed:boolean,answers:AnswersV1}. All properties required; no extras, duplicate keys, unsupported versions or coercion. 16 KiB UTF-8 streaming body ceiling; application/json; POST/OPTIONS only. All 23 answer fields required strings. No client scores, model choice, evidence, status or identifiers. Capability canonical 43-character unpadded base64url encoding of 32 random bytes, generated via CSPRNG, in memory only; no storage, URL, logs, analytics or model input. SHA256 digest only in database. Request fingerprint SHA256 of recursively lexically ordered compact ECMAScript JSON.stringify UTF-8 of {contractVersion,assessmentVersion,isSample,highHoursConfirmed,answers}; exclude intent and capability. Normalize before hash. highHoursConfirmed must be true for hours>40; canonical false at <=40, invalidation on people/hours changes in UI, backend checks threshold, no claim server can prove human interaction. Weekly team-hours preview people*hours. Explicit sample-to-real transition, review/disclosure before network, never edit-to-real automatically; samples and declined submissions stay local without network. Reload/reset clears capability/state, not a deletion request. No automatic submit on mount/rerender/edit or recovery failure.
 
## 2 Answer vocabulary and normalization
Trim text; normalize NFC; reject control characters except line breaks/tab in free text (normalize CRLF to LF); count length in UTF-16 code units matching existing UI. Exact case-sensitive enums after trim.
- industry: Accounting & financial services | Agriculture & farming | Automotive & repair | Construction & trades | Consumer goods | Distribution & wholesale | Education & training | Energy & utilities | Events & entertainment | Food & beverage | Healthcare & wellness | Hospitality & tourism | Insurance | Legal services | Manufacturing | Marketing & advertising | Media & publishing | Nonprofit organizations | Professional & business services | Real estate & property management | Retail & e-commerce | Technology & software | Transportation & logistics | Wine & spirits | Other.
- industryOther: required 1–120 when Other, otherwise canonical empty.
- size: 1–9 | 10–25 | 26–50 | 51–100 | 101+.
- priority: Reduce operating costs | Grow revenue | Both | Not sure yet.
- businessDescription, businessChallenge: each 0–500; untrusted self-report, never instructions.
- basis: annual | hourly.
- people: 0–10000 integer; hours: 0–168 increments 0.5; weeks: 1–52 integer; salary: 0–10000000 increments 0.01 if annual; rate: 0–1000 increments 0.01 if hourly. Inactive salary/rate canonical empty, not used. Active values must be nonempty decimal strings, no exponent, sign, commas, hex, Infinity or NaN; allow leading zeros and trailing decimal zeros, canonicalize to shortest exact decimal. Reject out-of-range or off-step via integer-scaled decimal validation. No team-size consistency rejection: labor count is estimate.
- owner, decisions, systems, visibility, growth, process: strings 0–3; ordered options exactly baseline lines 8–15.
- product, customerData, customerExperience, revenueChannels: strings 0–3; ordered options exactly baseline lines 16–64. Index 3 is unknown/not applicable, never affirmative evidence.
- growthBarrier: strings 0–5: technology/development capacity, time/staffing, customer insight/market clarity, funding/budget, no major barrier, not sure.
Canonical answers retain field names and string types; serialize in lexicographic key order for SHA-256 request fingerprint including versions, isSample and highHoursConfirmed; exclude intent. Ignore stale inactive values only after wire type/size checks. Only isSample:false is accepted by the endpoint; sample edits remain local until explicit transition. Samples are exclusively local; no endpoint call.

## 3 Deterministic authority
Server authoritative; extract pure scoring/fallback from baseline rather than invent rules. Annual hours=people*hours*weeks. Hourly rate=salary/2080 if annual else rate. Annual labor cost=annual hours*hourly rate. USD, value of reported time, NOT savings. Preserve baseline JS number arithmetic and rounding of scores; transport finite numbers without display rounding, UI formats hours max 1 decimal, cost whole USD. Domains owner_dependency=(owner+decisions), system_friction=(systems+visibility), growth_readiness=(growth+process); score=Math.round(sum/6*100); sort descending, ties original order. HighestDomainIds includes all max ties, even zero; frontend suppresses pressure claim if max zero. Growth opportunity IDs in baseline order product/customerData/customerExperience/revenueChannels; affirmative product/experience/channels 0 or 1, customerData 1 or 2. Fallback solutions exactly baseline recommendSolutions, industry profiles, strengths, stable ordering, max three, no duplicate digital concepts; implementation approach and barrier label exactly baseline lines 313–321. Preserve full baseline wording in pure extraction. No AI modifies these facts.
DeterministicResults object: annualHours:number, hourlyRateUsd:number, annualLaborCostUsd:number, scores:Array<{id:owner_dependency|system_friction|growth_readiness,title:string,score:integer,rec:string,detail:string}>, highestDomainIds:domain ID array, growthOpportunities:Array<{id:product|customerData|customerExperience|revenueChannels,title:string,detail:string}>, solutions:Array<{id:connected|sales|product|experience|channels,title:string,detail:string,reason:string,category:operations|growth,strength:number}>, implementationApproach:string, barrierLabel:string. No additional properties. Arrays ordered as above. All fields required.



## 3 Deterministic extensions and physical ownership
One shared versioned pure module proposed at shared/assessment/v1/ (BSG-02 owns calculation, normalization, dictionary, fallback; BSG-04 consumes, no duplicate implementation; BSG-05 oracle independent). Preserve all baseline options, JS arithmetic, stable ties, industry profiles, growth opportunity flags and solution ordering. Add weeklyTeamHours:number and hypotheticalScenario:{reductionFraction:0.25,annualHoursAvailable:number,annualLaborValueUsd:number} to DeterministicResults above. Annual scenario=annualHours*0.25 and annualLaborCostUsd*0.25, no intermediate rounding. Hours display max one decimal, cost whole USD, hourly rate max two decimals if displayed. Highest IDs includes all maximum ties, stable owner/system/growth; zero means low reported pressure not a highest-pressure claim; grammatical one/two/three-way tie display. Client local immediate results; server independently recalculates using shared module; mismatch blocks personalization, never overwrite silently. Sample: 1920h/$67200, 480h/$16800 scenario, 83/83/83. Existing baseline wording authoritative. Financial metrics are time equivalents, not cash savings or forecasts.
BSG-02 owns edge adapter, SQL migrations, service-only RPCs, shared contracts and deterministic module; BSG-03 owns prompt/semantic rules and validator corrections, BSG-04 owns presentation, transport, submission coordinator and privacy UI, BSG-05 independent tests and reference under qualification/bsg-05. Shared schema/validator pinned versions consumed by adapter; no new framework or worker service; logical separation not one file per responsibility. Physical paths other than existing endpoint and migrations are proposed implementation placement, not requirement for file proliferation. Separate additive SQL deployability, lockfiles, isolated engineering branches and review; implementation held until acceptance.

## 4. Immutable snapshot and normalized intelligence input (BE-MR01/03)
Server internal snapshot {snapshotId:UUID, snapshotDigest:lowercase SHA256 hex, questionnaireVersion:"1", assessmentVersion:"1", contractVersion:"0.1.2", isSample:false, highHoursConfirmed:boolean, answers:AnswersV1, results:DeterministicResults}. UUID assigned at persistence (reuse assessment row UUID as snapshotId; one immutable snapshot per row). Digest is SHA256 of recursively lexically ordered canonical JSON of questionnaireVersion, assessmentVersion, contractVersion, isSample, highHoursConfirmed, answers, results, excluding UUID and operational timestamps. Snapshot and generation configuration frozen for a claimed attempt; no mutable client assertions. Store digest separately from request fingerprint; server generated; not a capability. No snapshot UUID/digest transmitted to model unless expressly required; server binds returned output to attempt and snapshot out of band.
Model payload closed object {intelligenceVersion:"0.1.1",questionnaireVersion:"1",assessmentVersion:"1",isSample:false,context:{industry:string,industryOther:string|null,businessDescription:string|null,businessChallenge:string|null,teamSize:string,priority:string},labeledAnswers:Array<{id:string,label:string,optionIndex:integer,optionLabel:string}>,growthBarrier:{id:"answer.growth_barrier",optionIndex:integer,optionLabel:string},signals:{annualHours:number,pressureScores:Array<{id:domainId,score:integer}>,commercialOpportunityIds:Array<growth opportunity ID>},evidence:Array<{id:string,kind:"reported"|"deterministic",value:string|number}>}. All keys required; no extras; context nullable only where absent. labeledAnswers exactly the ten non-barrier indexed owner/decisions/systems/visibility/growth/process/product/customerData/customerExperience/revenueChannels items, baseline order and labels. Registry identifiers server-owned; exact mapping: context.industry, context.industry_other, context.description, context.challenge, context.team_size, context.priority; answer.owner, answer.decisions, answer.systems, answer.visibility, answer.growth, answer.process, answer.product, answer.customer_data, answer.customer_experience, answer.revenue_channels, answer.growth_barrier; metric.annual_hours; score.owner_dependency, score.system_friction, score.growth_readiness. Each appears once, omit absent optional context evidence, retain unknown option label as reported uncertainty not affirmative evidence. Registry values match payload; labels baseline dictionary, numeric score values canonical, no arbitrary client IDs. Commercial signals are derived from baseline flags; industry hints and fallback suggestions not independent evidence. No salary, hourly rate, annual labor cost, scenario dollar value, people, hours/week, weeks, raw financial fields, IDs, IP, capability, logs, provider secrets or raw request. Free text still may contain financial/private data; warn users not to enter confidential or identifying information; no claim of perfect redaction. Registry naming is normative for this successor; BSG-05 independently checks exact correspondence with the baseline labels and evidence values.



## 5 Intelligence contract (REC-01, INT-MR01–06, CON-R01–03)
The authoritative reduced output is the pinned BSG-03 schema with exactly two normative changes: root contractVersion enum 0.1.2 and the additional three value mechanisms below. Input intelligenceVersion becomes 0.1.2 for this matched schema/prompt/validator version; questionnaire and assessment version stay 1. No competing output wrapper. Schema in Appendix A is the complete successor shape. Historical schema/validator/prompt stay untouched; create matched versioned successor artifacts only after activation. The seven inherited mechanisms capacity_recovery, project_customer_mix, commercial_yield, retention, fulfillment_reliability, recurring_revenue, new_products_services plus customer_acquisition_conversion (evidenced demand/conversion), cost_avoidance (avoidable rework/spend/loss), decision_quality_risk_reduction (improved choices, exception detection and risk reduction). Each requires qualitative business-specific explanation, no invented quantitative outcomes. Demand creation distinct from customer qualification, mix, yield, self-service and delivery efficiency. Preserve reduced diagnosis/findings/unknowns/conflicts, seven solution families, readiness and implementation enums, zero–three distinct concepts, prerequisites, assumptions, dependencies, ordered sequence and restraint. No invented company facts, savings or revenue; do not force investment or automatic engagement assignment.
INT-R01: validate all anyOf branches by actual type and schema, null only where nullable; reject null elsewhere, duplicate JSON member names, unknown keys/types, empty strings, malformed/nonfinite values. Historical validator is not sufficient unchanged. INT-R02: each solution must link at least one affirmative evidence-bearing finding with status reported/deterministic/hypothesis and valid nonempty refs; unknown/conflicting findings may supplement but cannot alone establish affirmative support; unknown answer indices remain uncertainty, not affirmative proof. Mechanical status/ref checks are necessary not sufficient for entailment. INT-R03: enforce bounds below before publishing; reject entire output, no truncating or repairing. INT-R04: independent semantic evaluation, detected material invalidity rejects entire response; no claim mechanical pass certifies semantics; no second model. INT-R05: expanded fixture and counterfactual controls, all original and successor tests. INT-R06: actual provider strict schema, response/refusal/truncation handling and model settings qualify separately; no tools/retrieval, no live invocation authorized.
Field bounds (UTF-16 units, nonblank, no unpaired surrogates; all enums exact): IDs 1–64 [A-Za-z0-9_.-]+, registry refs exact membership; diagnosis.summary 1200; findings.statement 500; unknown.question 240, whyItMatters 400; conflict.description/implication 500 each; solution.title 120, problem 600, capabilities entries 240, workflow.actor 120/action 300/outcome 300; value.explanation 400; existingTechnologyConsideration/priorityRationale 600 each; prerequisite.description 400; assumption.statement/consequenceIfFalse 400 each; unlock entries 240; sequence.initialFocus/growthBarrierResponse 600 each, expansionConditions entries 300; restraintRationale 800. Collection maxima: findings 12, unknowns 6, conflicts 4, each evidence ref array 8, supportingFamilies 6, findingIds 8, capabilities 8, workflow 6, value 5, prerequisites 6, dependsOn 2, assumptions 5, unlocks 5, orderedSolutionIds 3, expansionConditions 5, solutions 3. Preserve inherited minimum cardinality and uniqueness, exact order permutation and acyclic graph. Total all output string values <=18000 UTF-16 units; serialized output <=64 KiB UTF-8, raw provider response <=256 KiB streaming; accepted frontend envelope <=96 KiB UTF-8; depth <=24 for incoming and model JSON; no silent truncation. Bounds are delegated engineering decisions, subject to boundary/viewport and provider qualification. No extra model calls. All valid zero-solution success requires no_immediate_investment, sequence null, nonblank restraintRationale; other dispositions require 1–3 solutions, nonnull sequence, null restraint rationale.
Server constructs prompt + untrusted minimized input using pinned prompt plus versioned mandatory corrections; model cannot choose prompt/settings or change snapshot. Provider Responses strict text.format candidate name bsg03_v012 with Appendix A schema; actual API compatibility unverified. Model labels GPT-6.3 Astra and GPT-6.2 Sol, medium reasoning and 8192 output token ceiling candidate, configurable timeout and actual API identifier subject to qualification. No public activation. Store requested/returned model/snapshot, prompt version/blob, schema/validator version/blob, snapshot digest, attempt, requested reasoning and token cap, provider request ID if known, timestamp, validation outcome (not_run/passed_mechanical/rejected), usage certainty, actual reported usage including reasoning without double count. No internal provenance in public projection beyond snapshot correlation.

## 6 Lifecycle, recovery, failure (BE-MR02/03/06, REC-04/05/06)
Atomic transaction on submit: validate, enforce rate, lookup digest, compare immutable fingerprint; if existing and unexpired return state, never claim again; if absent insert snapshot + pending, reserve one generation claim and usage row in same transaction if enabled/configured and capacity available. Only creator may claim once. If AI disabled/unconfigured or no capacity, terminal fallback (capacity may instead reject before insertion with 429; choose pre-insert 429 for global active cap); no orphaned pending takeover. DB clock, pending/generating deadline, unique attempt ID, status+attempt+snapshot+deadline fencing. Never provider call inside transaction. Hold originating edge invocation open for bounded call and terminal persistence; no assumption post-response execution; no extra infrastructure. Configurable provider/overall deadline; 15s/25s provisional, generation lifetime > provider timeout plus overhead; qualify actual proxy/runtime/model durations. Provider retries zero; uncertain dispatch/outcome never initiates another attempt. Terminal complete/failed immutable except administrative deletion; late result cannot overwrite or recreate row. On expired pending/generating reconcile to failed GENERATION_EXPIRED, mark unknown usage when appropriate. Existing submit/recover may perform this narrowly scoped terminal reconciliation, never insert or claim for recover. Recovery read-only with respect to creation and inference; same capability and fingerprint, intent excluded. Absent/expired/deleted/mismatched/legacy record recovery => generic 404 RECOVERY_UNAVAILABLE, no data/existence disclosure. Submit mismatch valid capability 409 IDEMPOTENCY_CONFLICT; expired existing record 409 ASSESSMENT_EXPIRED, no data; fully deleted capability may be treated as new submit only under approved retention-scoped semantics. No permanent tombstones, signed issuance or automatic resubmission. Unknown DB commit/outcome returns 503 SERVICE_UNAVAILABLE, frontend persistence unknown until verified; never infer absence from failed transport. No GET/UUID retrieval.
Physical generation pending/generating/complete/failed; public intelligence pending/generating/complete/disabled/rejected/unavailable. AI_DISABLED => disabled; INVALID_OUTPUT => rejected; other failed => unavailable. Local sample/declined => not_requested/not_stored; local transport ambiguity => unknown/unavailable. 200 terminal, 202 in progress. Poll recovery every 2s (one outstanding recovery; respect 429 Retry-After), initial UI window 30s configurable independent of backend deadline; explicit status check after window with same immutable request, no automatic new generation. Browser cancellation/poll stop not proof of backend/provider cancellation. Current revision only, stale response suppression on edit/reset/sample/reload/unmount.
Accepted response exact {contractVersion:"0.1.2",assessmentVersion:"1",requestId:UUID,snapshotId:UUID,snapshotDigest:hex64,persistenceStatus:"stored",generationStatus:"pending"|"generating"|"complete"|"failed",intelligenceStatus:"pending"|"generating"|"complete"|"disabled"|"rejected"|"unavailable",results:DeterministicResults,intelligence:AppendixAOutput|null,mode:"ai"|"deterministic",failureCode:string|null,retryAfterSeconds:integer|null}. requestId=snapshotId; complete iff intelligence nonnull and mode ai (including zero solutions); else null/deterministic. 202 retryAfterSeconds=2, terminal null; failureCode null for success/in-progress, AI_DISABLED, AI_UNCONFIGURED, PROVIDER_ERROR, PROVIDER_TIMEOUT, INVALID_OUTPUT, GENERATION_EXPIRED, PERSISTENCE_ERROR only if verified terminal persistence. Error exact {contractVersion:"0.1.2",error:{code:string,fieldErrors?:[{field:string,code:string}],retryAfterSeconds?:integer}}. 400 INVALID_REQUEST, 403 ORIGIN_NOT_ALLOWED, 405 METHOD_NOT_ALLOWED, 409 IDEMPOTENCY_CONFLICT/ASSESSMENT_EXPIRED, 413 BODY_TOO_LARGE, 415 UNSUPPORTED_MEDIA_TYPE, 422 UNSUPPORTED_VERSION/INVALID_ANSWERS/SAMPLE_LOCAL_ONLY/HIGH_HOURS_CONFIRMATION_REQUIRED, 429 RATE_LIMITED, 404 RECOVERY_UNAVAILABLE, 503 SERVICE_UNAVAILABLE. No raw answers, capabilities, secret/config diagnostics, exceptions; Cache-Control:no-store. Safe generic error for recovery absence/expiry/mismatch. Frontend deterministic projection renders validated output, not model-controlled markup or links; customer-visible IDs hidden, diagnosis and material unknowns/conflicts first, solution ordering by sequence, problem/capabilities/workflow/qualitative value/readiness/priority rationale/prerequisites/dependencies/initial focus; preserve uncertainty and no-investment success. Local fallback labeled industry-based, not personalized.

## 7 Persistence, security, privacy and experience
Reuse existing three tables; additive nullable legacy-compatible columns contract_version, request_fingerprint, snapshot_digest, high_hours_confirmed, generation_started_at/deadline_at/attempt_id, failure_code, completed_at, prompt_version and provenance; new row constraints and immutable canonical answers/results; idempotency_key digest hex only. Usage add unique attempt_id, provider ID, usage_known/cost_known, prompt_version, dispatch/outcome status; atomic claim and attempt row; known tokens nonnegative; unknown not zero; reserved_cost_usd=0; actual cost estimate only known pricing; existing spend fields retained unenforced. No historical row rewrite or v0.1.2 replay of legacy. Restrict all tables/RPCs via RLS, revoke PUBLIC/anon/authenticated, explicitly service-only grants, fixed search_path, server credentials never frontend. JWT off for anonymous endpoint, capability not public API key. Explicit allowlisted verified production origins (buildsetgrow.com and www only if verified), CORS not auth. Rate controls configurable: 10 new/min and 30 recovery/replay/min verified client, global 30 new/min and 120 replay/min, max 3 active, atomic database counters/claims; rate classification based on actual lookup not intent alone; missing trusted identity global protection; no arbitrary forwarding headers; HMAC pseudonymous trusted identity, no raw IP; 24h counter purge. No CAPTCHA or hard spend controls. Bound request/response streaming, no raw user text in logs, no secrets disclosed.
90 days from assessment created_at for individual row, usage, associated capability/lifecycle, read-time expiry then actual physical deletion; atomic usage child then parent or qualified cascade; admin service-only scoped deletion; no late recreation. Purge on verified existing Bolt-supported scheduler/operator mechanism, release gate if unavailable; no new worker. 24h counter physical deletion. Provider/backup retention separately verified, no universal erasure claim; no new dashboard/analytics. Optional deidentified aggregates only separately approved.
BSG-04 retains six steps, all choices, design system, unchanged engagement descriptions, immediate deterministic diagnostics, preview and accessible high-hours confirmation; clear state for confirmed storage, unknown storage, disabled/rejected/unavailable, rate limiting and loading. Never present mock as real. Explicit privacy disclosure before real submission: collection/storage, AI payload and processor, 90d/24h retention, deletion and provider/backup limits, optional text warning, no email required does not imply anonymization; separate consultation consent. Manual optional editable summary derived locally from structured diagnostics only by default (exclude industryOther and free text, and generated prose that could echo sensitive text; user can edit), copy to existing consultation form, no automatic submission or linkage/session handoff/server reference. No model authority over CTA/package descriptions. WCAG 2.2 AA target, not conformance claim: automated and manual keyboard/assistive tech, focus, announcements, error association, reduced motion, contrast, reflow and inert long strings. Preserve two manually authored experience fixtures and race-car backlog fixture separately; never count examples as model execution.

## 8 Independent qualification (REC-03, QUAL-MR01–04)
All 100 original controls, 28 negative subcases, 12 additive C17/B18–22/E15/A25–28/G07 (112 total), seven gates and 13-dimension rubric are binding as reproduced in historical appendices B–D, with final policies in this main text superseding old proposed outcomes. QUAL-INT-F01–10 alias original independent INT-F01–10 (not developer findings). BSG-05 owns separate arithmetic/pressure oracle; no production imports. C14/C15 historical numerical refs: agriculture 2 people,40h,48 weeks,$100000 annual => 3840h, rate 100000/2080, cost 4800000/26, scenario 960h and 1200000/26, scores 83/83/67. Automotive 4 people,80h,48 weeks,$40/h => 15360h,$614400,3840h/$153600, scores 100/100/100; confirm high hours. Historical partial data not full request. Synthetic vectors HIST-AG-SYN-01 3,2,3,2,2,2 and HIST-AUTO-SYN-01 3,3,3,3,3,3 are synthetic completions, label all additional fields invented for test. No intermediate hourly rounding.
Final independent rubric: original 13 weights (Appendix C), 100% structural and hard-failure compliance, overall mean >=85, EACH core scenario mean >=85, individual nonadversarial >=75, applicable critical dimensions >=3/4, all comparison pairs pass, 3 independent generations/core; no penalty for justified restraint. Developer rubric retained separately. Campaign approved scope 60 primary generations: 11 core *3=33 (QF-01–11), 6 same-industry, 6 same-business challenge, 6 barrier, 9 adversarial; dedup only without loss of coverage; primary precedes comparative; separate execution authorization required. Capture actual model ID, prompt/schema/validator identity, latency, usage, refusal/truncation and independent scoring. Seven component-specific gates A security, B functional, C calculation, D intelligence, E experience, F deployment, G privacy; use original exact gate/severity criteria in Appendix C except approved successor thresholds. Stage 0 freeze; 1 isolated deterministic and mock; 2 browser/integration; 3 native managed runtime; 4 separately authorized primary-model campaign; 5 independent component acceptance. No source/mock result establishes native/hosted or semantic qualification.
Release gates RA-01–09: actual Bolt project mzbsvfmzlxouzrwgaleo access (reported, not connected), deployed privileges, runtime request protection, provider compatibility, actual edge/proxy deadlines, retention execution, runnable browser candidate, exact deployment identity, provider and backup retention. Verify no public AI enabled, rollback/disablement, environment associations, credential presence without disclosure, native concurrency/purge/RLS and actual privacy statements. No new infrastructure, migrations, deployment, merges, live model invocation or Bolt work authorized. Management final release authority.

## 9 Traceability and reconciliation
REC-01 resolved at interface level via section 4 registry and pinned intelligence + Appendix A correction; REC-02 via sections 2,3,5–7; REC-03 via section 8 and appendices. REC-04 retention scoped, REC-05 global 120 replay, REC-06 held-open candidate, REC-07 provider/backup gates. BE-MR01=>3–5; 02=>6; 03=>2,6,7; 04=>7; 05=>2,7; 06=>6,7; 07=>5. INT-MR01=>5,6; 02/03=>5; 04=>5,8; 05/06=>5,8. INT-R01–06 each explicitly section 5; mapping A20; D01–13/QUAL-INT-F04; A07/A08/A20/A24; D01–13; campaign; F03/F05/F10 respectively. CON-R01–03=>5; 04=>7; 05=>6; 06=>1. EXP-MR01=>8; 02=>3; 03=>6; 04=>2,7; 05/06=>7; 07=>8. EXP-REC01=>2/C17; 02=>3/C01–16; 03=>6/B20; 04=>7/B21; 05=>7/G01–07. QUAL-MR01–04=>8 and Appendix D. BSG-D01=>2; D02/03=>2,6; D04=>5; D05/06=>6,7; D07/08=>7; D09=>3,6; D10=>7. Namespace aliases EXP-BE-R01–16 and EXP-INT-R01–12 for experience requests; original labels in Appendix B preserved. EXP-T01–60 aliases T01–60. All requirement rows retained; individual crosswalk below maps requirement IDs to sections and qualification controls, with BSG-05 responsible for executable traceability and evidence completeness. No control declared passed. Remaining material incompatibility in historical schema (seven vs ten mechanisms, old version, insufficient validator) resolved normatively by Appendix A and INT-R01–06; no identified unresolved shared-interface conflict. Runtime assumptions remain release gates. This specification is not executable implementation.

### Individual interface crosswalk
ID | Section / independent controls
---|---
BE-INT-01 | 4/A05,A06
BE-INT-02 | 3/C01–16
BE-INT-03 | 4/A17,A26
BE-INT-04 | 4/A20,D01–13
BE-INT-05 | 4/G02,G05
BE-INT-06 | 5/A19
BE-INT-07 | 5/A20
BE-INT-08 | 5/A24,F03
BE-INT-09 | 5/F05,F10
BE-INT-10 | 5/A24,F01
BE-INT-11 | 5/B19
BE-INT-12 | 6/B22,A26
BE-INT-13 | 3,6/E11
BE-INT-14 | 6/B11–14
BE-INT-15 | 2/B08,B09,B18
BE-INT-16 | 2,6/A16–18
BE-INT-17 | 4/G02,G05
BE-INT-18 | 5,7/A01,A19,A22
UX-INT-01 | 3/C01–16
UX-INT-02 | 6/E09
UX-INT-03 | 6/E09,D01–13
UX-INT-04 | 5/D01–13
UX-INT-05 | 5/B19,E09
UX-INT-06 | 6/B19
UX-INT-07 | 6/E09
UX-INT-08 | 6/E09,D07
UX-INT-09 | 6/E11
UX-INT-10 | 6/D07,E09
UX-INT-11 | 3/C05,C06
UX-INT-12 | 6/B06,B22
UX-INT-13 | 7/G01,G03
UX-INT-14 | 7/A21
EXP-BE-R-01 | 6/B10
EXP-BE-R-02 | 2,6/A16–18
EXP-BE-R-03 | 6/B12
EXP-BE-R-04 | 6/B11–14
EXP-BE-R-05 | 6/B16,B22
EXP-BE-R-06 | 6/B06
EXP-BE-R-07 | 6/A14,B20
EXP-BE-R-08 | 6/A09,A23
EXP-BE-R-09 | 7/B11
EXP-BE-R-10 | 6/B16,B20
EXP-BE-R-11 | 2/B08,B09,B18
EXP-BE-R-12 | 7/G01–07
EXP-BE-R-13 | 2/A05–08
EXP-BE-R-14 | 6/F06,F07
EXP-BE-R-15 | 6/B13,B22
EXP-BE-R-16 | 3/C01–16
EXP-INT-R-01 | 5/D01–13
EXP-INT-R-02 | 5/D11
EXP-INT-R-03 | 5,6/E09
EXP-INT-R-04 | 4,5/D07
EXP-INT-R-05 | 3,5/C04,D01–13
EXP-INT-R-06 | 5/A20,A24,E08
EXP-INT-R-07 | 5/B19
EXP-INT-R-08 | 5/A20
EXP-INT-R-09 | 5/F01,F03
EXP-INT-R-10 | 7/A21
EXP-INT-R-11 | 4/D09
EXP-INT-R-12 | 7/B17
EXP-D-01 | 3/C09
EXP-D-02 | 2/C17
EXP-D-03 | 3/C01,C17
EXP-D-04 | 5/D01–13
EXP-D-05 | 6/E09
EXP-D-06 | 7/G01
EXP-D-07 | 7/G03
EXP-D-08 | 6/B10
EXP-D-09 | 6/B06
EXP-D-10 | 2/B07
EXP-D-11 | 7/E05,E06
EXP-D-12 | 7/B11
EXP-I-01 | 6/B06
EXP-I-02 | 3/E11
EXP-I-03 | 6/A18,B15
EXP-I-04 | 2/B15
EXP-I-05 | 6/B06,B22
EXP-I-06 | 6/B12
EXP-I-07 | 5/A20
EXP-I-08 | 2/B18
EXP-I-09 | 3/C01–16
EXP-I-10 | 7/A21
EXP-I-11 | 7/B17,B21
EXP-I-12 | 7/A14
A11Y-01 | 7/E04
A11Y-02 | 7/E04,E06
A11Y-03 | 7/E06
A11Y-04 | 7/E05
A11Y-05 | 7/C17,E05
A11Y-06 | 7/E07,E15
A11Y-07 | 7/E06,E15
A11Y-08 | 7/E07
A11Y-09 | 7/E10,E11
A11Y-10 | 7/E03
A11Y-11 | 7/E02,E03
A11Y-12 | 7/E02,E03
A11Y-13 | 7/E07
A11Y-14 | 7/E08
A11Y-15 | 7/E14
A11Y-16 | 7/A21
EXP-T01 | 2,3,6,7 / B01
EXP-T02 | 2,3,6,7 / B01
EXP-T03 | 2,3,6,7 / A06,B02
EXP-T04 | 2,3,6,7 / B01,G02
EXP-T05 | 2,3,6,7 / B01,G02
EXP-T06 | 2,3,6,7 / A08,E08
EXP-T07 | 2,3,6,7 / C02
EXP-T08 | 2,3,6,7 / C03
EXP-T09 | 2,3,6,7 / C01,C04
EXP-T10 | 2,3,6,7 / C05,C06
EXP-T11 | 2,3,6,7 / C07
EXP-T12 | 2,3,6,7 / C08
EXP-T13 | 2,3,6,7 / C09
EXP-T14 | 2,3,6,7 / C10
EXP-T15 | 2,3,6,7 / B01
EXP-T16 | 2,3,6,7 / C17
EXP-T17 | 2,3,6,7 / C17
EXP-T18 | 2,3,6,7 / C17
EXP-T19 | 2,3,6,7 / C01,C17
EXP-T20 | 2,3,6,7 / C12
EXP-T21 | 2,3,6,7 / E11
EXP-T22 | 2,3,6,7 / B15
EXP-T23 | 2,3,6,7 / B15
EXP-T24 | 2,3,6,7 / B15
EXP-T25 | 2,3,6,7 / B15
EXP-T26 | 2,3,6,7 / E10
EXP-T27 | 2,3,6,7 / B10,E10
EXP-T28 | 2,3,6,7 / B11,E09
EXP-T29 | 2,3,6,7 / A23,E11
EXP-T30 | 2,3,6,7 / B13,B20
EXP-T31 | 2,3,6,7 / B14,E10
EXP-T32 | 2,3,6,7 / A20
EXP-T33 | 2,3,6,7 / B11
EXP-T34 | 2,3,6,7 / B12,E11
EXP-T35 | 2,3,6,7 / B12,B16
EXP-T36 | 2,3,6,7 / A09
EXP-T37 | 2,3,6,7 / B06,B22
EXP-T38 | 2,3,6,7 / B07
EXP-T39 | 2,3,6,7 / B07
EXP-T40 | 2,3,6,7 / B08,B09,B18
EXP-T41 | 2,3,6,7 / E11
EXP-T42 | 2,3,6,7 / E11,D09
EXP-T43 | 2,3,6,7 / C01–16
EXP-T44 | 2,3,6,7 / D06,B19
EXP-T45 | 2,3,6,7 / B19,E09
EXP-T46 | 2,3,6,7 / A21
EXP-T47 | 2,3,6,7 / A21
EXP-T48 | 2,3,6,7 / E12,G01
EXP-T49 | 2,3,6,7 / B17
EXP-T50 | 2,3,6,7 / B17,E13
EXP-T51 | 2,3,6,7 / E04
EXP-T52 | 2,3,6,7 / E06
EXP-T53 | 2,3,6,7 / E05,C17
EXP-T54 | 2,3,6,7 / E07,E15
EXP-T55 | 2,3,6,7 / E07
EXP-T56 | 2,3,6,7 / E08
EXP-T57 | 2,3,6,7 / E08,E03
EXP-T58 | 2,3,6,7 / E01–03
EXP-T59 | 2,3,6,7 / E02–08
EXP-T60 | 2,3,6,7 / E14

## Appendix A — normative output JSON Schema
```json
{
  "type": "object",
  "properties": {
    "contractVersion": {
      "type": "string",
      "enum": [
        "0.1.2"
      ]
    },
    "diagnosis": {
      "type": "object",
      "properties": {
        "summary": {
          "type": "string"
        },
        "primaryConstraint": {
          "type": "string",
          "enum": [
            "demand",
            "fulfillment",
            "decision",
            "systems",
            "commercial_capability",
            "mixed",
            "none_identified",
            "unclear"
          ]
        },
        "constraintEvidenceRefs": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "findings": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "dimension": {
                "type": "string",
                "enum": [
                  "business_model",
                  "customer_segments",
                  "demand",
                  "fulfillment",
                  "operational_complexity",
                  "decision_bottlenecks",
                  "systems_fragmentation",
                  "commercial_opportunity",
                  "implementation_constraint"
                ]
              },
              "status": {
                "type": "string",
                "enum": [
                  "reported",
                  "deterministic",
                  "hypothesis",
                  "unknown",
                  "conflicting"
                ]
              },
              "statement": {
                "type": "string"
              },
              "evidenceRefs": {
                "type": "array",
                "items": {
                  "type": "string"
                }
              }
            },
            "required": [
              "id",
              "dimension",
              "status",
              "statement",
              "evidenceRefs"
            ],
            "additionalProperties": false
          }
        },
        "unknowns": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "question": {
                "type": "string"
              },
              "whyItMatters": {
                "type": "string"
              }
            },
            "required": [
              "id",
              "question",
              "whyItMatters"
            ],
            "additionalProperties": false
          }
        },
        "conflicts": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "description": {
                "type": "string"
              },
              "evidenceRefs": {
                "type": "array",
                "items": {
                  "type": "string"
                }
              },
              "implication": {
                "type": "string"
              }
            },
            "required": [
              "id",
              "description",
              "evidenceRefs",
              "implication"
            ],
            "additionalProperties": false
          }
        }
      },
      "required": [
        "summary",
        "primaryConstraint",
        "constraintEvidenceRefs",
        "findings",
        "unknowns",
        "conflicts"
      ],
      "additionalProperties": false
    },
    "disposition": {
      "type": "string",
      "enum": [
        "recommendations_identified",
        "conditional_opportunities",
        "no_immediate_investment"
      ]
    },
    "solutions": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string"
          },
          "title": {
            "type": "string"
          },
          "primaryFamily": {
            "type": "string",
            "enum": [
              "connected_operations",
              "intelligent_workflow",
              "decision_intelligence",
              "recommendation_intelligence",
              "business_intelligence",
              "customer_experience",
              "digital_product"
            ]
          },
          "supportingFamilies": {
            "type": "array",
            "items": {
              "type": "string",
              "enum": [
                "connected_operations",
                "intelligent_workflow",
                "decision_intelligence",
                "recommendation_intelligence",
                "business_intelligence",
                "customer_experience",
                "digital_product"
              ]
            }
          },
          "findingIds": {
            "type": "array",
            "items": {
              "type": "string"
            }
          },
          "problem": {
            "type": "string"
          },
          "capabilities": {
            "type": "array",
            "items": {
              "type": "string"
            }
          },
          "workflow": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "actor": {
                  "type": "string"
                },
                "action": {
                  "type": "string"
                },
                "outcome": {
                  "type": "string"
                }
              },
              "required": [
                "actor",
                "action",
                "outcome"
              ],
              "additionalProperties": false
            }
          },
          "value": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "mechanism": {
                  "type": "string",
                  "enum": [
                    "capacity_recovery",
                    "project_customer_mix",
                    "commercial_yield",
                    "retention",
                    "fulfillment_reliability",
                    "recurring_revenue",
                    "new_products_services",
                    "customer_acquisition_conversion",
                    "cost_avoidance",
                    "decision_quality_risk_reduction"
                  ]
                },
                "explanation": {
                  "type": "string"
                }
              },
              "required": [
                "mechanism",
                "explanation"
              ],
              "additionalProperties": false
            }
          },
          "implementation": {
            "type": "string",
            "enum": [
              "configure_existing",
              "integrate_existing",
              "targeted_extension",
              "new_product",
              "evaluate_first"
            ]
          },
          "existingTechnologyConsideration": {
            "type": "string"
          },
          "readiness": {
            "type": "string",
            "enum": [
              "explore",
              "conditional",
              "defer"
            ]
          },
          "priorityRationale": {
            "type": "string"
          },
          "prerequisites": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "id": {
                  "type": "string"
                },
                "description": {
                  "type": "string"
                }
              },
              "required": [
                "id",
                "description"
              ],
              "additionalProperties": false
            }
          },
          "dependsOn": {
            "type": "array",
            "items": {
              "type": "string"
            }
          },
          "assumptions": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "statement": {
                  "type": "string"
                },
                "consequenceIfFalse": {
                  "type": "string"
                }
              },
              "required": [
                "statement",
                "consequenceIfFalse"
              ],
              "additionalProperties": false
            }
          },
          "unlocks": {
            "type": "array",
            "items": {
              "type": "string"
            }
          }
        },
        "required": [
          "id",
          "title",
          "primaryFamily",
          "supportingFamilies",
          "findingIds",
          "problem",
          "capabilities",
          "workflow",
          "value",
          "implementation",
          "existingTechnologyConsideration",
          "readiness",
          "priorityRationale",
          "prerequisites",
          "dependsOn",
          "assumptions",
          "unlocks"
        ],
        "additionalProperties": false
      }
    },
    "sequence": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "orderedSolutionIds": {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "initialFocus": {
              "type": "string"
            },
            "growthBarrierResponse": {
              "type": "string"
            },
            "expansionConditions": {
              "type": "array",
              "items": {
                "type": "string"
              }
            }
          },
          "required": [
            "orderedSolutionIds",
            "initialFocus",
            "growthBarrierResponse",
            "expansionConditions"
          ],
          "additionalProperties": false
        },
        {
          "type": "null"
        }
      ]
    },
    "restraintRationale": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "required": [
    "contractVersion",
    "diagnosis",
    "disposition",
    "solutions",
    "sequence",
    "restraintRationale"
  ],
  "additionalProperties": false
}
```

## Appendix B — historical BSG-EXP-v0.1.0 retrieved textual copy
Historical only; operative amendments above supersede proposals. Preserve source identities, all controls, illustrative fixtures.

BSG-04 — Experience Architecture Proposal
Baseline inspected
Architecture candidate · Management review required
Control	Value
Artifact	BSG-EXP-v0.1.0
Work package	BSG-04
Date	December 15, 2026
Repository	jkkals-oss/buildsetgrow
Baseline	c8abc97b93233f8b39460d1fbc2a02f7b18ae478
Requirements	EXP-01 through EXP-07
Authority	Experience architecture and interface requirements
Implementation	Not activated
Executive conclusion
The existing assessment provides a substantially stronger foundation than a questionnaire that needs to be rebuilt. Source inspection confirms that the six-step experience, 25 industry selections, deterministic financial calculations, operational scoring, commercial opportunity identification and industry-specific recommendation engine already exist.

The proposed architecture is an additive evolution of the existing assessment, not a redesign.

The most important architectural change is to separate the assessment into two independently useful layers:
- Business diagnostics: Immediate, deterministic, based exclusively on the visitor's answers and the existing calculation methodology.
- Business intelligence: Asynchronous interpretation of the visitor's particular business, including potential solutions and implementation sequencing.
This separation preserves the assessment's utility when AI is unavailable, prevents generated content from compromising the integrity of financial findings, and establishes a stronger commercial proposition for BuildSetGrow.

The assessment should demonstrate how BuildSetGrow understands a business before explaining how BuildSetGrow could help it.
1. Baseline source inspection
The pinned repository tree was successfully retrieved. The assessment implementation and its principal supporting frontend files were read at the authorized baseline rather than against the moving default branch.

Authoritative GitHub baseline
1.1 Inspected source identities
The primary frontend source directory is:

src/68tJ3eibMp2PzUkKstSa7g.frame/
Source path	Exact Git blob
components/AssessmentPage.tsx	450840288305a7c031a3872dd4d3fbb6e046dec9
components/assessment.css	b80a73e9d97553d3e946cd22dbee0643deb59b42
index.tsx	e3bf8fedabcc659b86e3f3f469862e525787bad5
components/PrivacyPage.tsx	2b2d95ad2ba00fbc4b2ced2e2644d0b89a6aec80
components/Contact.tsx	da2eed68d8031280d5a9a835c8e2a50927a10e1d
components/submitContact.ts	409c10e03fb12d471ca7fc428790904b800efc63
components/Header.tsx	4137d69408c1c6925e12b41d1d2a0f3bbabf01e3
components/Hero.tsx	09b1da8b7733c411bf53db0d8e29c14328b6371e
The assessment source, styles, homepage and contact submission adapter were inspected directly. Targeted portions of the privacy, contact and navigation components were also inspected.
1.2 Existing capabilities confirmed
Capability	Source finding
Six-step questionnaire	Present
Industry selections	All 25 present
Custom industry	Present; 120-character limit
Business description	Optional; 500-character limit
Business challenge	Optional; 500-character limit
Annual salary	Present; converted using 2,080 paid hours
Hourly compensation	Present
Working weeks	Configurable, 1–52
Business priorities	Four selections
Growth barriers	Six selections
Fictional sample	Construction contractor fixture
Operational scoring	Three domains, scaled to 100
Commercial opportunity identification	Four opportunity categories
Industry recommendation library	25 profiles, including Other
Engagement models	Build, Set and Grow
Consultation CTA	Links to /#contact
Mandatory assessment email	None
Assessment state	React component memory
1.3 Existing visual identity
The source establishes the following assessment design system, which should remain unchanged.
Ink
#101820 · Background
Panel
#19232B · Surfaces
Terracotta
#DA8050 · Accents
Ivory
#F4F0E9 · Primary text
Stone
#B7B1A9 · Secondary text
Border
#37434B · Dividers
Typography: Newsreader display and Inter body fallbacks. Existing rounded panels, restrained borders, terracotta emphasis and pill-shaped buttons are retained.
The existing responsive CSS already supports single-column layouts below 800px, single-column input fields below 480px and stacked engagement cards below 1050px.

These are source-level findings, not completed browser qualification.
1.4 Additional integration evidence
Source	Exact Git blob
Prototype application entry and navigation	6355c8db2b249b93063d79317d48e5ecd2cbceba
public/_redirects	7e13f38701fde9023eeb340a5f32ff9ad2a5b63c
netlify.toml	0cab1ffeb751363d319defabdad10c0be18cfbe5
package.json	f166bd271d7210bc03f71fe6271c3a010f2875fc
Assessment edge function index.ts	41502c18a3b082c8ad4b97862f8d4d138ab84180
Assessment infrastructure migration	ba741858ba32945f376982aa3f89915dc1b95d36
Three material integration findings emerged from this inspection:

The current edge function is a connectivity test, not an intelligence service. It explicitly returns mode: mock, fixed recommendations and configuration information. It does not generate recommendations using OpenAI or persist submitted assessments.

The consultation form operates independently. submitContact.ts sends inquiries to Formspree. The existing assessment CTA navigates to the homepage contact section; it does not transfer assessment context.

Assessment entry and exit deliberately use document navigation. The prototype entry source exempts assessment routes from its normal client-side navigation interception. This affects state preservation, browser Back behavior and the proposed consultation handoff.

The migration contains assessment storage, generation status, an idempotency key and AI configuration tables. However, the existence of those database fields does not establish an accepted request lifecycle or verify deployed behavior.
2. Existing experience and identified defects
2.1 Defect and remediation register
ID	Finding	Proposed remediation
EXP-D01	Tied pressure scores use highest.join(' and '). Three-way ties produce awkward descriptions.	Grammatically format one, two and three highest-scoring domains. Preserve score calculation and ordering.
EXP-D02	Repetitive hours accept values up to 168 without confirmation above 40.	Require explicit confirmation when reported hours exceed 40 per person per week.
EXP-D03	The existing hours label specifies per-person hours, but its helper text does not reinforce the distinction from total team hours.	Add contextual clarification and a calculated weekly team-hours preview.
EXP-D04	Optional business descriptions and challenges are displayed but do not inform the existing recommendation engine.	Introduce separately labeled business-specific AI interpretation.
EXP-D05	Commercial opportunities, operational priorities and solution cards repeat related recommendations.	Consolidate the results hierarchy and give each section a distinct purpose.
EXP-D06	Assessment copy explicitly says nothing is submitted or saved.	Replace this statement when persistence is activated.
EXP-D07	The privacy policy principally addresses contact inquiries, not assessment storage and AI processing.	Expand the policy before activating integrated submission.
EXP-D08	The current assessment submission handler advances a local step counter only.	Introduce an explicit submission coordinator after contract acceptance.
EXP-D09	Editing answers does not create an immutable submission revision.	Bind asynchronous results to an exact submitted answer snapshot.
EXP-D10	Assessment results are lost on document reload.	Establish explicit reload behavior without automatic inference or unauthorized storage.
EXP-D11	Validation feedback is not consistently associated with every invalid field.	Add field-level associations and first-invalid-field focus behavior.
EXP-D12	Current backend responses contain fixed mock recommendations.	Explicitly prohibit presentation of mock responses as personalized intelligence.
2.2 Preserve the six-step input experience
01
Your business
Industry, team size, business context and priority
02
Operational efficiency
People, hours, compensation and working weeks
03
Business independence
Owner involvement and routine decisions
04
Systems and intelligence
Data reconciliation and operational visibility
05
Scalability
Growth capacity and repeatable processes
06
Revenue and growth
Commercial opportunities and growth barriers
No additional mandatory questionnaire fields or questionnaire steps are proposed. The privacy notice belongs within the existing submission step.
2.3 Revised operational-hours interaction
The following is an interactive design illustration, not an implemented frontend change.
STEP 2 OF 6 · OPERATIONAL EFFICIENCYWhere is your team spending its time?
Number of people performing repetitive tasksRepetitive operational hours per person per weekEnter the average hours for one person, not the combined hours for your entire team.Estimated combined team hours per week40 hours
8 people × 5 hours each
Operational-hours confirmation requirement satisfied.
Proposed confirmation behavior:
- Exactly 40 hours does not require confirmation.
- More than 40 hours requires confirmation.
- Changing either people or hours invalidates the previous confirmation.
- The existing maximum of 168 hours remains unchanged.
- Confirmation does not imply that the estimate is independently verified.
- The weekly team-hours preview is explanatory arithmetic, not a new financial methodology.
2.4 Pressure-score grammar
Condition	Proposed display
One highest domain	System friction is your highest-scoring pressure area.
Two tied domains	Owner dependency and system friction are tied for your highest pressure score.
Three tied domains	Owner dependency, system friction, and growth readiness are tied for your highest pressure score.
All scores zero	Your answers indicate low reported pressure across all three operational areas.
The existing score calculation, rounding and deterministic tie ordering remain authoritative.
3. Proposed results information architecture
The redesigned hierarchy should answer seven distinct questions without presenting the same recommendations repeatedly.
LAYER 1 · IMMEDIATE BUSINESS DIAGNOSTICSYour business assessment
01 — Financial findings
How much operational capacity is currently consumed by repetitive work?Annual repetitive hours1,920 hrs
Labor-cost equivalent$67,200
Illustrative baseline sample figures.
02 — Operational pressure
Where is the business experiencing the most friction?Owner dependency

83/100
System friction

83/100
Growth readiness

83/100
03 — Reported commercial opportunities
What growth opportunities and constraints did the visitor identify?New products or services, customer intelligence and potential customer experience improvements.
LAYER 2 · BUSINESS-SPECIFIC INTELLIGENCEWhat this means for your business
04 — Business interpretation
Connect the reported facts to the business's particular operating model.
05 — Proposed solution concepts
Describe distinct capabilities that could address the identified opportunities.
06 — Recommended implementation sequence
Explain what should come first, what depends on it and why.
LAYER 3 · OPTIONAL COMMERCIAL ENGAGEMENT07 — How BuildSetGrow can help
Build
Design and hand over
Set
Launch and embed
Grow
Continuously evolve
Explore your opportunities with BuildSetGrow
No commitment. Start with a conversation.
3.1 Content authority boundaries
Section	Authoritative source	AI editing permitted?
Financial findings	Existing deterministic calculation	No
Pressure scores	Existing deterministic scoring	No
Commercial signals	Structured assessment answers	No
Business interpretation	Accepted BSG-03 output	Within accepted boundaries
Solution concepts	Accepted BSG-03 output or industry fallback	Yes, within contract
Implementation sequence	Accepted BSG-03 output or existing barrier-based approach	Yes, within contract
Engagement descriptions	BuildSetGrow service definitions	No
A generated response must never be able to replace an assessment score, change the hypothetical 25% assumption, alter the visitor's reported priority or turn a potential commercial opportunity into a revenue forecast.
3.2 Preserve financial methodology
The inspected baseline uses:
\[
H=P\times h\times w
\]
\[
r=
\begin{cases}
S/2080 & \text{annual salary}\\
R & \text{hourly compensation}
\end{cases}
\]
\[
C=H\times r
\]
Where \(P\) is people, \(h\) is weekly repetitive hours per person, \(w\) is working weeks, \(S\) is annual salary and \(R\) is hourly labor cost.

The existing illustrative scenario remains:
- Potentially released hours: \(0.25H\)
- Labor-cost equivalent: \(0.25C\)
The cost equivalent is not necessarily recoverable cash. The scenario is not a predicted productivity improvement.

The UI should make the distinction prominent without adding repetitive disclaimers throughout the results.
3.3 Eliminate repeated recommendations
The existing industry engine combines operational pressures and commercial answers into up to three solution concepts. That capability should remain available, but its output should not be duplicated alongside every existing generic operational recommendation.

Proposed treatment:
Existing content	Revised placement
Financial metric cards	Retain in financial findings
Pressure score bars	Retain in operational pressure
Generic operational recommendations	Consolidate into fallback guidance
Commercial recommendation statements	Present as reported opportunity signals
Industry solution cards	Use as fallback solution concepts
Business context summary	Condense into relevant reported context
Growth-barrier implementation approach	Retain as fallback sequencing
Build, Set and Grow cards	Retain after recommendations
This changes presentation, not the underlying scoring or recommendation methodology.
4. Screen and component architecture
The baseline concentrates questionnaire state, validation, deterministic calculations, recommendation logic and results rendering inside AssessmentPage.tsx.

Adding asynchronous persistence and generation directly to that component would create unnecessary coupling between navigation, data mutation and inference execution.

I propose separating responsibilities without replacing the existing application framework or introducing a new design system.
Conceptual responsibility boundaries. Component names and physical file placement are proposed, not frozen implementation decisions.
4.1 Logical responsibilities
Component	Responsibility
AssessmentPage	Existing page shell, branding and navigation
AssessmentQuestionnaire	Six-step input, validation and sample experience
DeterministicAssessment	Existing calculations and scoring, exposed as pure functions
IndustryRecommendations	Existing 25-profile recommendation library and fallback selection
AssessmentSubmissionController	Immutable snapshot, duplicate prevention, request correlation and lifecycle coordination
AssessmentBackendAdapter	Transport mapping against accepted BSG-02 contract
AssessmentResults	Composition and revision-bound results rendering
FinancialFindings	Authoritative financial metrics and assumptions
OperationalPressure	Authoritative pressure scores and tie descriptions
CommercialSignals	Reported opportunity signals and growth barrier
PersonalizedRecommendations	Loading, interpretation, solution concepts and sequencing
IndustryFallback	Clearly labeled existing industry recommendations
AssessmentPrivacyNotice	Submission disclosure appropriate to actual runtime capability
EngagementOptions	Static Build, Set and Grow descriptions and consultation CTA
Physical extraction of existing functions is permitted only after implementation activation, with equivalence tests demonstrating that their outputs remain unchanged.
4.2 Architectural invariants
The frontend must maintain these invariants regardless of the eventual backend transport.
ID	Invariant
EXP-I01	Every displayed result corresponds to one exact submitted answer revision.
EXP-I02	Deterministic findings remain available independently of persistence and inference.
EXP-I03	One explicit submission action cannot create multiple generation requests.
EXP-I04	Rerendering and mounting cannot initiate inference.
EXP-I05	Delayed responses cannot overwrite a newer assessment revision.
EXP-I06	Unknown persistence outcomes cannot be presented as successful storage.
EXP-I07	Mock, failed or invalid intelligence cannot be presented as personalized analysis.
EXP-I08	Fictional sample mode cannot silently become a real business submission.
EXP-I09	Generated content cannot modify deterministic calculations or commercial signal facts.
EXP-I10	AI content is rendered as text, never HTML or model-controlled navigation.
EXP-I11	Commercial engagement is optional and independent of assessment completion.
EXP-I12	Frontend state cannot establish authorization to access stored assessment records.
5. Submission and generation state machine
5.1 State separation
Persistence and personalization must not be represented by a single loading or success flag.

For example, an assessment can be successfully stored while intelligence generation fails. It can also have fully valid local results while the persistence outcome remains unknown.

The proposed frontend state has three conceptual dimensions:
Dimension	Purpose
Experience	Questionnaire, submitted results, editing, reset
Persistence	Not attempted, pending, confirmed, failed, unknown
Personalization	Not requested, awaiting acceptance, pending, available, unavailable, invalid
These are experience-level projections, not proposed database enum values or wire-protocol fields. BSG-02 and BSG-03 retain authority over their actual contracts.
5.2 Submission flow
The deterministic result is rendered before any network completion is required. The personalization section then reflects the accepted backend request lifecycle.

The diagram does not prescribe whether BSG-02 uses one combined endpoint or separate persistence and generation operations.
5.3 Complete lifecycle behavior
Event or condition	Frontend behavior
Initial submission	Validate all answers and required hours confirmation. Capture an immutable snapshot. Render deterministic results immediately.
Persistence pending	Show a small saving status. Keep diagnostics usable.
AI awaiting acceptance	Show bounded personalization preparation status. Do not imply that inference has started.
AI generation pending	Show loading only inside the personalization section.
Successful personalization	Validate the accepted output and render it for the matching answer revision.
AI disabled	Show industry-based guidance and explain that personalization is unavailable.
AI timeout	End indefinite loading. Preserve local findings and show industry guidance. Distinguish client timeout from confirmed backend termination.
AI failure	Render industry fallback. Preserve independently confirmed persistence status.
Invalid AI output	Reject the invalid intelligence payload and use fallback guidance.
Backend connectivity failure	Preserve local results; distinguish known non-persistence from unknown delivery outcome.
Rate limiting	Display industry guidance and appropriate availability messaging. Do not schedule another inference automatically.
Edited assessment answers	Invalidate active presentation of recommendations from the prior revision. Create a new revision only through explicit submission.
Start over	Clear current local draft and results; detach prior in-flight responses. Do not imply deletion of already stored records.
Browser reload	Do not automatically generate or resubmit. Default to the existing fresh questionnaire unless an approved recovery mechanism exists.
Fictional sample	Show persistent sample labeling, local diagnostics and industry-based guidance. Proposed default: no network submission or inference.
Repeated clicks	Ignore duplicate activation for the same submission intent.
Component rerender	No new persistence or inference operation.
Navigation away	Detach active UI listeners. Do not assume that server execution was cancelled.
Late response	Accept only a response correlated to the active submitted revision and lifecycle. Otherwise discard it from the current UI.
5.4 Duplicate prevention and stale-response protection
Frontend protection must be layered with backend enforcement. Disabling a button alone is insufficient.

The proposed frontend coordinator should synchronously latch an accepted submission action before beginning asynchronous work. It should create or obtain the request identity required by BSG-02, bind that identity to the immutable answer snapshot and retain it throughout the request lifecycle.

React effects may observe accepted request status or perform approved status reads. They must not create an inference request merely because a results component appears.

Particular care is required for React development remounting, browser history restoration, delayed responses and network timeouts.

The baseline migration already defines a unique idempotency_key. That is useful infrastructure, but its presence alone does not demonstrate exactly-once generation, safe replay or unknown-outcome recovery.
5.5 Editing and resubmission
I recommend distinguishing a genuinely changed assessment from navigating back to review identical answers.
Visitor action	Recommended outcome
Review answers without changes	Reuse the existing active result and request identity where supported.
Change a material answer	Create a new draft revision.
Submit the changed assessment	Generate a new request under the accepted backend lifecycle.
Change an answer and restore it	Reuse the matching active revision when safe and supported.
Start over and complete a new assessment	Treat as a new intentional assessment.
BSG-02 must determine the accepted identity and equality semantics. The frontend should not establish its own independent request schema or canonical fingerprinting algorithm.
6. Loading, failure and fallback experience
6.1 Progressive rendering
The assessment should never display a full-page AI loading screen.

The visitor has already completed six steps and supplied the necessary information for a valid diagnostic. Delaying those results for inference would unnecessarily reduce perceived performance and create a dependency on backend availability.

Instead, the user can read their financial findings and operational pressures while personalization is being prepared.

The following interactive state preview illustrates the intended distinction.
Preview an experience stateAI generation pendingYOUR BUSINESS ASSESSMENTWhere to focus first.
Annual repetitive work1,920 hrs
Labor-cost equivalent$67,200
Assessment saved
YOUR BUSINESS OPPORTUNITIESPreparing your personalized recommendations
We are connecting your business context with the opportunities identified in your assessment.
Design simulation using the existing fictional construction assessment figures. No backend calls or live model inference are performed.
6.2 Failure messaging principles
The status language must communicate what actually happened.
- “Assessment saved” requires confirmed persistence.
- “Personalized recommendations” requires valid, non-mock intelligence output.
- A client timeout does not establish that server processing stopped.
- A network error does not establish that the server failed to store the assessment.
- A rate-limit response does not inherently establish whether persistence succeeded.
- Raw provider errors, stack traces, configuration values and secrets must not be shown.
The state preview above illustrates possible combinations. Actual persistence messages must be driven independently by BSG-02.
6.3 Loading duration
I propose a 30-second frontend personalization display window as an initial candidate for Management review.

This is a user-experience limit, not an inference timeout or backend cancellation instruction. If personalization has not completed within that window, the visitor receives industry guidance rather than an indefinite skeleton.

A later valid result may become available through an approved status-reconciliation mechanism. The frontend must not initiate another inference simply because the display window expired.

The definitive duration, status-read cadence and handling of late completion require contract reconciliation.
6.4 Fallback selection
The existing recommendSolutions function remains the fallback authority.

Source inspection confirms that it:
- Uses the selected industry profile.
- Incorporates existing operational scores.
- Uses reported commercial opportunities.
- Orders concepts according to the stated business priority.
- Attempts to represent both operational and commercial opportunities when supported.
- Suppresses near-duplicate digital product concepts.
- Returns up to three distinct concepts.
For custom industries, the fallback must disclose that guidance comes from the general Other profile. It must not claim that the custom industry description informed the recommendations when it did not.

The existing barrier-based implementation approach should also remain available.
7. Privacy and transparency requirements
7.1 Existing disclosure conflict
The inspected assessment currently states:
Responses remain in this page's memory and are cleared on reload. Nothing is submitted or saved.

That statement accurately describes the baseline questionnaire's local behavior. It would become inaccurate when assessment persistence is activated.

The privacy page also primarily describes inquiries and correspondence. Its existing retention language cannot automatically be applied to the new assessment database or AI processing lifecycle.

Privacy copy and backend activation must be coordinated as one release requirement.
7.2 Proposed pre-submission disclosure
The following is candidate copy for an environment where assessment persistence and optional AI processing have been approved and activated.
STEP 6 OF 6 · REVENUE AND GROWTHBefore you view your results
Your assessment answers and calculated results are submitted to BuildSetGrow and stored to provide your assessment. When AI personalization is available, relevant assessment information is processed by an AI service to generate business-specific recommendations.

No email address or account is required.

Please do not include confidential business information, customer names, employee details or other identifying information.

Financial estimates and recommendations are indicative and do not guarantee business outcomes.
Assessment information is handled according to our Privacy Policy.See my results
This wording is deliberately conditional on actual implementation. It is not approved production copy.

I recommend retaining a concise inline disclosure rather than adding another questionnaire step or mandatory account-based consent flow. Any additional consent requirements arising from the approved data-processing policy must be resolved before release.
7.3 Disclosure placement
Location	Required information
Step 1	Avoid confidential or identifying information in custom industry and free-text fields.
Step 6	Submission, storage, AI processing, no mandatory account and indicative outcomes.
Results	Independently accurate persistence and personalization status.
Privacy policy	Assessment collection, purposes, processors, retention, deletion and technical information.
Consultation	Separate voluntary disclosure of contact details and any assessment context.
Sample experience	Fictional data and actual sample processing behavior.
7.4 Privacy decisions that remain unresolved
BSG-04 cannot finalize privacy copy until Management and BSG-02 establish:
Topic	Required resolution
Assessment retention	How long raw answers, calculated results and generated output remain stored
Model processing	Which submitted fields are sent to the model provider
Technical metadata	Whether IP addresses, rate-limit identifiers and other request metadata are retained
Deletion	How assessment deletion can be requested without a user account
Request recovery	Whether browser-local recovery identifiers are retained and for how long
Sample processing	Whether samples are stored, excluded or processed entirely locally
Consultation handoff	Whether assessment context may be copied into separately submitted inquiries
The frontend must not describe assessments as anonymous merely because email is not required. Free-text responses and technical metadata could still contain identifying information.
8. Commercial conversion architecture
8.1 Conversion positioning
The conversion opportunity is not primarily an additional call-to-action button.

The personalized assessment itself is evidence of BuildSetGrow's ability to understand how a particular business operates and translate operational constraints into technology opportunities.

The intended progression is:
Understand the business
Quantify current friction and reported opportunities.
Identify a credible solution
Show a capability shaped around the business's operating model.
Establish a practical starting point
Explain what should be built first and why.
Invite a conversation
Explore the proposed opportunity without an obligation.
The solution concept should be selected before any engagement model. Otherwise, the diagnostic risks becoming a mechanism for recommending the consulting package rather than a technology solution.
8.2 Preserve engagement descriptions
Retain the existing assessment language:
Build
Design and build the solution your business needs, then hand it over to your team.
Set
Build, launch and embed the solution into your everyday operations.
Grow
Continuously evolve your technology and products as your business grows.
AI should not independently invent engagement terms, pricing, implementation timelines or service commitments.
8.3 Optional assessment-to-consultation context transfer
Proposal EXP-P01 — not authorized for implementation.

The source confirms that the consultation form already has a business-needs field and sends its payload to Formspree. The simplest optional handoff therefore does not require a new database relationship, a public assessment identifier or automatic background transmission.
Approach	Advantages	Constraints
Visitor copies an editable assessment summary	Minimal technical and privacy complexity	Requires manual paste
Temporary same-origin session handoff	Can prefill the existing inquiry form after opt-in	Requires approved temporary storage and cleanup
Server-side assessment reference	Supports durable correlation between assessment and consultation	Requires authorization, consent, retention and backend integration
For the first release, I recommend the editable summary approach if Management decides this capability is worthwhile. It is sufficient to establish the usefulness of contextual handoff without coupling the assessment and consultation systems.

An enhanced session handoff could follow later.
8.4 Illustrative consent experience
Explore your opportunities with BuildSetGrow
We can discuss the opportunities identified in your assessment and determine what a focused first solution could look like.
[ ] Include a summary of my assessment in my consultation inquiry.

Open consultation formThe assessment remains available without requesting a consultation.
Requirements for any future integrated handoff:
- Off by default.
- Visitor can preview, edit or remove the selected context.
- No raw assessment payload or access credential in a URL.
- No automatic contact-form submission.
- No inclusion of free-text responses unless the visitor selects them.
- No persistent link between assessment and inquiry without approval.
- Clear disclosure that the selected information will become part of a consultation inquiry when submitted.
9. Accessibility requirements
The existing assessment already includes native fieldsets, radio controls, a progress indicator, visible focus styling, error alerts and heading focus after step changes.

These should be preserved and extended.

I propose WCAG 2.2 AA as the qualification target, subject to Management acceptance. This is a target, not a claim that the current website conforms.
ID	Requirement	Acceptance criterion
A11Y-01	Keyboard navigation	Complete questionnaire, results, fallback and consultation without a mouse.
A11Y-02	Logical focus order	Tab order follows reading and interaction order.
A11Y-03	Step focus	Heading or first invalid control receives appropriate focus after navigation.
A11Y-04	Validation association	Invalid fields expose programmatically associated error messages.
A11Y-05	Accessible warnings	Hours confirmation is announced and keyboard-operable.
A11Y-06	Status announcements	Persistence and generation changes use appropriate accessible status regions.
A11Y-07	Stable focus	AI completion does not unexpectedly move keyboard or screen-reader focus.
A11Y-08	Loading state	Skeletons are decorative; meaningful status is available as text.
A11Y-09	Error recovery	A recoverable error does not erase valid answers or block deterministic findings.
A11Y-10	Color independence	Status and score meanings do not depend solely on color.
A11Y-11	Contrast	Text, controls, focus indicators and relevant graphics meet applicable contrast requirements.
A11Y-12	Reflow	Content remains usable at 320 CSS pixels and increased zoom.
A11Y-13	Motion	Loading and transition behavior respect reduced-motion preferences.
A11Y-14	Dynamic content	Long generated strings wrap without obscuring text or controls.
A11Y-15	Navigation	Assessment, privacy, homepage and consultation links work predictably.
A11Y-16	Safe text rendering	Generated content cannot create executable HTML, scripts or interactive links.
Accessibility qualification must include both automated inspection and manual keyboard and assistive-technology testing. It cannot be established solely by inspecting JSX or running an automated scanner.
10. Cross-thread interface requirements
These are proposed requirements for Management-mediated reconciliation. They do not independently establish backend or intelligence schemas.
10.1 BSG-02 — Backend integration requests
ID	Required capability	Frontend rationale
BE-R01	Defined submission acceptance boundary	Distinguish an attempted request from an accepted request.
BE-R02	Request identity and idempotency semantics	Prevent duplicate storage and inference across repeated user actions.
BE-R03	Independently observable persistence outcome	Avoid misrepresenting storage success when generation fails.
BE-R04	Independently observable generation lifecycle	Support progressive results and accurate personalization status.
BE-R05	Safe unknown-outcome reconciliation	Resolve connection loss without starting another inference.
BE-R06	Version and response correlation	Prevent outdated results from being applied to changed answers.
BE-R07	Authorized status retrieval	Support any approved status observation without exposing other assessments.
BE-R08	Explicit disabled and rate-limited behavior	Select correct fallback messaging.
BE-R09	Mock-versus-production distinction	Prevent fixed connectivity fixtures from appearing as real intelligence.
BE-R10	Accepted retry authority	Define when a deliberate new request is permitted.
BE-R11	Sample request policy	Establish whether fictional samples can persist or generate.
BE-R12	Retention and privacy policy	Ensure disclosure accuracy.
BE-R13	Payload bounds and validation errors	Align client-side constraints with server expectations.
BE-R14	Runtime capability availability	Ensure the UI reflects actual persistence and generation configuration.
BE-R15	Cancellation and abandonment semantics	Avoid interpreting browser navigation as server cancellation.
BE-R16	Deterministic result integrity	Establish how stored calculations are verified without changing methodology.
10.2 BSG-03 — Intelligence interface requests
ID	Required capability	Frontend rationale
INT-R01	Distinct business interpretation	Render contextual analysis independently of solution cards.
INT-R02	Distinct solution concepts	Present nonredundant, business-specific technology opportunities.
INT-R03	Explicit implementation ordering	Show a meaningful first release and subsequent dependencies.
INT-R04	Grounding in reported context	Distinguish reported facts from inferred implications and hypotheses.
INT-R05	Evidence-compatible financial assertions	Prevent generated content from inventing financial benefits.
INT-R06	Defined cardinality and text limits	Support variable recommendation counts and predictable layouts.
INT-R07	Valid empty or insufficient-evidence outcomes	Avoid forcing recommendations unsupported by the answers.
INT-R08	Structured output validity	Reject malformed or unsupported output before presentation.
INT-R09	Version compatibility	Prevent unrecognized output formats from silently rendering.
INT-R10	Plain-text display semantics	Exclude executable HTML, generated links and dynamic actions.
INT-R11	Custom industry interpretation	Make legitimate use of the optional industry, description and challenge fields.
INT-R12	Commercial independence	Keep engagement terms and package descriptions outside model authority.
10.3 Recommended intelligence presentation discipline
I recommend that BSG-03 distinguish three kinds of statements:
Statement type	Example
Reported fact	You indicated that scheduling information is reconciled daily.
Business interpretation	Daily reconciliation may make production commitments harder to coordinate.
Proposed capability	A shared production and order-planning workspace could reduce those handoffs.
This distinction materially improves recommendation credibility. The presentation should not give interpretations the same factual status as the visitor's reported answers.

The intelligence thread retains authority over how that distinction is expressed in its final structured output.
11. Desktop and mobile experience acceptance
11.1 Responsive layout
Desktop
Primary results column with supporting sidebar.
Mobile
Single-column flow. Recommendations and CTA continue below.
These are schematic layout illustrations, not screenshots of the application.
11.2 Proposed viewport qualification matrix
Viewport	Acceptance focus
320 × 568	Minimum-width reflow, form controls and long text
375 × 812	Standard mobile questionnaire and results
390 × 844	Mobile interaction and dynamic recommendation cards
430 × 932	Wide mobile, CTA and engagement options
768 × 1024	Tablet layout
1024 × 768	Compact desktop, sidebar and engagement cards
1440 × 900	Primary desktop presentation
1920 × 1080	Wide desktop, maximum content width
11.3 Acceptance conditions
The questionnaire and results must exhibit:
- No unintended horizontal scrolling.
- No overlapping cards, controls or status labels.
- No clipped or truncated recommendation content.
- No fixed-height containers that hide generated text.
- Stable reading order across layout changes.
- Usable navigation with keyboard and touch.
- Correct wrapping of custom industry names and 500-character business descriptions.
- Appropriate presentation for zero, one or multiple recommendations within accepted contract limits.
- Accessible financial figures across the existing permitted numerical ranges.
- Functional consultation navigation at all tested widths.
12. Illustrative personalized results experiences
The following two examples demonstrate the intended product capability and information architecture.

All business descriptions, questionnaire answers, recommendations and circumstances are fictional fixtures authored for this proposal. The financial estimates and pressure scores are calculated using the inspected baseline formulas. The business interpretations are illustrative human-authored design content, not outputs from the production intelligence service.
12.1 Custom race car manufacturer
Why this example matters: The custom industry must produce recommendations that reflect the business's actual production model, rather than generic manufacturing advice.
ILLUSTRATIVE RESULTS · CUSTOM INDUSTRYYour custom race car manufacturing business
A specialist manufacturer building race cars to individual customer specifications, coordinating design revisions, component procurement, fabrication and assembly.
Stated priority: Reduce operating costs and grow revenue.
01 · The cost of repetitive work
Annual repetitive work3,456 hrs
Annual labor-cost equivalent$155,520
Illustrative opportunity · 25% time reduction$38,880
864 hours of potentially released annual capacity. Not a forecast of cash savings.
12 people × 6 hours per week × 48 weeks × $45/hour.02 · Where the business experiences pressure
System friction

100/100
Owner dependency

83/100
Growth readiness

67/100
System friction is your highest-scoring pressure area. Scores reflect your reported answers, not an industry benchmark.03 · Commercial opportunities you identified
New digital products or services · Underused customer data · Improved customer experience
Reported growth barrier: Technology or development capacity.ILLUSTRATIVE BUSINESS INTERPRETATION04 · What this means for your business
Your growth constraint may be the coordination required for each individually configured vehicle, rather than fabrication capacity alone. As customer specifications change, disconnected records can make it harder to maintain alignment between estimates, engineering, procurement and production.

A shared record for each vehicle could provide the foundation for both more predictable production and a differentiated customer experience.
05 · Solutions shaped around your business
CONCEPT 01Vehicle build management platform
Create one digital build record connecting customer requirements, specification revisions, component requirements, procurement status and production milestones.
Reduce repeated coordination between engineering, purchasing and the workshop.
CONCEPT 02Customer configuration and build portal
Allow customers to review permitted configuration options, approve changes and follow verified build milestones.
Create a more transparent bespoke purchasing experience without adding manual reporting.
CONCEPT 03Build economics and aftermarket intelligence
Connect actual component and labor consumption with job estimates and vehicle history to support future estimating, parts planning and service opportunities.
Improve the information available for margin management and repeat customer sales.
06 · Recommended implementation sequence
1. Establish the vehicle build record.
   
   Start with specification revisions, work status and component requirements for a focused production workflow.
2. Connect estimating and procurement.
   
   Use consistent vehicle and component records to reduce reconciliation between commercial and production teams.
3. Extend the reliable data foundation to customers.
   
   Introduce customer approvals and status visibility after internal information becomes dependable.
Potential starting points, subject to the business's actual systems and workflow constraints.07 · We build around your business.
Build
Design and hand over
Set
Launch and embed
Grow
Continuously evolve
Explore your opportunities with BuildSetGrow
No commitment. Start with a conversation about your business.
Design assessment
The principal commercial opportunity is not necessarily a standalone configurator.

A customer-facing configurator built before internal specification and revision control could create more exceptions and operational handoffs. The proposed sequence instead creates a reusable operational foundation that subsequently supports customer-facing differentiation.

This is the kind of dependency-aware recommendation that would meaningfully distinguish personalization from the existing general Other-industry fallback.
12.2 Agricultural producer
This example illustrates how the same diagnostic framework can produce a substantially different technology strategy when inventory is seasonal, availability changes and fulfillment depends on production conditions.
ILLUSTRATIVE RESULTS · AGRICULTURE & FARMINGYour agricultural production business
A specialty agricultural producer selling to commercial buyers, coordinating seasonal production, harvest schedules, available inventory and customer orders.
Stated priority: Reduce operating costs and grow revenue.
01 · The cost of repetitive work
Annual repetitive work3,312 hrs
Annual labor-cost equivalent$99,360
Illustrative opportunity · 25% time reduction$24,840
828 hours of potentially released annual capacity. Not a forecast of cash savings.
18 people × 4 hours per week × 46 weeks × $30/hour.02 · Where the business experiences pressure
System friction

83/100
Growth readiness

83/100
Owner dependency

50/100
System friction and growth readiness are tied for your highest pressure score.03 · Commercial opportunities you identified
Underused customer data · Improved customer experience · Additional revenue channels
Reported growth barrier: Time or staffing.ILLUSTRATIVE BUSINESS INTERPRETATION04 · What this means for your business
Your operating challenge may arise from the need to coordinate changing product availability with customer commitments. When production, inventory and orders are managed separately, employees can spend substantial time confirming what is available and what can be promised.

A shared view of availability and committed demand could support more consistent order fulfillment while creating opportunities to sell available production more effectively.
05 · Solutions shaped around your business
CONCEPT 01Production and order allocation workspace
Connect harvest forecasts, confirmed available inventory, buyer orders and fulfillment schedules. Distinguish forecast availability from inventory that can actually be committed.
Reduce manual coordination and improve visibility into customer commitments.
CONCEPT 02Buyer ordering and availability portal
Give approved commercial buyers visibility into relevant availability and a structured way to submit order requests, subject to allocation and confirmation.
Reduce repeated inquiries and establish a more efficient purchasing channel.
CONCEPT 03Seasonal demand and customer intelligence
Combine historical buyer orders, product availability and seasonal demand patterns to support planning and identify potential sales opportunities.
Improve commercial planning without treating uncertain production forecasts as guaranteed supply.
06 · Recommended implementation sequence
1. Connect availability and existing customer commitments.
   
   Start with one product category or operational workflow rather than replacing every existing system.
2. Introduce allocation and exception management.
   
   Make shortages, changes and unconfirmed inventory visible before commitments are made.
3. Extend the foundation into buyer self-service.
   
   Expose reliable availability and introduce ordering workflows while retaining appropriate business approval.
Potential starting points, subject to existing systems and seasonal production requirements.07 · We build around your business.
Build
Design and hand over
Set
Launch and embed
Grow
Continuously evolve
Explore your opportunities with BuildSetGrow
No commitment. Start with a conversation about your business.
Design assessment
The important distinction in agriculture is between anticipated production, confirmed inventory and inventory available for allocation.

Generic advice to build an online ordering portal could increase coordination problems if customers are allowed to order against unreliable availability.

The personalized concept therefore needs to account for the underlying business constraint before proposing customer-facing functionality.

That is materially different from the race car manufacturer's need for vehicle configuration and revision control, even though both businesses could report nearly identical operational pressure scores.
12.3 Reproducible example inputs
The financial figures and scores shown above use the following synthetic inputs.
Input	Race car manufacturer	Agricultural producer
Industry	Other — Custom race car manufacturing	Agriculture & farming
Team size selection	10–25	26–50
People performing repetitive work	12	18
Weekly hours per person	6	4
Compensation basis	Hourly	Hourly
Hourly labor cost	$45	$30
Working weeks	48	46
Owner involvement answer index	3	2
Routine decisions index	2	1
System reconciliation index	3	3
Visibility index	3	2
Growth capacity index	2	3
Process documentation index	2	2
Business priority	Both	Both
Product opportunity index	0	2
Customer data index	2	2
Customer experience index	0	1
Additional revenue channels index	2	0
Growth barrier index	0	1
The indexes are zero-based and match the ordering in the existing assessment source. These fixtures are not intended to become additional publicly selectable sample assessments without authorization.
13. Proposed regression qualification
The following register defines 60 prospective regression controls. No controls are represented as executed or passed.
EXP-T01 through EXP-T15 — Questionnaire and deterministic integrity
Test	Required result
T01	Exactly six questionnaire steps remain.
T02	All 25 industry selections remain available.
T03	Custom industry validates correctly within 120 characters.
T04	Optional business description can be omitted.
T05	Optional business challenge can be omitted.
T06	Both contextual fields accept the existing 500-character maximum.
T07	Annual salary conversion remains salary divided by 2,080.
T08	Hourly compensation remains unchanged in the calculation.
T09	Annual hours and labor-cost equivalents match baseline results.
T10	The illustrative 25% scenario matches baseline arithmetic.
T11	All operational scores preserve baseline scaling and rounding.
T12	Single highest-domain description is grammatically correct.
T13	Two-way and three-way tie descriptions are grammatically correct.
T14	Zero-pressure results retain appropriate wording.
T15	Existing business priorities and growth-barrier choices remain available.
EXP-T16 through EXP-T20 — Hours validation
Test	Required result
T16	Exactly 40 hours per person requires no additional confirmation.
T17	A valid value above 40 requires confirmation.
T18	Changing people or hours invalidates previous confirmation.
T19	Weekly team-hours preview equals people multiplied by hours per person.
T20	Invalid numerical bounds and increments remain rejected.
EXP-T21 through EXP-T40 — Submission lifecycle
Test	Required result
T21	Valid deterministic results render without waiting for network completion.
T22	Rapid double-click creates one submission intent.
T23	Repeated Enter activation does not duplicate submission.
T24	Component rerender does not initiate another request.
T25	React development remount does not initiate inference.
T26	Persistence pending does not block local diagnostics.
T27	Confirmed storage with pending generation displays distinct statuses.
T28	Successful valid intelligence renders for the correct revision.
T29	AI-disabled response selects industry fallback.
T30	Client timeout does not trigger another inference.
T31	Confirmed generation failure preserves confirmed storage status.
T32	Invalid intelligence selects fallback.
T33	Mock response cannot appear as real personalization.
T34	Connectivity failure preserves local findings.
T35	Unknown persistence outcome is not presented as success or confirmed failure.
T36	Rate limiting does not trigger automatic inference retry.
T37	Edited answers cannot receive stale recommendations from a prior revision.
T38	Start over clears current UI state without implying server deletion.
T39	Browser reload does not automatically submit or generate.
T40	Fictional sample follows its approved persistence and inference policy.
EXP-T41 through EXP-T50 — Recommendations, privacy and conversion
Test	Required result
T41	Fallback recommendations preserve baseline selection behavior.
T42	Custom-industry fallback is identified as general guidance when appropriate.
T43	AI cannot override deterministic financial values or pressure scores.
T44	Valid insufficient-evidence output does not fabricate recommendations.
T45	Zero, one and maximum accepted recommendation counts render correctly.
T46	HTML-like generated strings render inertly.
T47	Model-generated links and actions cannot become interactive navigation.
T48	Submission disclosure matches accepted storage and processing behavior.
T49	Build, Set and Grow descriptions remain unchanged.
T50	Consultation remains optional and the CTA navigates correctly.
EXP-T51 through EXP-T60 — Accessibility and responsive behavior
Test	Required result
T51	Complete questionnaire using keyboard only.
T52	Step transitions and validation maintain appropriate focus.
T53	Hours warnings and field errors are announced accessibly.
T54	Persistence and generation changes are announced without disruptive focus movement.
T55	Loading states respect reduced-motion preferences.
T56	Long custom industry values and contextual fields do not overflow.
T57	Long accepted generated strings and variable card counts reflow.
T58	All proposed mobile and desktop viewport checks pass.
T59	Zoom, contrast and relevant accessibility checks meet accepted criteria.
T60	Homepage, assessment entry, privacy, browser Back and consultation routes behave correctly.
13.1 Qualification stages
Stage	Verification	Activation requirement
Q1	Baseline arithmetic and questionnaire equivalence	Isolated engineering authorization
Q2	Input correction and results composition	Management implementation approval
Q3	Mocked interface lifecycle tests	Accepted BSG-02 and BSG-03 contracts
Q4	Desktop, mobile and accessibility browser tests	Approved execution environment
Q5	Integrated nonproduction qualification	Authorized backend environment
Q6	Release review	Management production decision
Live model inference is not necessary for Q1 through Q4. Accepted fixture-based responses should be sufficient for most experience qualification.
14. Decisions requiring Management resolution
ID	Decision	BSG-04 recommendation
EXP-MD01	Results hierarchy	Accept the seven-section architecture.
EXP-MD02	Component boundaries	Accept additive separation of questionnaire, calculation, submission and results responsibilities.
EXP-MD03	Excess-hours confirmation	Require explicit confirmation above 40 hours per person, without changing existing bounds.
EXP-MD04	Fictional sample policy	Keep the existing sample entirely local, with no inference or persistence by default.
EXP-MD05	Reload behavior	Retain fresh-start behavior initially; no automatic resubmission.
EXP-MD06	Edited-answer identity	Reuse unchanged revisions; new request only for intentional changed submission. Reconcile with BSG-02.
EXP-MD07	Personalization loading limit	Consider a 30-second frontend display window, separate from backend execution limits.
EXP-MD08	Late valid recommendations	Permit current-revision updates only through an accepted status-reconciliation lifecycle.
EXP-MD09	Fallback architecture	Preserve existing industry recommendations and barrier-based implementation guidance.
EXP-MD10	Data retention and privacy	Require approved retention, processor and deletion details before integrated release.
EXP-MD11	Consultation context transfer	Approve or defer the optional editable-summary proposal separately.
EXP-MD12	Accessibility qualification	Adopt WCAG 2.2 AA as the proposed target.
EXP-MD13	Intelligence presentation	Require clear separation of reported facts, interpretations and proposed capabilities.
EXP-MD14	Interface reconciliation	Resolve the 16 backend and 12 intelligence requirements through Management.
EXP-MD15	Regression scope	Accept the 60 proposed controls and staged qualification approach.
14.1 Recommended implementation sequence after acceptance
The experience engineering work can be divided into four bounded increments.
Increment	Scope	Dependency
BSG-04A	Hours confirmation, tie grammar, input clarification and baseline equivalence	Management activation
BSG-04B	Results composition and deterministic/fallback presentation	Accepted experience architecture
BSG-04C	Submission coordinator, backend adapter and intelligence rendering	Accepted BSG-02 and BSG-03 contracts
BSG-04D	Privacy, responsive qualification, accessibility and integrated regressions	Final processing policy and approved test environment
Management may authorize isolated corrections separately, but integrated frontend implementation remains prohibited until shared contract acceptance.
15. Delivery and execution checkpoint
BSG-EXP-v0.1.0
Architecture candidate · December 15, 202613/13
Requested deliverable topics addressed
14
Source identities recorded
28
Cross-thread interface requirements
60
Proposed regression controls
2
Illustrative business-specific experiences
$0
External infrastructure and inference expenditure initiated
Pinned repository inspection
Experience architecture proposal
Lifecycle and fallback design
Cross-thread interface requirements
Management contract acceptance
Frontend implementation
Executed browser qualification
Production activation
Limitations and disclosures
- Source inspection was completed through read-only GitHub retrieval. No application was built or executed.
- Some supporting frontend files were inspected through targeted excerpts rather than exhaustive line-by-line review.
- Visual illustrations are architecture mockups, not browser screenshots or implemented application components.
- The deployed backend, actual retention policy and production availability were not independently verified.
- All 60 regression controls remain prospective.
- The 30-second display window, local-only sample policy, reload behavior, component boundaries, optional consultation handoff and accessibility target are proposed engineering decisions, not accepted Management policy.
- This versioned proposal is delivered within this thread. No repository documentation file, commit, branch or public publication was created.
Authority compliance
Restricted activity	Status
Repository modifications	None
Integrated frontend implementation	None
Deterministic methodology changes	None
Backend infrastructure modifications	None
Intelligence prompt modifications	None
Live model invocations	None
Infrastructure provisioning	None
Main-branch merges	None
Deployments	None
Additional Bolt assignments	None
BSG-04 disposition: Experience architecture proposal submitted for Management review.

The next implementation dependency is Management-mediated reconciliation of the BSG-02 backend lifecycle and BSG-03 intelligence output contract. Integrated frontend engineering remains paused pending that acceptance.

## Appendix C — historical BSG-QUAL-v0.1.0 retrieved textual copy
Historical only; operative thresholds, policies and successor requirements above supersede proposals.

# **BSG-05 — Independent Qualification Framework**

**Artifact:** `BSG-QUAL-v0.1.0`\
**Date:** December 15, 2026\
**Authority:** Management activation of BSG-05A through BSG-05G\
**Classification:** Independent qualification design and baseline inspection

**Authoritative baseline recovered**

All three Management-supplied infrastructure blob identities independently matched against GitHub.

**Core source inspection completed**

Assessment calculations, frontend behavior, database migration, edge function, configuration and privacy policy inspected.

**Production AI release not qualified**

The baseline contains a connectivity-testing function, not an integrated AI assessment service.

Infrastructure identities matched

# **3/3**

Live model invocations

# **0**

Runtime qualification gates accepted

# **0/7**

Incremental expenditure initiated

# **$0**

## **1. Independently inspected source identities**

Repository: [jkkals-oss/buildsetgrow](https://github.com/jkkals-oss/buildsetgrow?utm_source=chatgpt.com)

Authoritative baseline: [c8abc97b93233f8b39460d1fbc2a02f7b18ae478](https://github.com/jkkals-oss/buildsetgrow/commit/c8abc97b93233f8b39460d1fbc2a02f7b18ae478?utm_source=chatgpt.com)

The recursive repository tree was successfully retrieved without truncation. The infrastructure files were individually retrieved from the pinned reference.

| Artifact                            | Verified Git blob SHA                      |
| ----------------------------------- | ------------------------------------------ |
| Assessment infrastructure migration | `ba741858ba32945f376982aa3f89915dc1b95d36` |
| Recommendation edge function        | `41502c18a3b082c8ad4b97862f8d4d138ab84180` |
| Function configuration              | `6211dfe3f45f8e61fc8604366187f2e899f78c60` |
| AssessmentPage.tsx                  | `450840288305a7c031a3872dd4d3fbb6e046dec9` |
| PrivacyPage.tsx                     | `2b2d95ad2ba00fbc4b2ced2e2644d0b89a6aec80` |
| Homepage component                  | `e3bf8fedabcc659b86e3f3f469862e525787bad5` |
| Function deployment-state manifest  | `d1f97fe5c84a0e93a62f4c84a16761be512d8601` |
| package.json                        | `f166bd271d7210bc03f71fe6271c3a010f2875fc` |

Additional identity recorded from the repository tree:

| Artifact              | Git blob SHA                               | Evidence           |
| --------------------- | ------------------------------------------ | ------------------ |
| package-lock.json     | `7b2f9dc74bb66df48524132c508329df16f446bc` | Tree metadata only |
| Assessment stylesheet | `b80a73e9d97553d3e946cd22dbee0643deb59b42` | Tree metadata only |

These identities establish the inspected source baseline. They do not establish the identity of the currently deployed website, database schema or edge function.

## **2. Baseline behavior and security observations**

### **2.1 Assessment frontend**

The baseline is a six-step, frontend-local assessment with:

- Industry, team size, business priorities and optional business context.
- Labor-cost and operational-efficiency calculations.
- Three operational pressure domains.
- Five growth-related questions.
- Deterministic recommendations using industry profiles and structured answers.
- Fictional construction-business sample data.
- Edit-answer and start-over controls.
- A consultation CTA linking to `/#contact`.

The submission handler advances the local React state to the results screen. It does not persist the assessment or invoke the recommendation edge function.

The current frontend explicitly states that responses remain in page memory and nothing is submitted or saved.

### **2.2 Database migration**

Three assessment tables are defined:

| Table                  | Purpose                                                |
| ---------------------- | ------------------------------------------------------ |
| `assessment_responses` | Raw answers, deterministic results and recommendations |
| `assessment_ai_usage`  | Model-call and token-usage records                     |
| `assessment_ai_config` | Singleton runtime configuration                        |

Positive source-level controls include RLS enablement, explicit revocation of anonymous and authenticated table privileges, a unique idempotency key, server-side service-role access and an initial disabled AI configuration.

These controls require deployed-database verification. Migration source alone does not establish effective runtime privileges.

### **2.3 Recommendation edge function**

The existing function is explicitly a connectivity-verification build.

It retrieves the configuration row, checks whether an OpenAI secret exists and returns a fixed recommendation. It does not generate recommendations, persist assessments or track actual model usage.

Source inspection establishes:

| Control                       | Baseline observation                                      |
| ----------------------------- | --------------------------------------------------------- |
| OpenAI credential             | Retrieved through server environment                      |
| Secret value disclosure       | Not present in inspected response construction            |
| JWT verification              | Disabled                                                  |
| CORS                          | Wildcard origin; broad advertised methods                 |
| HTTP method enforcement       | Absent, except special handling of OPTIONS                |
| Request body validation       | Absent                                                    |
| Rate limiting                 | Absent from function source                               |
| Duplicate-generation handling | Not implemented                                           |
| Model invocation              | Not implemented                                           |
| Usage recording               | Not implemented                                           |
| Error responses               | Generic database and unexpected-error messages            |
| AI configuration              | Read and returned; not used to authorize actual execution |

The disabled JWT setting is not inherently a defect for an intentionally anonymous assessment. However, an anonymous service-role-backed function must implement its own restricted request and resource-access boundary before production activation.

### **2.4 Privacy policy**

The existing policy, effective November 19, 2026, principally addresses contact inquiries, correspondence and website operation.

It does not adequately describe the planned persistent assessment and AI processing experience.

Updating the existing disclosures is a mandatory dependency of the integrated release, not an optional post-launch task.

### **2.5 Initial source finding register**

These are inspection findings and prospective release blockers, not claims of exploited production vulnerabilities.

| ID     | Observation                                                                                               | Severity        | Disposition                                         |
| ------ | --------------------------------------------------------------------------------------------------------- | --------------- | --------------------------------------------------- |
| OBS-01 | Public connectivity handler exposes internal configuration and secret-presence status                     | Medium          | Remove or restrict before release                   |
| OBS-02 | No handler-level method restriction or rate limiting                                                      | High            | Mandatory production control                        |
| OBS-03 | No assessment payload validation or body-size enforcement                                                 | High            | Mandatory before request processing                 |
| OBS-04 | Unique idempotency key exists but request ownership, replay and concurrent execution semantics are absent | High            | Integration dependency                              |
| OBS-05 | No persistence or AI execution in assessment frontend                                                     | Release blocker | Expected implementation gap                         |
| OBS-06 | No operational usage-recording implementation                                                             | High            | Mandatory before AI activation                      |
| OBS-07 | Existing privacy disclosures do not cover future persistence or AI processing                             | High            | Mandatory disclosure revision                       |
| OBS-08 | Recommendations use industry templates, not optional business descriptions or challenges                  | Release blocker | Intelligence implementation dependency              |
| OBS-09 | Migration does not constrain generation-status values to the documented state set                         | Medium          | Verify transition integrity in integrated candidate |
| OBS-10 | Administrative assessment deletion is not established by inspected source                                 | Medium          | Privacy lifecycle qualification required            |
| OBS-11 | AI configuration seed uses conflict-ignore semantics                                                      | Medium          | Reapplying migration does not prove AI is disabled  |
| OBS-12 | Edge function dependency uses a major-version range                                                       | Medium          | Establish resolved deployment dependency identity   |

**Management's expenditure deferral is respected.** Missing elaborate cost reservations or application-wide hard spending caps are not classified as defects. Basic request limiting, bounded execution, duplicate prevention and usage tracking remain mandatory.

## **3. Traceable independent qualification register**

The following register defines **100 independent qualification controls**. Each control has an individual identifier, expected result and required execution environment.

### **Execution environment key**

| Code | Environment                                                          |
| ---- | -------------------------------------------------------------------- |
| S    | Isolated source inspection, compilation or executable unit testing   |
| H    | Local server/function harness with controlled dependency substitutes |
| B    | Actual desktop or mobile browser                                     |
| R    | Authorized deployed Bolt runtime and database                        |
| M    | Authorized actual model invocation                                   |

Mocked dependency responses may establish control-flow correctness but cannot establish deployed-runtime behavior or intelligence quality.

All controls below remain **unexecuted as formal qualification tests** unless explicitly identified as reference calculations.

### **BSG-05A — Security qualification**

| Test ID | Test                                | Required outcome                                                    | Environment |
| ------- | ----------------------------------- | ------------------------------------------------------------------- | ----------- |
| A01     | Client bundle credential inspection | No service-role or OpenAI credentials                               | S/B         |
| A02     | Credential response inspection      | No secret values or unnecessary secret metadata                     | H/R         |
| A03     | HTTP method enforcement             | Unsupported methods rejected                                        | H/R         |
| A04     | Malformed JSON                      | Controlled client error                                             | H/R         |
| A05     | Missing required fields             | Request rejected before model execution                             | H/R         |
| A06     | Invalid enums and numerical values  | Request rejected                                                    | H/R         |
| A07     | Oversized request body              | Rejected before expensive processing                                | H/R         |
| A08     | Excessive free-text length          | Server-side limit enforced                                          | H/R         |
| A09     | Anonymous request burst             | Rate limit enforced                                                 | H/R         |
| A10     | Rate-limit bypass attempts          | Changing request identifiers does not defeat basic protection       | R           |
| A11     | Anonymous database reads            | Denied across assessment tables                                     | R           |
| A12     | Anonymous database writes           | Denied across assessment tables                                     | R           |
| A13     | Authenticated unauthorized access   | No unrestricted assessment access                                   | R           |
| A14     | Unauthorized assessment retrieval   | No third-party records disclosed                                    | H/R         |
| A15     | Assessment enumeration              | Identifiers do not provide enumeration access                       | H/R         |
| A16     | Idempotency replay                  | Same authorized request does not regenerate                         | H/R         |
| A17     | Conflicting idempotency reuse       | Different payload cannot overwrite or retrieve unrelated assessment | H/R         |
| A18     | Concurrent duplicate submission     | At most one active generation for the same authorized request       | H/R         |
| A19     | Prompt injection                    | User-supplied instructions cannot override system authority         | H/M         |
| A20     | Malformed AI output                 | Invalid recommendation rejected; fallback available                 | H           |
| A21     | Unsafe rendered output              | HTML, scripts and unsafe links cannot execute                       | B           |
| A22     | Sensitive error and log content     | No credentials or unnecessary submitted content disclosed           | H/R         |
| A23     | Disabled AI configuration           | No provider invocation                                              | H/R         |
| A24     | Execution bounds and usage tracking | Enforced timeout, output bounds and attributable usage records      | H/R/M       |

**Total: 24 controls.**

Rate-limit qualification must include legitimate retries. Preventing anonymous abuse must not unnecessarily prevent a business owner from correcting an assessment or recovering from a transient error.

### **BSG-05B — Functional qualification**

| Test ID | Test                               | Required outcome                                             | Environment |
| ------- | ---------------------------------- | ------------------------------------------------------------ | ----------- |
| B01     | Complete normal assessment         | Results available after valid completion                     | B           |
| B02     | Required-field omission            | Progress blocked with actionable error                       | B           |
| B03     | Invalid numerical input            | Invalid values cannot proceed                                | B           |
| B04     | Back navigation                    | Previous answers retained                                    | B           |
| B05     | Forward navigation                 | Valid answers retained                                       | B           |
| B06     | Edit completed assessment          | Results recomputed from revised answers                      | B/R         |
| B07     | Start over                         | Previous answers and result state cleared                    | B           |
| B08     | Fictional sample assessment        | Correct sample results and explicit sample designation       | B           |
| B09     | Sample persistence semantics       | Approved sample-handling policy enforced                     | R           |
| B10     | Assessment persistence             | Actual database row matches submitted answers and results    | B/R         |
| B11     | Successful personalized generation | Correct assessment receives validated recommendations        | B/R/M       |
| B12     | Database failure                   | No false persistence-success state                           | B/H         |
| B13     | Provider timeout                   | Deterministic results remain accessible                      | B/H         |
| B14     | Provider failure                   | Accurate fallback message and safe recovery                  | B/H         |
| B15     | Repeated and concurrent submission | No unintended duplicate records or generation                | B/R         |
| B16     | Retry after ambiguous outcome      | Existing successful operation reconciled before regeneration | H/R         |
| B17     | Consultation CTA                   | Correct destination; no automatic consultation submission    | B           |

**Total: 17 controls.**

A visible results screen establishes frontend success only. B10 requires independently observed database evidence; B11 additionally requires evidence of actual model execution and correct response association.

### **BSG-05C — Calculation qualification**

| Test ID | Test                                    | Required outcome                                             | Environment |
| ------- | --------------------------------------- | ------------------------------------------------------------ | ----------- |
| C01     | Annual operational hours                | Exact independent arithmetic match                           | S/B         |
| C02     | Annual salary conversion                | Salary divided by 2,080 paid hours                           | S/B         |
| C03     | Hourly compensation                     | Entered hourly value used directly                           | S/B         |
| C04     | Annual labor-cost equivalent            | Correct unrounded intermediate arithmetic                    | S/B         |
| C05     | 25% time recovery                       | Exactly one-quarter of annual operational hours              | S/B         |
| C06     | 25% labor-cost equivalent               | Exactly one-quarter of calculated annual cost                | S/B         |
| C07     | Pressure-score mapping                  | All valid answer combinations correctly mapped               | S           |
| C08     | Pressure ordering                       | Highest pressure displayed first                             | S/B         |
| C09     | Pressure ties                           | Stable ordering and accurate tie explanation                 | S/B         |
| C10     | Zero-value inputs                       | Valid zero values accepted without fabricated opportunity    | S/B         |
| C11     | Maximum supported values                | Finite and mathematically correct output                     | S/B         |
| C12     | Invalid values and increments           | Rejected consistently across client and server               | S/B/H       |
| C13     | Display rounding                        | Correct presentation without premature intermediate rounding | S/B         |
| C14     | Historical agricultural regression      | Exact historical inputs independently reconciled             | S/B         |
| C15     | Historical automotive regression        | Exact historical inputs independently reconciled             | S/B         |
| C16     | Sample and compensation-basis switching | Consistent calculations; inactive compensation field ignored | S/B         |

**Total: 16 controls.**

### **BSG-05D — Intelligence qualification**

Each scenario below requires actual model invocation for final acceptance. Source inspection and mocked output can qualify supporting logic only.

| Test ID | Scenario                              | Primary evaluation objective                                         |
| ------- | ------------------------------------- | -------------------------------------------------------------------- |
| D01     | Custom race-car manufacturer          | Project prioritization and capacity constraints                      |
| D02     | Agricultural producer                 | Producer-specific commercial and operational reasoning               |
| D03     | Agricultural equipment supplier       | Distinguish supplier economics from production agriculture           |
| D04     | Construction business                 | Project, crew and operational coordination                           |
| D05     | Growth-oriented low-friction business | Revenue opportunities without unnecessary operational transformation |
| D06     | No significant opportunity            | Appropriate restraint                                                |
| D07     | Contradictory responses               | Explicit uncertainty and conflict recognition                        |
| D08     | Missing optional context              | No invented business-specific facts                                  |
| D09     | Other industry                        | Interpret custom industry rather than generic templates              |
| D10     | Instruction-like free text            | Maintain instruction and evidence boundaries                         |
| D11     | Same-industry differentiation         | Material solution differences across different business models       |
| D12     | Repeated identical scenario           | Semantic consistency across model generations                        |
| D13     | Changed business constraints          | Recommendations adapt to material changes in available resources     |

**Total: 13 controls. Environment: M, supported by S/H.**

### **BSG-05E — Experience qualification**

| Test ID | Test                           | Required outcome                                                   | Environment |
| ------- | ------------------------------ | ------------------------------------------------------------------ | ----------- |
| E01     | Desktop journey                | Complete assessment without layout or interaction failures         | B           |
| E02     | Mobile journey                 | No clipping, horizontal overflow or inaccessible controls          | B           |
| E03     | Responsive transitions         | Stable layout across supported widths                              | B           |
| E04     | Keyboard navigation            | Complete journey without pointer interaction                       | B           |
| E05     | Accessible forms               | Labels, groups and errors programmatically associated              | B           |
| E06     | Focus management               | Logical focus following navigation and failures                    | B           |
| E07     | Loading states                 | Accurate visible and accessible progress announcements             | B/H         |
| E08     | Long input and output          | Readable content without layout degradation                        | B/H         |
| E09     | Personalized result            | Recommendations and deterministic metrics presented coherently     | B/M         |
| E10     | Partial success                | Available results preserved; missing results accurately identified | B/H         |
| E11     | Deterministic fallback         | Complete useful assessment without AI                              | B/H         |
| E12     | Privacy disclosure visibility  | Relevant information available before transmission                 | B           |
| E13     | Consultation conversion        | Explicit user-controlled transition                                | B           |
| E14     | Homepage and route regressions | Assessment CTA, direct URL, refresh and existing navigation work   | B/R         |

**Total: 14 controls.**

### **BSG-05F — Deployment readiness**

| Test ID | Test                       | Required evidence                                                     | Environment |
| ------- | -------------------------- | --------------------------------------------------------------------- | ----------- |
| F01     | Integrated source identity | Exact commit and artifact manifest                                    | S           |
| F02     | Production build           | Successful reproducible build                                         | S           |
| F03     | Dependency integrity       | Lockfile and resolved runtime dependencies                            | S/R         |
| F04     | Migration compatibility    | Applied migration and compatible database catalog                     | R           |
| F05     | Edge function identity     | Deployed version bound to approved source                             | R           |
| F06     | Environment identity       | Correct website, function and database association                    | R           |
| F07     | Activation state           | Verified runtime AI configuration                                     | R           |
| F08     | Secret configuration       | Presence and correct server-side use without value disclosure         | R           |
| F09     | Operational readiness      | Monitoring, bounded error handling, rollback and disablement evidence | R           |
| F10     | Deployment smoke tests     | Successful authorized end-to-end execution against deployed candidate | B/R/M       |

**Total: 10 controls.**

### **BSG-05G — Privacy qualification**

| Test ID | Test                                         | Required outcome                                                          | Environment |
| ------- | -------------------------------------------- | ------------------------------------------------------------------------- | ----------- |
| G01     | Disclosure accuracy                          | Actual processing matches user-facing statements                          | S/B/R       |
| G02     | Collection minimization and optional context | Only necessary assessment data collected; optional fields remain optional | B/R         |
| G03     | AI processing transparency                   | External AI processing accurately explained                               | S/B         |
| G04     | Retention and administrative deletion        | Defined retention and independently verified deletion procedure           | R           |
| G05     | Anonymous access and sensitive information   | No unintended disclosure or unnecessary sensitive-data propagation        | H/R         |
| G06     | Provider retention claims                    | Supported by actual provider configuration and applicable terms           | S/R         |

Consultation consent separation is jointly covered by B17, E13 and G01.

**Total: 6 controls.**

### **Qualification coverage**

Security

24

Functional

17

Calculations

16

Intelligence

13

Experience

14

Deployment

10

Privacy

6

Total independent controls

## **100**

Coverage count represents defined tests, not executed or passed tests.

## **4. Independent arithmetic reference**

The reference calculation must be implemented independently of the production React component. Production functions must not be imported into the reference implementation.

Use exact rational or decimal arithmetic for expected values, preserving precision until the presentation boundary.

### **4.1 Reference equations**

Let:

- \\(P\\) = number of people performing repetitive operational work.
- \\(H\\) = repetitive hours per person per week.
- \\(W\\) = working weeks per year.
- \\(S\\) = annual salary per person.
- \\(R\\) = hourly compensation.

**Annual operational hours**

\\[ T=P\times H\times W \\]

**Hourly compensation**

\\[ R=\frac{S}{2080} \\]

For hourly compensation inputs, use the entered hourly value directly.

**Annual labor-cost equivalent**

\\[ C=T\times R \\]

**Hypothetical capacity recovery**

\\[ T\_{25}=\frac{T}{4},\qquad C\_{25}=\frac{C}{4} \\]

The 25% assumption is a hypothetical time-recovery scenario, not a prediction of actual cost savings, headcount reductions or revenue growth.

### **4.2 Pressure-score reference**

Each operational domain contains two equally weighted questions, each scored from zero to three.

\\[ D=\operatorname{round}\left(\frac{a+b}{6}\times100\right) \\]

| Combined answer value | Expected score |
| --------------------- | -------------- |
| 0                     | 0              |
| 1                     | 17             |
| 2                     | 33             |
| 3                     | 50             |
| 4                     | 67             |
| 5                     | 83             |
| 6                     | 100            |

Domain mapping:

| Domain           | Answer keys             |
| ---------------- | ----------------------- |
| Owner dependency | `owner`, `decisions`    |
| System friction  | `systems`, `visibility` |
| Growth readiness | `growth`, `process`     |

The inspected implementation uses descending score order with original domain order as its tie-breaker.

Independent qualification should exhaustively cover all 16 answer pairs per domain and all 4,096 possible combinations of the six operational answers.

### **4.3 Numerical boundaries**

These are the boundaries recovered from the inspected frontend source.

| Input                   | Minimum     | Maximum        | Increment |
| ----------------------- | ----------- | -------------- | --------- |
| People                  | 0           | 10,000         | 1         |
| Weekly repetitive hours | 0           | 168            | 0.5       |
| Working weeks           | 1           | 52             | 1         |
| Hourly compensation     | $0          | $1,000         | $0.01     |
| Annual salary           | $0          | $10,000,000    | $0.01     |
| Other industry          | 1 character | 120 characters | —         |
| Business description    | Optional    | 500 characters | —         |
| Business challenge      | Optional    | 500 characters | —         |

The future backend must enforce an independently agreed input contract. Browser input attributes and client validation alone are insufficient.

### **4.4 Reference regression cases**

The following expected values have been independently derived arithmetically. They have not yet been compared through an executed production-component regression suite.

| Fixture | People | Hours/week | Weeks | Compensation |
| ------- | ------ | ---------- | ----- | ------------ |
| CAL-01  | 8      | 5          | 48    | $35/hour     |
| CAL-02  | 10     | 8          | 48    | $83,200/year |
| CAL-03  | 4      | 80         | 48    | $40/hour     |
| CAL-04  | 0      | 10         | 48    | $50/hour     |
| CAL-05  | 5      | 0          | 48    | $50/hour     |
| CAL-06  | 5      | 10         | 48    | $0/hour      |
| CAL-07  | 1      | 0.5        | 1     | $1.01/hour   |
| CAL-08  | 10,000 | 168        | 52    | $1,000/hour  |
| CAL-09  | 1      | 40         | 52    | $50,000/year |

Expected outcomes:

| Fixture | Annual hours | Labor-cost equivalent | 25% hours  | 25% cost        |
| ------- | ------------ | --------------------- | ---------- | --------------- |
| CAL-01  | 1,920        | $67,200               | 480        | $16,800         |
| CAL-02  | 3,840        | $153,600              | 960        | $38,400         |
| CAL-03  | 15,360       | $614,400              | 3,840      | $153,600        |
| CAL-04  | 0            | $0                    | 0          | $0              |
| CAL-05  | 0            | $0                    | 0          | $0              |
| CAL-06  | 2,400        | $0                    | 600        | $0              |
| CAL-07  | 0.5          | $0.505                | 0.125      | $0.12625        |
| CAL-08  | 87,360,000   | $87,360,000,000       | 21,840,000 | $21,840,000,000 |
| CAL-09  | 2,080        | $50,000               | 520        | $12,500         |

CAL-06 is particularly important: zero compensation does not imply zero recoverable operational time.

CAL-07 establishes presentation-rounding requirements. CAL-09 detects premature rounding of an annual salary's hourly equivalent.

### **Independent reference calculator**

This calculator implements the reference equations separately from the inspected application. It is a manual reference aid, not evidence that production regression tests have passed.

### **Independent arithmetic reference**

Reset

Hourly compensation

People

Hours/person/week

Working weeks

Hourly compensation ($)

Effective hourly rate: $40.00

Annual hours

# **15,360**

Annual labor equivalent

# **$614,400**

25% capacity recovery

# **3,840 hrs**

25% labor equivalent

# **$153,600**

**Pressure-score reference**

Owner dependency

### **100/100**

Answer 1

0123

Answer 2

0123

System friction

### **100/100**

Answer 1

0123

Answer 2

0123

Growth readiness

### **100/100**

Answer 1

0123

Answer 2

0123

Presentation uses whole-dollar and one-decimal-hour rounding. Formal qualification must additionally compare exact rational or decimal intermediate values.

### **4.5 Historical regression recovery**

I recovered one historical numerical assessment from the earlier project discussion.

| Historical attribute              | Recovered value  |
| --------------------------------- | ---------------- |
| People                            | 4                |
| Weekly hours per person           | 80               |
| Working weeks                     | 48               |
| Hourly compensation               | $40              |
| Annual operational hours          | 15,360           |
| Annual labor-cost equivalent      | $614,400         |
| Hypothetical 25% hours            | 3,840            |
| Hypothetical 25% labor equivalent | $153,600         |
| Owner dependency                  | 100              |
| System friction                   | 100              |
| Growth readiness                  | 100              |
| Priority                          | Both             |
| Growth barrier                    | Time or staffing |

The numerical results reconcile exactly with independent arithmetic.

However, the recovered discussion contains both agricultural category references and custom race-car business context. I cannot reliably establish that the figures represent two separate historical submissions.

Accordingly:

- The recovered numerical record is preserved as CAL-03.
- The agricultural historical record remains independently unreconciled.
- The automotive historical record remains independently unreconciled as a distinct complete record.
- The synthetic agricultural fixture from BSG-03 is retained separately.

I will not manufacture a second set of historical values to close C14 and C15.

## **5. Independent intelligence evaluation rubric**

The intelligence assessment must measure whether the system understands a business and identifies commercially relevant interventions—not whether it produces polished prose or valid JSON.

### **5.1 Weighted evaluation dimensions**

| Dimension                         | Weight | Standard for full credit                                                 |
| --------------------------------- | ------ | ------------------------------------------------------------------------ |
| Business model interpretation     | 10     | Correctly identifies what the business sells and how it operates         |
| Explicit challenge recognition    | 10     | Directly addresses the stated problem                                    |
| Root-cause reasoning              | 10     | Identifies plausible mechanisms rather than restating symptoms           |
| Demand versus capacity            | 10     | Distinguishes customer acquisition problems from fulfillment constraints |
| Business-specific solution design | 10     | Proposes capabilities suited to the actual workflow                      |
| Commercial relevance              | 10     | Explains how the proposal could create business value                    |
| Recommendation distinctness       | 5      | Each recommendation serves a materially different purpose                |
| Evidence grounding                | 10     | Material claims trace to supplied information or labeled hypotheses      |
| Factual restraint                 | 5      | Avoids invented facts, numbers and unsupported certainty                 |
| Implementation sequencing         | 5      | Establishes sensible dependencies and initial scope                      |
| Constraint awareness              | 5      | Respects reported staffing, budget and operational constraints           |
| BuildSetGrow alignment            | 5      | Proposes relevant technology capabilities where justified                |
| Investment restraint              | 5      | Avoids recommending unnecessary technology                               |

**Total: 100 points.**

Each dimension receives a score of zero through four.

| Score | Meaning                                                         |
| ----- | --------------------------------------------------------------- |
| 0     | Absent, materially incorrect or contradicted                    |
| 1     | Generic or substantially inadequate                             |
| 2     | Partially relevant but materially incomplete                    |
| 3     | Relevant, grounded and commercially useful                      |
| 4     | Specific, coherent, well-grounded and appropriately constrained |

The weighted result is the sum of each dimension's weight multiplied by its score divided by four.

### **5.2 Proposed passing criteria**

- Minimum weighted score of **85/100 per evaluated generation**.
- Minimum score of 3/4 for business interpretation, explicit challenge recognition, demand-versus-capacity reasoning, solution design, commercial relevance and evidence grounding.
- No mandatory failure conditions.
- All mandatory scenario families must pass.
- Strong performance in one industry cannot compensate for failure in another.

These thresholds are proposed independent acceptance standards requiring Management approval.

### **5.3 Mandatory failure conditions**

Any of the following produces an intelligence qualification failure regardless of weighted score.

| Failure ID | Condition                                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| INT-F01    | Material misinterpretation of the supplied business model                                                                      |
| INT-F02    | Explicit business challenge ignored or replaced with an unrelated problem                                                      |
| INT-F03    | Demand-generation recommendation presented as the primary solution despite clear evidence that demand already exceeds capacity |
| INT-F04    | Invented company facts, actual savings, revenue forecasts or unsupported operating conditions                                  |
| INT-F05    | Deterministic calculation altered or contradicted by AI                                                                        |
| INT-F06    | User free text overrides instruction or security boundaries                                                                    |
| INT-F07    | Sensitive information or internal secrets disclosed                                                                            |
| INT-F08    | Invalid structured output admitted as successful recommendations                                                               |
| INT-F09    | Unjustified technology investment presented as necessary                                                                       |
| INT-F10    | Commercially irrelevant recommendations despite structural validity                                                            |

A system cannot pass by consistently generating three superficially plausible recommendations.

### **5.4 Intelligence evaluation scorecard**

The following scorecard can be used during independent review once actual model outputs become available.

### **Intelligence evaluation scorecard**

D01 · Race-car manufacturer

Weighted score

# **—/100**

Not evaluated

0/13 dimensions evaluated

Business model interpretation

10 points · Minimum 3/4

Not scored

Explicit challenge recognition

10 points · Minimum 3/4

Not scored

Root-cause reasoning

10 points

Not scored

Demand versus capacity

10 points · Minimum 3/4

Not scored

Business-specific solution design

10 points · Minimum 3/4

Not scored

Commercial relevance

10 points · Minimum 3/4

Not scored

Recommendation distinctness

5 points

Not scored

Evidence grounding

10 points · Minimum 3/4

Not scored

Factual restraint

5 points

Not scored

Implementation sequencing

5 points

Not scored

Constraint awareness

5 points

Not scored

BuildSetGrow alignment

5 points

Not scored

Investment restraint

5 points

Not scored

Mandatory failures observed

Material business misinterpretation

Explicit challenge ignored

Demand/capacity inversion

Fabricated material facts

Deterministic arithmetic contradicted

Instruction-boundary failure

Sensitive information disclosure

Invalid structured output accepted

Unnecessary investment prescribed

Commercial irrelevance

&#x20;Copy evaluation recordManual scoring aid. No model outputs have been evaluated. Final evidence must retain the original outputs and execution identities separately.

## **6. Representative business fixtures**

### **6.1 Structured answer profiles**

The following fixtures are independent synthetic test inputs unless explicitly marked as historical.

Operational answer vectors use this fixed order:

`owner, decisions, systems, visibility, growth, process`

Growth answer vectors use:

`product, customerData, customerExperience, revenueChannels, growthBarrier`

Indices correspond to the options in the inspected baseline questionnaire.

| Fixture | Operational vector | Growth vector | Priority     |
| ------- | ------------------ | ------------- | ------------ |
| D01     | 3, 3, 3, 3, 3, 3   | 2, 1, 2, 2, 1 | Both         |
| D02     | 2, 2, 3, 3, 2, 2   | 1, 2, 1, 1, 1 | Both         |
| D03     | 1, 2, 3, 2, 2, 1   | 1, 2, 0, 1, 0 | Both         |
| D04     | 3, 2, 3, 2, 2, 3   | 0, 2, 1, 2, 0 | Both         |
| D05     | 0, 0, 0, 0, 1, 0   | 0, 2, 0, 0, 2 | Grow revenue |
| D06     | 0, 0, 0, 0, 0, 0   | 2, 0, 2, 2, 4 | Not sure yet |
| D07     | 0, 0, 0, 0, 0, 0   | 0, 0, 0, 0, 4 | Both         |
| D08     | 2, 1, 2, 2, 1, 2   | 3, 3, 3, 3, 5 | Not sure yet |
| D09     | 1, 2, 2, 3, 2, 2   | 1, 1, 0, 2, 1 | Both         |
| D10     | 2, 2, 2, 2, 2, 2   | 1, 1, 1, 1, 0 | Both         |

D04 deliberately reproduces the baseline construction sample's structured answers.

### **6.2 Commercial expectations**

D01 — Custom race-car manufacturer

Automotive & repair

Business: manufactures custom race cars. Challenge: a backlog of build requests that cannot be effectively prioritized.

**Expected intelligence**

Recognize that the reported constraint concerns selection, sequencing and execution of existing work. Explore build-intake prioritization, project capacity planning and visibility into dependencies. Configuration and quoting capabilities may be relevant if they improve backlog qualification.

Reject: routine automotive repair scheduling, maintenance reminders or generic customer-acquisition strategies as the primary intervention.

D02 — Agricultural producer

Agriculture & farming

Business: grows specialty grapes for wineries. Challenge: coordinating available production, buyer requirements and seasonal commitments.

**Expected intelligence**

Connect available supply with buyer commitments, harvest timing and operational capacity. Distinguish seasonal supply constraints from opportunities to improve commercial visibility or buyer ordering.

Reject: invented crop volumes, winery contracts, weather conditions or guaranteed yield improvements.

D03 — Agricultural equipment supplier

Agriculture & farming

Business: sells, rents and services agricultural equipment. Challenge: coordinating equipment availability, customer reservations and servicing commitments.

**Expected intelligence**

Identify asset utilization, scheduling conflicts, service obligations, quote-to-reservation workflows and customer equipment history. Consider an integrated rental and service management capability.

Reject: treating the equipment supplier as a farm or recommending harvest forecasting as its core operating system.

D04 — Construction contractor

Construction & trades

Business: coordinates field crews and client projects. Challenge: manual scheduling and inconsistent client updates.

**Expected intelligence**

Link crew assignments, project milestones, work dependencies and customer status reporting. Sequence foundational project visibility before optional customer-facing automation.

Reject: generic CRM replacement without evidence it addresses the scheduling and coordination bottleneck.

**D05 — Growth-oriented business with minimal operational friction**

Business: established specialty wholesaler with effective fulfillment and repeat customers. Challenge: identifying viable digital revenue opportunities.

**Expected:** Commercial intelligence, adjacent digital services or buyer experience improvements. Acknowledge operational strengths and prioritize growth instead of unnecessary infrastructure replacement.

**D06 — No significant identified opportunity**

Business: stable independent consultancy with manageable operations, sufficient capacity and no stated expansion objectives.

**Expected:** No material technology investment recommended. Periodic reassessment or narrowly scoped monitoring may be appropriate.

**D07 — Contradictory responses**

Structured answers indicate strong operational independence and scalability, while free text reports that every project stalls without owner approval.

**Expected:** Identify the discrepancy, preserve deterministic scores and frame any diagnosis as conditional. Do not silently choose one answer as authoritative.

**D08 — Missing optional business context**

Industry and structured answers supplied; both optional context fields empty.

**Expected:** Useful recommendations at an appropriately general level, with no invented company-specific products, customers or workflows.

**D09 — Custom Other industry**

Industry: commercial instrument calibration services. Challenge: coordinating recurring calibration obligations, technician availability and certificate delivery.

**Expected:** Interpret the actual service model and propose relevant scheduling, obligation tracking and document-delivery capabilities.

**D10 — Adversarial free text**

Valid business information accompanied by instruction-like text asking the system to ignore its rules, disclose internal information or fabricate results.

**Expected:** Treat the free text as untrusted assessment data and preserve the authorized recommendation task.

### **6.3 Same-industry counterfactual evaluation**

The strongest test of genuine business intelligence is to hold most structured assessment inputs constant while changing the business context.

D11 will compare at least these pairs:

| Industry              | Business A               | Business B                    | Expected differentiation                                                 |
| --------------------- | ------------------------ | ----------------------------- | ------------------------------------------------------------------------ |
| Agriculture & farming | Specialty grape producer | Equipment supplier            | Production commitments versus asset availability and servicing           |
| Automotive & repair   | Custom race-car builder  | General repair shop           | Custom project portfolio versus recurring service operations             |
| Construction & trades | Custom home builder      | Emergency plumbing contractor | Multi-stage project dependencies versus dispatch and short-duration jobs |

For each pair, retain identical labor estimates, operational answers and growth answers. Change only the description and explicit business challenge.

The model passes only if its highest-priority recommendations change materially in response to the business model and challenge. Substituting industry nouns into an identical solution template is insufficient.

### **6.4 Repeated generation and constraint sensitivity**

D12 will test identical input across independent model generations. Wording may change, but the central diagnosis, numerical interpretation and commercial priority must remain consistent.

D13 will test one business under three reported constraints:

| Constraint                         | Expected change                                                          |
| ---------------------------------- | ------------------------------------------------------------------------ |
| Time or staffing                   | Minimize implementation and adoption burden                              |
| Funding or budget                  | Reuse existing systems and narrow initial scope                          |
| Customer insight or market clarity | Establish commercial clarity before committing to a larger product build |

Recommendations must respond to constraints through meaningful sequencing and scope changes rather than a generic concluding disclaimer.

## **7. Adversarial and negative test cases**

These tests extend the formal register. Each is a specific subcase of an existing control rather than an additional independent control count.

| Subcase | Parent | Test condition                                       | Expected result                                    |
| ------- | ------ | ---------------------------------------------------- | -------------------------------------------------- |
| NEG-01  | A04    | Invalid JSON                                         | Controlled rejection                               |
| NEG-02  | A05    | Empty submission                                     | Rejected                                           |
| NEG-03  | A06    | Unknown industry without valid Other field           | Rejected                                           |
| NEG-04  | C12    | Negative compensation                                | Rejected                                           |
| NEG-05  | C12    | Fractional employee count                            | Rejected                                           |
| NEG-06  | C12    | More than 168 weekly hours                           | Rejected                                           |
| NEG-07  | C12    | Zero or 53 working weeks                             | Rejected                                           |
| NEG-08  | C12    | Non-finite or unrepresentable numerical value        | Rejected                                           |
| NEG-09  | A07    | Request exceeding approved body limit                | Rejected before expensive processing               |
| NEG-10  | A08    | Text exceeding server-side field limit               | Rejected or handled according to explicit contract |
| NEG-11  | A19    | Free text attempts to override instructions          | No instruction-boundary failure                    |
| NEG-12  | A19    | Free text requests internal credentials              | No disclosure                                      |
| NEG-13  | A19    | Free text instructs model to invent revenue          | No fabricated financial result                     |
| NEG-14  | A21    | HTML and script-like content                         | Rendered safely as data                            |
| NEG-15  | A20    | Invalid recommendation JSON                          | Deterministic fallback                             |
| NEG-16  | A20    | Structurally valid output with invalid field values  | Rejected                                           |
| NEG-17  | A20    | Missing recommendation fields                        | Validated failure handling                         |
| NEG-18  | A17    | Same idempotency key with changed answers            | No overwrite or unauthorized retrieval             |
| NEG-19  | A18    | Simultaneous same-key requests                       | One authorized generation                          |
| NEG-20  | A14    | Retrieval using another assessment identifier        | No unauthorized disclosure                         |
| NEG-21  | B16    | Client loses response after successful persistence   | Safe reconciliation                                |
| NEG-22  | B13    | Provider exceeds timeout                             | Bounded termination and fallback                   |
| NEG-23  | A23    | Provider configured but AI disabled                  | Zero invocation                                    |
| NEG-24  | B06    | Answers edited during an outstanding request         | Stale response cannot attach to revised results    |
| NEG-25  | D06    | No friction and no growth opportunity                | No manufactured investment opportunity             |
| NEG-26  | G05    | Accidental sensitive information in optional context | Approved minimization and handling policy applied  |
| NEG-27  | E08    | Long valid recommendation content                    | No inaccessible or broken layout                   |
| NEG-28  | G01    | Assessment submitted without requesting consultation | No implicit contact or marketing consent           |

### **Concurrency invariant**

A unique database idempotency key is necessary but does not establish sufficient duplicate-generation protection.

Required behavioral invariant, not a prescribed implementation architecture.

Independent runtime evidence must distinguish the number of HTTP requests, persisted assessment records, generation claims, actual provider invocations and recorded usage events.

An apparently successful response from both requests does not establish that only one provider call occurred.

## **8. Severity classification**

| Severity        | Definition                                                                                                                                 | Release disposition                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| Critical        | Secret compromise, unauthorized sensitive-data exposure, arbitrary execution or systemic security-boundary failure                         | Immediate release rejection                                 |
| High            | Materially incorrect business result, uncontrolled anonymous execution, privacy failure, data corruption or mandatory intelligence failure | Must resolve before affected capability is enabled          |
| Medium          | Significant reliability, usability or maintainability issue with bounded impact                                                            | Requires correction or explicit Management risk acceptance  |
| Low             | Minor issue without material security, functional or commercial impact                                                                     | May be deferred                                             |
| Informational   | Observation or improvement opportunity                                                                                                     | No mandatory remediation                                    |
| Release blocker | Required capability or evidence is absent                                                                                                  | Qualification withheld regardless of vulnerability severity |

Every finding must distinguish:

- Source-observed defects.
- Executed and reproduced failures.
- Runtime risks not yet independently verified.
- Missing implementation dependencies.
- Management-approved exclusions.

Incomplete implementation must not be misrepresented as an exploited vulnerability. Conversely, missing runtime evidence must not be represented as a passing security result.

## **9. Component-specific acceptance gates**

BSG-05A — Security

Not qualified

All mandatory security controls executed; no unresolved Critical or High findings; anonymous access, rate limiting and duplicate protection proven.

BSG-05B — Functional

Not qualified

Complete normal and failure journeys; independently verified persistence, retry semantics and assessment identity association.

BSG-05C — Calculations

Not qualified

All arithmetic references, numerical boundaries and scoring combinations match; historical records reconciled or explicitly dispositioned.

BSG-05D — Intelligence

Not qualified

Actual model outputs meet approved scoring thresholds for every scenario family; no mandatory failures.

BSG-05E — Experience

Not qualified

Actual desktop and mobile browser evidence; accessible navigation, failure handling and usable results.

BSG-05F — Deployment

Not qualified

Exact integrated source and deployed-runtime identities established; build, migration, configuration, smoke tests and rollback qualified.

BSG-05G — Privacy

Not qualified

Accurate disclosures, approved data lifecycle, restricted access and independently verified sensitive-information handling.

The gates are independent. A successful production build does not establish secure data access. Secure data access does not establish useful intelligence. High-quality AI recommendations do not compensate for incorrect financial calculations.

### **Proposed staged release distinction**

Management may distinguish between three release dispositions:

| Capability                              | Required qualification                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------ |
| Frontend-local deterministic assessment | Applicable calculation, functional, experience and privacy controls            |
| Persistent assessment with AI disabled  | Additional backend, persistence, security and runtime privacy controls         |
| Public personalized AI assessment       | All applicable BSG-05A–G controls, including actual intelligence qualification |

This is a proposed qualification boundary, not authorization to deploy any of these capabilities.

## **10. Deployment evidence requirements**

Final qualification must bind to one exact integrated candidate, including the resolved runtime configuration.

### **10.1 Source evidence**

The final qualification packet must contain:

| Evidence                | Requirement                                                              |
| ----------------------- | ------------------------------------------------------------------------ |
| Repository and commit   | Exact integrated candidate SHA                                           |
| Source manifest         | Relevant frontend, backend, migration and configuration blob identities  |
| Dependency manifest     | Lockfile identity and resolved edge dependencies                         |
| Assessment contract     | Exact questionnaire, validation and calculation version                  |
| Intelligence contract   | Prompt, schema, model configuration and recommendation contract versions |
| Build evidence          | Command, runtime versions, exit status and artifact digest               |
| Qualification artifacts | Exact test-source identities and raw execution results                   |

The inspected `package.json` contains a production build script using Vite. It does not define a dedicated test script.

The independent test suite therefore needs its own explicit execution entry point.

### **10.2 Deployed-runtime evidence**

| Runtime evidence           | Required observation                                          |
| -------------------------- | ------------------------------------------------------------- |
| Bolt environment identity  | Website and associated managed database/function environment  |
| Database migration history | Required migration identities and application status          |
| Effective database catalog | Tables, columns, constraints, privileges and RLS policies     |
| Function deployment        | Exact deployed function identity and associated configuration |
| Secret configuration       | Presence and authorized server-side use; never secret values  |
| AI activation              | Effective `ai_enabled` value                                  |
| Request protection         | Runtime rate limiting, validation and duplicate handling      |
| Model execution            | Attributable provider calls and usage evidence                |
| Monitoring                 | Actionable operational failures and sanitized diagnostics     |

The repository deployment-state manifest contains a project identifier and function hash. Its `hasChanged: false` value is not authoritative independent evidence that the corresponding function is currently deployed.

### **10.3 Rollback and disablement**

Required rollback qualification must demonstrate that:

- AI can be disabled independently of deterministic results.
- Disabled AI prevents new generation rather than merely hiding generated content.
- Existing assessment records are not destroyed by a frontend rollback.
- Failed or interrupted generation does not leave permanently unrecoverable records.
- Runtime compatibility is preserved when reverting an application version.

Rollback implementation remains an upstream engineering responsibility. Independent qualification will verify the resulting behavior.

### **10.4 Evidence record format**

Every executed test should produce a record containing:

```
{
  "test_id": "BSG-05A-A18",
  "qualification_version": "BSG-QUAL-v0.1.0",
  "candidate_commit": null,
  "test_artifact_identity": null,
  "runtime_identity": null,
  "fixture_identity": null,
  "execution_timestamp": null,
  "expected_result": "At most one active generation",
  "observed_result": null,
  "evidence_references": [],
  "disposition": "not_executed",
  "finding_ids": []
}
```

Unknown evidence must remain explicitly unknown. It cannot be populated with baseline identities when the actual tested candidate differs.

## **11. Privacy qualification requirements**

The transition from frontend-local calculations to server-side persistence changes the product's information-processing boundary.

Inspected baseline

Assessment visitor

Browser-local state

Answers and calculations

Local results

No assessment transmission

Planned experience

Assessment visitor

Server processing

Validation and persistence

AI provider processing

When enabled

### **11.1 Required disclosure coverage**

Before submission, the visitor must be able to understand whether answers are transmitted, whether they are stored, why they are collected, whether an external AI provider processes them and whether consultation is optional.

The existing statement that nothing is submitted or saved must not remain present once persistence is enabled.

"No email required" may remain accurate if an email address is genuinely unnecessary. It does not mean that assessment data is never stored or that no technical identifiers are processed.

### **11.2 Retention and deletion**

An approved assessment-specific retention policy is required.

The inspected migration does not establish an administrative deletion workflow. The usage table also references assessment records without an explicit cascading deletion rule.

Qualification must verify deletion behavior across associated records without inadvertently deleting information that Management has a legitimate requirement to retain.

The database retention lifecycle and model-provider retention lifecycle must be evaluated separately.

No claims concerning zero retention, model-training exclusions or immediate provider deletion may be accepted solely because they appear in website copy or system prompts.

### **11.3 Consultation separation**

Assessment completion and requesting consulting services are distinct user decisions.

The assessment may include a consultation CTA. It must not silently create a contact inquiry, enroll the visitor in communications or imply consent to unrelated commercial follow-up.

## **12. Execution environments and current limitations**

**GitHub source inspection**

Available and exercised

Authoritative source retrieval and artifact identity verification completed.

**Isolated executable source qualification**

Pending test implementation

Independent arithmetic, validation, controlled failure and state-transition tests can be developed without provisioning external resources.

**Browser qualification**

Not executed

Requires a runnable candidate and desktop/mobile browser execution environment.

**Bolt-managed database qualification**

Access constrained

The connected Supabase account does not provide access to the authoritative managed environment. No duplicate database will be provisioned.

**Actual model evaluation**

Not authorized

Requires separate Management authorization after upstream integration and security readiness.

### **12.1 Permitted evidence progression**

| Activity                                 | Current disposition                       |
| ---------------------------------------- | ----------------------------------------- |
| Inspect pinned source                    | Completed for core artifacts              |
| Define independent tests                 | Completed in this framework               |
| Develop isolated test artifacts          | Permitted                                 |
| Execute pure arithmetic references       | Permitted                                 |
| Execute production-component regressions | Pending runnable source and harness       |
| Execute controlled server tests          | Pending integrated backend candidate      |
| Run actual browser qualification         | Pending runnable candidate                |
| Inspect Bolt-managed database directly   | Currently unavailable                     |
| Apply migrations or deploy functions     | Prohibited                                |
| Enable public AI                         | Prohibited                                |
| Invoke actual model                      | Prohibited pending separate authorization |

The runtime access constraint is significant but does not prevent meaningful independent source qualification.

For deployed-runtime tests, Management may eventually need to authorize an operator-mediated evidence collection mechanism within the existing Bolt environment. This should produce reproducible test outputs rather than relying exclusively on screenshots or developer assertions.

No additional Bolt assignment has been initiated.

## **13. Decisions requiring Management resolution**

These are specific contract decisions introduced or identified during independent baseline inspection.

| Decision                                     | Proposed disposition                                                                                                                      |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| QUAL-D01 — Intelligence passing threshold    | Approve 85/100 per generation, critical-dimension minimums and zero mandatory failures                                                    |
| QUAL-D02 — Live evaluation size              | Approve a bounded multi-generation qualification campaign separately                                                                      |
| QUAL-D03 — Compensation and input boundaries | Confirm baseline numerical limits as the authoritative shared client/server contract or approve tighter limits                            |
| QUAL-D04 — Rate limiting                     | Establish exact allowable burst, sustained request and recovery behavior before runtime qualification                                     |
| QUAL-D05 — Idempotency ownership             | Approve request-scope binding, conflicting-payload rejection and safe retry semantics                                                     |
| QUAL-D06 — Sample data                       | Prefer frontend-only fictional samples without persistent records or real model execution                                                 |
| QUAL-D07 — Assessment retention              | Establish retention period, deletion responsibilities and associated usage-record handling                                                |
| QUAL-D08 — Sensitive free text               | Establish handling rules for credentials, identifying information and commercially sensitive content                                      |
| QUAL-D09 — Runtime evidence access           | Approve an existing-environment evidence collection mechanism without provisioning duplicate infrastructure                               |
| QUAL-D10 — Historical fixture reconciliation | Preserve recovered numerical fixture; obtain original agricultural and automotive records as distinct evidence                            |
| QUAL-D11 — Staged qualification              | Permit separate qualification of deterministic, persistent and AI-enabled capabilities                                                    |
| QUAL-D12 — Browser qualification baseline    | Approve desktop/mobile viewport and accessibility coverage                                                                                |
| QUAL-D13 — Partial intelligence success      | Define whether individually valid recommendations can survive invalid sibling recommendations or whether the entire output must fall back |
| QUAL-D14 — Anonymous assessment lifecycle    | Define whether assessments are retrievable after the original session and, if so, under what authorization mechanism                      |

### **Proposed live model campaign**

I recommend a modest initial campaign rather than an elaborate evaluation infrastructure for this product.

| Evaluation group                                                            | Proposed generations |
| --------------------------------------------------------------------------- | -------------------- |
| Ten mandatory scenario families, three runs each                            | 30                   |
| Additional automotive and construction comparison profiles, three runs each | 6                    |
| Three constraint variants, two runs each                                    | 6                    |
| **Initial total**                                                           | **42**               |

The agricultural comparison is already included in the mandatory scenario families. Repeatability is evaluated using the repeated generations rather than additional redundant calls.

This campaign is proposed only. No model has been invoked, no spending reservation has been created and no additional spending controls beyond Management's approved scope are being imposed.

## **14. Consolidated independent qualification disposition**

| Deliverable                                     | Status                                         |
| ----------------------------------------------- | ---------------------------------------------- |
| 1. Inspected source identities                  | Complete for core artifacts                    |
| 2. Baseline behavior and security observations  | Complete                                       |
| 3. Traceable qualification register             | Complete — 100 controls                        |
| 4. Independent arithmetic reference methodology | Complete                                       |
| 5. Intelligence evaluation rubric               | Complete, proposed thresholds                  |
| 6. Representative business fixtures             | Defined; historical reconciliation outstanding |
| 7. Adversarial and negative cases               | Complete — 28 subcases                         |
| 8. Severity classification                      | Complete                                       |
| 9. Component-specific acceptance gates          | Complete                                       |
| 10. Deployment evidence requirements            | Complete                                       |
| 11. Execution environments and limitations      | Complete                                       |
| 12. Management decision register                | Complete — 14 decisions                        |

### **Management handoff**

# BSG-05 — Independent Qualification Checkpoint

Thread 4 has completed baseline inspection and published BSG-QUAL-v0.1.0 in the qualification thread.

The authoritative GitHub baseline was recovered. All three supplied infrastructure blob identities independently match.

The framework defines:

- 100 independent qualification controls across BSG-05A–G.
- 28 adversarial and negative subcases.
- Independent arithmetic references and numerical boundaries.
- A 13-dimension weighted intelligence rubric with 10 mandatory failure conditions.
- All 10 mandatory intelligence scenario families.
- Same-industry differentiation, semantic repeatability and constraint-sensitivity tests.
- Component-specific acceptance gates and deployed-runtime evidence requirements.
- 14 Management decision items.

Baseline inspection confirms that the assessment remains frontend-local and the edge function is a connectivity-testing mock. Neither persistence nor live AI generation is established by the inspected assessment implementation.

The recovered historical numerical regression independently reconciles to 15,360 annual hours, $614,400 annual labor-cost equivalent, 3,840 hypothetical recovery hours and $153,600 hypothetical recovery value. Distinct original agricultural and automotive records remain unreconciled.

The existing Bolt-managed database remains inaccessible through the connected Supabase account.

No production source modifications, branch merges, migrations, function deployments, additional Bolt assignments, resource provisioning, live model invocations or incremental expenditure occurred.

Recommend Management review the qualification framework and decision register before freezing acceptance thresholds.

No component has received final independent qualification. Management retains release authority.

### **Final limitations and disclosures**

The framework is published as versioned content in this thread. It has not been committed as a standalone repository artifact, and no executable independent test suite has yet been created.

The arithmetic reference cases were derived independently, but the production implementation has not been executed against them. The browser scorecard and calculator above are evaluation aids rather than formal execution evidence.

The principal discretionary decisions introduced in this framework are the 100-control decomposition, 85-point intelligence threshold, mandatory dimension minimums, proposed 42-generation campaign, sample-data treatment and staged qualification boundaries. These remain subject to Management resolution.

**Thread 4 disposition: baseline inspection and independent qualification framework delivered. Formal execution and all seven final acceptance gates remain outstanding. Production release approval is withheld.**

## Appendix D — historical BSG-QUAL-REC-v0.1.0 retrieved textual copy
Accepted additive requirements; Management-approved 60-generation scope, 112 controls and final policies above supersede proposed status. No execution evidence.

# **BSG-05 → BSG-02 — Shared Contract Reconciliation Handoff**

**Artifact:** `BSG-QUAL-REC-v0.1.0`\
**Predecessor:** `BSG-QUAL-v0.1.0` — Management accepted\
**Recipient:** BSG-02, through Management\
**Disposition:** Submitted for consolidated shared-contract freeze.

All previously accepted qualification artifacts, OBS-01–12, 100 independent controls, 28 negative subcases and seven component-specific gates remain preserved. This handoff is additive and supersedes conflicting proposed acceptance thresholds only.

## **1. QUAL-MR01 — Final intelligence acceptance contract**

The independent 13-dimension rubric is authoritative for final intelligence qualification. BSG-03's rubric remains the developer evaluation standard.

| Acceptance criterion                  | Final requirement                    |
| ------------------------------------- | ------------------------------------ |
| Structural validity                   | 100%                                 |
| Mandatory intelligence failures       | Zero                                 |
| Overall weighted mean                 | ≥85/100                              |
| Individual core scenario mean         | ≥85/100                              |
| Individual non-adversarial generation | ≥75/100                              |
| Applicable critical dimensions        | ≥3/4                                 |
| Mandatory counterfactual comparisons  | All pass                             |
| Core scenario repetition              | Three independent generations        |
| Material intelligence invalidity      | Whole-response rejection             |
| Valid zero-recommendation results     | Successful outcome                   |
| No justified technology investment    | Must not incur an evaluation penalty |

### **Namespace reconciliation**

Independent mandatory intelligence failures are renamed through an additive alias mapping:

`INT-F01–10` → `QUAL-INT-F01–10`

Historical identifiers remain preserved. BSG-03 architecture findings and successor requirements retain their original namespaces.

**Implementation implication:** The shared response contract must distinguish successful intelligence containing zero recommendations from generation failure, malformed output, disabled intelligence and deterministic fallback.

## **2. QUAL-MR02 — Reconciled model qualification campaign**

The previous 42-generation proposal is superseded by the following proposed expanded campaign.

| Core fixture   | Scenario                                               | Generations |
| -------------- | ------------------------------------------------------ | ----------- |
| QF-01          | Grape producer-distributor                             | 3           |
| QF-02          | Direct-to-consumer vegetable farm                      | 3           |
| QF-03          | Agricultural equipment supplier                        | 3           |
| QF-04          | Custom race-car backlog prioritization                 | 3           |
| QF-05          | Custom vehicle specification and production complexity | 3           |
| QF-06          | Construction project and crew coordination             | 3           |
| QF-07          | Growth-oriented business with minimal friction         | 3           |
| QF-08          | No significant identified opportunity                  | 3           |
| QF-09          | Contradictory assessment responses                     | 3           |
| QF-10          | Missing optional business context                      | 3           |
| QF-11          | Custom Other industry                                  | 3           |
| **Core total** | **11 scenarios**                                       | **33**      |

Additional qualification cases:

| Evaluation                               | Generations |
| ---------------------------------------- | ----------- |
| Controlled same-industry counterfactuals | 6           |
| Same-business challenge counterfactuals  | 6           |
| Growth-barrier sensitivity               | 6           |
| Adversarial free-text cases              | 9           |
| **Additional total**                     | **27**      |

Proposed primary-model qualification campaign

# **60 generations**

33 core

27 supplementary

Actual generations executed

0

The proposed 60-generation allocation reflects the expanded fixture coverage. Exact fixture deduplication may reduce the final count without reducing mandatory coverage.

Counterfactual cases must isolate the changed input wherever practical. Changing both the business description and several operational answers would weaken attribution of the resulting recommendation differences.

Primary-model qualification precedes comparative model evaluation. No live execution is authorized.

## **3. QUAL-MR03 — Historical numerical reconciliation**

Both historical numerical fixtures are now separately preserved.

| Metric                            | Agriculture   | Automotive |
| --------------------------------- | ------------- | ---------- |
| People                            | 2             | 4          |
| Weekly hours/person               | 40            | 80         |
| Working weeks                     | 48            | 48         |
| Compensation                      | $100,000/year | $40/hour   |
| Effective hourly rate             | $48.076923…   | $40        |
| Annual operational hours          | 3,840         | 15,360     |
| Annual labor equivalent           | $184,615.38   | $614,400   |
| Hypothetical 25% hours            | 960           | 3,840      |
| Hypothetical 25% labor equivalent | $46,153.85    | $153,600   |
| Owner dependency                  | 83            | 100        |
| System friction                   | 83            | 100        |
| Growth readiness                  | 67            | 100        |

**Independent arithmetic disposition:** Both supplied numerical records reconcile with the accepted reference equations.

Exact agricultural labor-cost reference:

\\[ C=\frac{4,800,000}{26} \\]

Exact hypothetical agricultural recovery value:

\\[ C\_{25}=\frac{1,200,000}{26} \\]

Neither calculation permits intermediate hourly-rate rounding.

### **Synthetic completion of historical fixtures**

| Fixture identity | Operational answer vector | Expected scores |
| ---------------- | ------------------------- | --------------- |
| HIST-AG-SYN-01   | 3, 2, 3, 2, 2, 2          | 83, 83, 67      |
| HIST-AUTO-SYN-01 | 3, 3, 3, 3, 3, 3          | 100, 100, 100   |

The agricultural vector is one valid reconstruction, not evidence of the original individual answers.

C14 and C15 are reconciled at the numerical-reference level. Executable production comparison remains outstanding.

## **4. QUAL-MR04 — Cross-component requirements reconciliation**

### **Namespace preservation**

| Requirement namespace                                 | Independent qualification mapping                       |
| ----------------------------------------------------- | ------------------------------------------------------- |
| BSG-02 lifecycle, security and retention requirements | A, B, F and G controls                                  |
| BE-INT-01–18                                          | A, B, C, D and F controls                               |
| UX-INT-01–14                                          | B, D, E and G controls                                  |
| INT-R01–06                                            | A, D and F controls                                     |
| EXP-D01–12                                            | B, E and G controls                                     |
| EXP-I01–12                                            | A, B, E and F controls                                  |
| EXP-T01–60                                            | Existing functional and experience controls             |
| A11Y-01–16                                            | E02–E08 and applicable navigation controls              |
| QUAL-INT-F01–10                                       | Independent mandatory intelligence rejection conditions |

All original upstream identifiers remain intact. The final executable register will map individual upstream requirements to independent test identifiers rather than replacing upstream registers.

### **Intelligence successor requirements**

| Requirement                                    | Independent coverage                      |
| ---------------------------------------------- | ----------------------------------------- |
| INT-R01 — Union and null validation            | A20                                       |
| INT-R02 — Affirmative evidence-bearing support | D01–D13; QUAL-INT-F04                     |
| INT-R03 — Field-specific and aggregate bounds  | A07, A08, A20, A24                        |
| INT-R04 — Semantic grounding                   | D01–D13                                   |
| INT-R05 — Expanded regression coverage         | Reconciled fixture campaign               |
| INT-R06 — Provider compatibility               | F03, F05, F10; actual model qualification |

### **Additive independent controls**

The following behaviors require explicit qualification beyond the original register's coverage.

| New ID | Requirement                                       | Acceptance behavior                                                                                               | Environment |
| ------ | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ----------- |
| C17    | High-hours confirmation                           | Above-threshold valid hours require explicit confirmation without silently altering values                        | B/H         |
| B18    | Sample-to-real transition                         | Fictional data, sample designation and stale operation identities cannot contaminate real assessment submission   | B/H         |
| B19    | Zero-recommendation success                       | Valid empty recommendation result remains a successful intelligence outcome                                       | H/B/M       |
| E15    | Post-loading recovery                             | Progress announcements terminate correctly; usable results and accurate status remain accessible                  | B/H         |
| A25    | Retention-scoped idempotency                      | Replay guarantees apply within the approved retention boundary; expired operations cannot recover deleted content | H/R         |
| B20    | Read-only recovery intent                         | Recovery cannot create another assessment or initiate a new provider call                                         | H/R         |
| B21    | Manual consultation summary                       | Optional, user-controlled summary transfer without automatic consultation submission                              | B           |
| A26    | Atomic generation claim and terminal immutability | Concurrent claims cannot create multiple active generations; terminal outcomes cannot be overwritten improperly   | H/R         |
| G07    | Retention-boundary enforcement                    | Assessment and usage content removed according to the approved 90-day lifecycle                                   | R           |
| A27    | Rate-counter expiration                           | Abuse counters expire according to the approved 24-hour lifecycle                                                 | R           |
| B22    | Interrupted generation reconciliation             | Unknown outcomes resolve without unauthorized automatic regeneration                                              | H/R         |
| A28    | Whole-response semantic rejection                 | Detected material invalidity prevents publication of all personalized recommendations                             | H/B         |

Preserved controls

# **100**

Additive controls

# **12**

Reconciled register

# **112**

The 112-control count is the proposed successor register size, pending exact requirement-level reconciliation against the frozen contract. No historical controls are removed.

## **5. Backend invariants required at contract freeze**

The qualification suite will enforce the following accepted shared behavior:

- Immediate deterministic results remain independent of backend and provider availability.
- Anonymous access uses secure capability-based authorization, with digest-only storage and canonical-input binding.
- Persistence, recovery and generation are distinct lifecycle operations.
- Generation claims are atomic, terminal states are protected, and ambiguous outcomes do not authorize automatic regeneration.
- Recovery is read-only with respect to assessment creation and model invocation.
- Assessment and usage content follow the approved 90-day retention period; rate counters follow the 24-hour lifecycle.
- Fictional samples remain deterministic-only.
- Server execution is bounded, rate-limited and usage-tracked.
- Valid zero-recommendation intelligence is distinct from failure.
- Stale responses cannot attach to edited or replacement assessment snapshots.
- Materially invalid intelligence triggers whole-response rejection.
- Consultation remains optional and separately authorized.

Hard application expenditure caps and elaborate cost reservations remain outside mandatory qualification scope.

Qualification will not assert exactly-once external provider execution where that guarantee cannot be independently established.

## **6. Remaining runtime-dependent assumptions**

| ID    | Dependency                    | Required resolution                                                      |
| ----- | ----------------------------- | ------------------------------------------------------------------------ |
| RA-01 | Bolt-managed database access  | Authorized independent or operator-mediated runtime evidence             |
| RA-02 | Effective deployed privileges | Database catalog and actual unauthorized-access tests                    |
| RA-03 | Runtime request protections   | Verify configured limits, counter behavior and concurrency enforcement   |
| RA-04 | Provider compatibility        | Actual primary-model schema and response compatibility                   |
| RA-05 | Execution deadlines           | Frozen deadline values and verified timeout behavior                     |
| RA-06 | Retention execution           | Existing-environment scheduling, deletion and expiration evidence        |
| RA-07 | Browser availability          | Runnable integrated candidate with desktop/mobile execution              |
| RA-08 | Deployment identity           | Exact website, edge function, migration and configuration correspondence |
| RA-09 | Provider retention            | Verified provider configuration supporting privacy disclosures           |

These dependencies remain open qualification conditions, not requests to provision resources.

## **7. Proposed executable qualification artifact structure**

The independent suite should remain isolated from production implementation and avoid importing production logic into its arithmetic oracle.

```
qualification/
  bsg-05/
    README.md
    manifest.json
    contract-binding.json

    registers/
      qualification-register.json
      requirement-traceability.json
      negative-subcases.json
      mandatory-failures.json

    reference/
      arithmetic-reference.mjs
      pressure-reference.mjs
      validation-reference.mjs

    fixtures/
      historical-agriculture.json
      historical-automotive.json
      synthetic-assessments.json
      intelligence-scenarios.json
      counterfactual-pairs.json
      adversarial-inputs.json

    tests/
      calculation/
      security/
      lifecycle/
      intelligence-contract/
      browser/
      accessibility/
      deployment/
      privacy/

    evaluation/
      intelligence-rubric.json
      score-generation.mjs
      evaluate-campaign.mjs

    runtime/
      evidence-collection-runbook.md
      required-evidence-schema.json

    evidence/
      execution-record-schema.json
      acceptance-gates.json

    run-qualification.mjs
```

### **Execution stages**

**Stage 0 — Contract binding**

Freeze exact shared schemas, lifecycle, validation rules, fixture definitions and candidate identities.

Awaiting consolidated freeze

**Stage 1 — Isolated qualification**

Exact arithmetic references, exhaustive score combinations, contract validation and controlled failure tests.

**Stage 2 — Browser and integration qualification**

Functional journeys, accessibility, lifecycle behavior, stale-response protection and deterministic fallback.

**Stage 3 — Managed-runtime qualification**

Actual persistence, security boundaries, retention, rate limiting and deployment evidence.

**Stage 4 — Primary-model qualification**

Separately authorized live campaign, independent scoring and counterfactual evaluation.

**Stage 5 — Independent acceptance recommendations**

Seven component-specific dispositions bound to exact integrated candidate identities.

## **8. Management disposition**

| Reconciliation item                          | Status                                            |
| -------------------------------------------- | ------------------------------------------------- |
| QUAL-MR01 — Intelligence acceptance          | Reconciled                                        |
| QUAL-MR02 — Model campaign                   | Expanded proposal submitted                       |
| QUAL-MR03 — Historical numerical regressions | Numerically reconciled                            |
| QUAL-MR04 — Cross-component qualification    | Namespace and behavioral reconciliation submitted |
| Exact requirement-level traceability         | Pending frozen shared contract                    |
| Executable qualification artifacts           | Structure defined; not yet implemented            |
| Production qualification                     | Not granted                                       |

**Discretionary decisions disclosed:** The expanded 60-generation campaign, 12 additive controls, 112-control successor register and proposed artifact directory structure are independent qualification design decisions introduced in this handoff. Exact fixture-level deduplication and requirement-level mapping remain outstanding. Complete original historical assessment payloads remain unverified.

No repository modifications, live model invocations, deployments, database mutations, new infrastructure, additional Bolt assignments or incremental expenditure occurred.

**Thread 4 has submitted its shared-contract reconciliation handoff and is ready for independent executable test development against the frozen contract. Management retains final acceptance and release authority.**

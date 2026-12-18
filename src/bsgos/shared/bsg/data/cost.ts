/** Simulated cost & efficiency data for June 2025 (month to date, as of DEMO_NOW). Keyed by project ids from projects.ts. */

export const MONTH_LABEL = 'June 1–12, 2025'

export const TOKEN_TOTALS = {
  input: 48_620_000,
  cachedInput: 21_340_000,
  output: 6_910_000,
  /** Last month same period, for deltas. */
  prevSpend: 1146.2,
}

/** Spend split by kind of work, per project. Sums are the project's actual spend. */
export type WorkKind = 'implementation' | 'corrections' | 'integration' | 'qualification'

export const WORK_KIND_LABEL: Record<WorkKind, string> = {
  implementation: 'Initial implementation',
  corrections: 'Corrections & retries',
  integration: 'Integration',
  qualification: 'Independent qualification',
}

export type ProjectCost = {
  projectId: string
  byKind: Record<WorkKind, number>
  /** Orchestrator's forecast of spend still to come, not yet incurred. */
  estRemaining: number
  acceptedAssignments: number
  failedAttemptSpend: number
  /** Spend incurred each day, Jun 1..12 (index 0 = Jun 1). */
  daily: number[]
}

export const PROJECT_COSTS: ProjectCost[] = [
  {
    projectId: 'synq',
    byKind: { implementation: 128.6, corrections: 21.3, integration: 18.9, qualification: 17.6 },
    estRemaining: 142.0,
    acceptedAssignments: 23,
    failedAttemptSpend: 14.8,
    daily: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 64.2, 122.2],
  },
  {
    projectId: 'thepmnow',
    byKind: { implementation: 196.4, corrections: 58.9, integration: 34.1, qualification: 52.35 },
    estRemaining: 61.5,
    acceptedAssignments: 31,
    failedAttemptSpend: 41.2,
    daily: [0, 0, 0, 0, 0, 0, 0, 0, 0, 72.4, 168.3, 101.05],
  },
  {
    projectId: 'adaptihire',
    byKind: { implementation: 31.4, corrections: 1.6, integration: 0, qualification: 5.2 },
    estRemaining: 384.0,
    acceptedAssignments: 4,
    failedAttemptSpend: 1.1,
    daily: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 38.2],
  },
  {
    projectId: 'barrelhopper',
    byKind: { implementation: 162.8, corrections: 18.4, integration: 27.3, qualification: 39.4 },
    estRemaining: 0,
    acceptedAssignments: 28,
    failedAttemptSpend: 9.6,
    daily: [0, 0, 0, 0, 0, 0, 0, 96.4, 151.5, 0, 0, 0],
  },
]

/** Spend by engineering workstream, all projects. */
export const WORKSTREAM_SPEND: { name: string; spend: number; accepted: number }[] = [
  { name: 'Frontend experience', spend: 214.6, accepted: 29 },
  { name: 'Backend services', spend: 168.2, accepted: 21 },
  { name: 'Independent evaluation', spend: 114.55, accepted: 14 },
  { name: 'AI intelligence', spend: 102.9, accepted: 9 },
  { name: 'Architecture', spend: 86.4, accepted: 6 },
  { name: 'Database & persistence', spend: 58.7, accepted: 11 },
  { name: 'Integrations', spend: 49.3, accepted: 8 },
  { name: 'Security', spend: 19.6, accepted: 4 },
]

/** Spend by model. Rates are list prices per 1M tokens (simulated). */
export const MODEL_SPEND: { model: string; tier: 'strong' | 'standard' | 'economy'; spend: number; calls: number; share: number }[] = [
  { model: 'gpt-4.1', tier: 'strong', spend: 426.25, calls: 1_284, share: 0 },
  { model: 'o4-mini (high)', tier: 'strong', spend: 196.3, calls: 642, share: 0 },
  { model: 'gpt-4.1-mini', tier: 'standard', spend: 152.7, calls: 4_916, share: 0 },
  { model: 'gpt-4.1-nano', tier: 'economy', spend: 34.4, calls: 9_372, share: 0 },
  { model: 'text-embedding-3-small', tier: 'economy', spend: 4.6, calls: 2_210, share: 0 },
]

/** Efficiency metrics, with a target where the standard defines one. */
export type EffMetric = {
  id: string
  label: string
  value: string
  hint: string
  /** ok = within target, warn = drifting. */
  tone?: 'ok' | 'warn'
}

export const EFFICIENCY: EffMetric[] = [
  { id: 'ctx', label: 'Avg. context per assignment', value: '18.4K tokens', hint: 'Target ≤ 24K · down 31% since dependency-aware retrieval', tone: 'ok' },
  { id: 'repeat', label: 'Repeated context consumption', value: '11.2%', hint: 'Target ≤ 10% · ThePMNow re-reads qualification history', tone: 'warn' },
  { id: 'dup', label: 'Duplicate code detected', value: '3 blocks', hint: '2 resolved by refactor · 1 open on AdaptiHire', tone: 'warn' },
  { id: 'caps', label: 'Reusable capabilities consumed', value: '19', hint: 'Across 4 projects · 8 distinct capabilities' },
  { id: 'avoided', label: 'Implementation effort avoided', value: '~142 eng-hours', hint: 'Estimated from capability registry', tone: 'ok' },
  { id: 'retry', label: 'Agent retry rate', value: '8.6%', hint: 'Target ≤ 12% · max 3 attempts enforced', tone: 'ok' },
  { id: 'interv', label: 'Human intervention frequency', value: '1 per 9.4 assignments', hint: '27 decisions across 86 accepted assignments' },
  { id: 'mgmt', label: 'Active human management time', value: '6h 40m', hint: 'Est. 38h saved vs. manual coordination' },
  { id: 'elapsed', label: 'Total elapsed build time', value: '109h 53m', hint: 'Avg. 33h 40m per completed build' },
]

/**
 * Per-project efficiency, month to date. Retry cost is ProjectCost.failedAttemptSpend;
 * spend figures come from PROJECT_COSTS, so nothing here repeats them.
 */
export type ProjectEfficiency = {
  projectId: string
  avgContextTokens: number
  /** Share of input tokens re-sent to a model after an earlier call already consumed them. */
  repeatedContextShare: number
  repeatedContextTokens: number
  /** Attempts beyond the first, across all assignments. */
  retries: number
  /** Assignments halted by the retry circuit breaker and escalated. */
  breakerTrips: number
  capabilitiesReused: number
  effortAvoidedHours: number
  duplicatesOpen: number
  interventions: number
  interventionMinutes: number
  /** Median time from approval request to decision. */
  medianDecisionMinutes: number
  elapsedMinutes: number
  /** Latest enforcement event per control id. */
  events: Partial<Record<ControlId, string>>
}

export type ControlId = 'budget' | 'context' | 'repeat' | 'retry' | 'reuse' | 'authority'

export type EnforcementMode = 'hard-block' | 'approval' | 'warning' | 'monitoring'

export const ENFORCEMENT_LABEL: Record<EnforcementMode, string> = {
  'hard-block': 'Hard block',
  approval: 'Approval required',
  warning: 'Warning',
  monitoring: 'Monitoring',
}

/** The software controls that constrain each efficiency figure. Enforced by the orchestrator, not by agent instructions. */
export const EFFICIENCY_CONTROLS: { id: ControlId; name: string; mechanism: string; mode: EnforcementMode; threshold: string; rules: string[] }[] = [
  { id: 'budget', name: 'Budget ledger hard stop', mechanism: 'Ledger check before every model call', mode: 'hard-block', threshold: 'Warn at 85% · pause dispatch at 95% of authorized budget', rules: ['BUD-001', 'BUD-002'] },
  { id: 'context', name: 'Context retrieval limit', mechanism: 'Context builder allow-list per assignment', mode: 'hard-block', threshold: '48K budget · +8K expansion needs approval · target avg ≤ 20K', rules: ['CTX-001', 'CTX-002'] },
  { id: 'repeat', name: 'Repeated context monitor', mechanism: 'Context meter across attempts', mode: 'monitoring', threshold: 'Summarise after 5 reloads · target ≤ 10% of input', rules: ['CTX-003'] },
  { id: 'retry', name: 'Retry circuit breaker', mechanism: 'Attempt counter and failure signature matcher', mode: 'hard-block', threshold: 'Max 3 attempts · same failure twice escalates', rules: ['CBR-001', 'CBR-002', 'EFF-001'] },
  { id: 'reuse', name: 'Capability reuse check', mechanism: 'Planning handoff cites a library search; AST duplicate scan', mode: 'hard-block', threshold: 'Match ≥ 0.8 must be reused or rejected with a reason', rules: ['REU-001', 'MOD-001'] },
  { id: 'authority', name: 'Human authority gates', mechanism: 'Decision classifier routes to Approval Inbox', mode: 'approval', threshold: 'Target ≤ 8 decisions per build · escalate after 4h', rules: ['AUTH-002', 'EFF-002'] },
]

export const PROJECT_EFFICIENCY: ProjectEfficiency[] = [
  {
    projectId: 'synq',
    avgContextTokens: 16_800,
    repeatedContextShare: 0.074,
    repeatedContextTokens: 1_420_000,
    retries: 6,
    breakerTrips: 1,
    capabilitiesReused: 6,
    effortAvoidedHours: 44,
    duplicatesOpen: 0,
    interventions: 5,
    interventionMinutes: 85,
    medianDecisionMinutes: 22,
    elapsedMinutes: 1638,
    events: {
      budget: 'Forecast $328 of $420 · within limit',
      context: 'ai-03 expanded +6K with justification · under the 8K approval threshold',
      retry: 'be-03 halted after 3 attempts on currency rounding contract · escalated Jun 12, 09:40',
      reuse: 'Auth & RBAC v2.3.1 and Document ingestion v1.8.0 pinned at planning',
      authority: 'Architecture approval answered in 18m',
    },
  },
  {
    projectId: 'thepmnow',
    avgContextTokens: 23_100,
    repeatedContextShare: 0.186,
    repeatedContextTokens: 3_900_000,
    retries: 14,
    breakerTrips: 2,
    capabilitiesReused: 5,
    effortAvoidedHours: 38,
    duplicatesOpen: 0,
    interventions: 11,
    interventionMinutes: 170,
    medianDecisionMinutes: 41,
    elapsedMinutes: 2750,
    events: {
      budget: 'Forecast $403 exceeds $380 limit · budget increase awaiting approval',
      context: '4 assignments over 24K · qualification history loaded by default',
      repeat: 'Warning raised Jun 11, 17:20 · prior evaluation results re-sent on each correction',
      retry: 'qa-02 and int-04 tripped breaker · corrective assignments bounded to 2 attempts',
      reuse: 'Workflow orchestration v1.4 reused · 1 duplicate refactored Jun 11',
      authority: '2 approvals escalated past 4h overnight',
    },
  },
  {
    projectId: 'adaptihire',
    avgContextTokens: 14_200,
    repeatedContextShare: 0.041,
    repeatedContextTokens: 220_000,
    retries: 1,
    breakerTrips: 0,
    capabilitiesReused: 3,
    effortAvoidedHours: 24,
    duplicatesOpen: 1,
    interventions: 4,
    interventionMinutes: 55,
    medianDecisionMinutes: 15,
    elapsedMinutes: 265,
    events: {
      budget: 'Forecast $422 of $520 · within limit',
      reuse: 'Plan proposed a new resume parser beside Document ingestion v1.8.0 · held for operator review',
      authority: 'Architecture decision pending: vector store selection',
    },
  },
  {
    projectId: 'barrelhopper',
    avgContextTokens: 18_900,
    repeatedContextShare: 0.082,
    repeatedContextTokens: 1_610_000,
    retries: 4,
    breakerTrips: 0,
    capabilitiesReused: 5,
    effortAvoidedHours: 36,
    duplicatesOpen: 0,
    interventions: 7,
    interventionMinutes: 90,
    medianDecisionMinutes: 26,
    elapsedMinutes: 1940,
    events: {
      budget: 'Closed at $247.90 of $300',
      retry: 'No breaker trips · 4 retries resolved on second attempt',
      authority: 'Production release authorized Jun 9, 18:05',
    },
  },
]

/** Cost per completed build, recent history. */
export const COMPLETED_BUILDS: { name: string; cost: number; hours: number }[] = [
  { name: 'BarrelHopper v1.0', cost: 247.9, hours: 32.3 },
  { name: 'Synq pilot (May)', cost: 312.4, hours: 41.1 },
  { name: 'ThePMNow alpha (May)', cost: 286.0, hours: 27.6 },
]

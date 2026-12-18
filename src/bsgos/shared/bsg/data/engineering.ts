/**
 * Engineering data for the command center, assignment detail and Product Manager screens.
 * Every figure here is simulated demonstration data.
 */
import type { WorkStatus } from '../ui/Status'

export type WorkstreamId = 'arch' | 'fe' | 'be' | 'db' | 'ai' | 'int' | 'sec' | 'qa'

export type Workstream = {
  id: WorkstreamId
  name: string
  role: string
  agent: string
  model: string
}

export const WORKSTREAMS: Workstream[] = [
  { id: 'arch', name: 'Architecture', role: 'Solution Architect', agent: 'architect-01', model: 'o3' },
  { id: 'fe', name: 'Frontend experience', role: 'Frontend Engineer', agent: 'frontend-02', model: 'gpt-4.1' },
  { id: 'be', name: 'Backend services', role: 'Backend Engineer', agent: 'backend-01', model: 'gpt-4.1' },
  { id: 'db', name: 'Database and persistence', role: 'Database Engineer', agent: 'database-01', model: 'o4-mini' },
  { id: 'ai', name: 'AI intelligence', role: 'AI Intelligence Engineer', agent: 'ai-eng-01', model: 'o3' },
  { id: 'int', name: 'Integrations', role: 'Integration Engineer', agent: 'integrator-01', model: 'gpt-4.1-mini' },
  { id: 'sec', name: 'Security', role: 'Security Engineer', agent: 'security-01', model: 'o3' },
  { id: 'qa', name: 'Independent evaluation', role: 'Independent Qualification Engineer', agent: 'qualifier-01', model: 'o4-mini' },
]

export const WS = Object.fromEntries(WORKSTREAMS.map((w) => [w.id, w])) as Record<WorkstreamId, Workstream>

export type Assignment = {
  id: string
  projectId: string
  ws: WorkstreamId
  title: string
  status: WorkStatus
  deps: string[]
  agent: string
  model: string
  branch: string
  commit?: { sha: string; message: string; at: string }
  tests?: { passed: number; failed: number; skipped: number }
  tokens: number
  costUsd: number
  budgetUsd: number
  attempts: number
  maxAttempts: number
  /** What the operator has to do, if anything. */
  action?: string
  /** One line on where it stands. */
  note?: string
  updatedAt: string
}

type Seed = [
  id: string,
  ws: WorkstreamId,
  title: string,
  status: WorkStatus,
  deps: string[],
  extra?: Partial<Assignment>,
]

const SHAS = ['a41f9c2', '7be03d1', 'c9e2a70', '18d4fb6', 'e07c5a3', '5f2d81b', '93ab6e4', 'd1c07f8', '2e8b4c9', 'f6a1d35', '4c7e2b0', 'b80f9a6']

function build(projectId: string, seeds: Seed[], base: string): Assignment[] {
  return seeds.map(([id, ws, title, status, deps, extra], i) => {
    const w = WS[ws]
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28)
    const done = status === 'accepted' || status === 'review'
    const started = status !== 'queued'
    const costUsd = started ? Math.round((3 + ((i * 37) % 11) * 1.3 + (done ? 2.4 : 0)) * 100) / 100 : 0
    const tests = started
      ? { passed: 8 + ((i * 7) % 23), failed: status === 'failed' ? 3 : 0, skipped: (i % 4 === 0 ? 1 : 0) }
      : undefined
    const at = new Date(new Date(base).getTime() + i * 47 * 60000).toISOString()
    return {
      id,
      projectId,
      ws,
      title,
      status,
      deps,
      agent: w.agent,
      model: w.model,
      branch: `${ws}/${id}-${slug}`,
      commit: started ? { sha: SHAS[i % SHAS.length], message: `${id}: ${title.toLowerCase()}`, at } : undefined,
      tests,
      tokens: started ? Math.round(costUsd * 41000) : 0,
      costUsd,
      budgetUsd: Math.max(8, Math.round(costUsd * 1.6 + 6)),
      attempts: started ? 1 : 0,
      maxAttempts: 3,
      updatedAt: at,
      ...extra,
    }
  })
}

const SYNQ = build(
  'synq',
  [
    ['ar-01', 'arch', 'Service boundaries and domain model', 'accepted', []],
    ['ar-02', 'arch', 'API contracts v1 (OpenAPI)', 'accepted', ['ar-01']],
    ['ar-03', 'arch', 'Ledger state machine contract', 'accepted', ['ar-01']],
    ['db-01', 'db', 'Core schema and RLS baseline', 'accepted', ['ar-01']],
    ['db-02', 'db', 'Trip and fare tables (migration 0004)', 'accepted', ['db-01', 'ar-02']],
    [
      'db-03',
      'db',
      'Ledger persistence and audit trail (migration 0005)',
      'blocked',
      ['db-01', 'ar-03'],
      {
        action: 'Authorize change to transactions.amount type',
        note: 'Migration alters a populated column in staging; requires database change approval.',
        tests: { passed: 14, failed: 0, skipped: 2 },
      },
    ],
    ['fe-01', 'fe', 'App shell and Magic Patterns design import', 'accepted', ['ar-01']],
    ['fe-02', 'fe', 'Trip planner flow', 'executing', ['fe-01', 'ar-02'], { note: 'Implementing date-range picker and fare comparison table.' }],
    [
      'fe-03',
      'fe',
      'Spend dashboard',
      'review',
      ['fe-01', 'be-02'],
      { note: 'Product Manager reviewing a design deviation on mobile.', action: 'Decide on design deviation (mobile table)' },
    ],
    ['fe-04', 'fe', 'Itinerary optimizer UI', 'queued', ['fe-01', 'be-03']],
    ['be-01', 'be', 'Auth and org tenancy (reused capability)', 'accepted', ['ar-02', 'db-01']],
    ['be-02', 'be', 'Expense ingestion service', 'accepted', ['ar-02', 'db-01', 'ai-01']],
    [
      'be-03',
      'be',
      'Itinerary optimizer API',
      'review',
      ['ar-02', 'db-02'],
      {
        action: 'Accept deliverable — 6 of 6 acceptance criteria evidenced',
        note: 'Deliverable submitted; deterministic tests and contract checks green.',
        tests: { passed: 42, failed: 0, skipped: 1 },
        costUsd: 11.84,
        tokens: 512300,
        budgetUsd: 16,
        attempts: 1,
        commit: { sha: 'c9e2a70', message: 'be-03: optimizer endpoints, fare cache, contract tests', at: '2025-06-12T10:52:00Z' },
      },
    ],
    ['be-04', 'be', 'Card reconciliation service', 'queued', ['be-02', 'int-02', 'db-03']],
    ['ai-01', 'ai', 'Receipt extraction pipeline', 'accepted', ['ar-02']],
    ['ai-02', 'ai', 'Fare optimization model routing', 'executing', ['ar-02', 'int-01'], { note: 'Calibrating scoring weights against 1,200 historical itineraries.' }],
    ['ai-03', 'ai', 'Recommendation ranking evaluation set', 'queued', ['be-03', 'ai-01']],
    ['int-01', 'int', 'Amadeus fare search adapter', 'accepted', ['ar-02']],
    [
      'int-02',
      'int',
      'Plaid transactions sync',
      'failed',
      ['ar-02', 'be-01'],
      {
        action: 'Repeated failure — decide on correction or escalation',
        note: 'Webhook signature verification failing in sandbox (attempt 2 of 3).',
        attempts: 2,
        tests: { passed: 17, failed: 3, skipped: 0 },
        costUsd: 9.12,
        tokens: 401800,
        budgetUsd: 12,
      },
    ],
    ['sec-01', 'sec', 'Threat model and authorization matrix', 'accepted', ['ar-02']],
    ['sec-02', 'sec', 'RLS policy verification', 'queued', ['db-03', 'sec-01']],
    ['qa-01', 'qa', 'Contract test harness', 'accepted', ['ar-02']],
    ['qa-02', 'qa', 'Acceptance suite: trip planning', 'queued', ['fe-02', 'be-03']],
    ['qa-03', 'qa', 'Security regression suite', 'queued', ['sec-02']],
  ],
  '2025-06-11T08:30:00Z',
)

const THEPMNOW = build(
  'thepmnow',
  [
    ['ar-01', 'arch', 'Signal ingestion architecture', 'accepted', []],
    ['db-01', 'db', 'Operational metrics schema', 'accepted', ['ar-01']],
    ['be-01', 'be', 'Signal aggregation service', 'accepted', ['ar-01', 'db-01']],
    ['ai-01', 'ai', 'Weekly risk summarizer', 'accepted', ['be-01']],
    ['fe-01', 'fe', 'Operations overview', 'accepted', ['be-01']],
    ['int-01', 'int', 'Jira and Linear connectors', 'accepted', ['ar-01']],
    ['sec-01', 'sec', 'Workspace isolation review', 'accepted', ['db-01']],
    [
      'qa-01',
      'qa',
      'Qualification: AI summary quality',
      'failed',
      ['ai-01', 'fe-01'],
      { action: 'Failed qualification — authorize corrective assignment', note: 'Hallucinated owner names in 4 of 60 summaries.', attempts: 1 },
    ],
    ['qa-02', 'qa', 'Qualification: regression', 'accepted', ['be-01', 'int-01']],
  ],
  '2025-06-10T14:00:00Z',
)

const ADAPTIHIRE = build(
  'adaptihire',
  [
    ['ar-01', 'arch', 'Candidate pipeline domain model', 'accepted', []],
    [
      'ar-02',
      'arch',
      'Résumé parsing: reuse vs new service',
      'review',
      ['ar-01'],
      { action: 'Architecture decision required', note: 'Recommends Document ingestion v2.3 over a new parser.' },
    ],
    ['ar-03', 'arch', 'API contracts v1', 'executing', ['ar-01']],
    ['db-01', 'db', 'Candidate and role schema', 'queued', ['ar-02']],
    ['be-01', 'be', 'Scoring service', 'queued', ['ar-03', 'db-01']],
    ['fe-01', 'fe', 'Recruiter workspace shell', 'queued', ['ar-03']],
    ['ai-01', 'ai', 'Skills extraction', 'queued', ['ar-02']],
    ['sec-01', 'sec', 'PII handling and retention', 'queued', ['ar-02']],
  ],
  '2025-06-12T07:20:00Z',
)

const BARRELHOPPER = build(
  'barrelhopper',
  [
    ['ar-01', 'arch', 'Venue and menu domain model', 'accepted', []],
    ['db-01', 'db', 'Catalog schema', 'accepted', ['ar-01']],
    ['be-01', 'be', 'Catalog service', 'accepted', ['db-01']],
    ['ai-01', 'ai', 'Taste profile recommendations', 'accepted', ['be-01']],
    ['fe-01', 'fe', 'Discovery and detail pages', 'accepted', ['be-01']],
    ['int-01', 'int', 'Untappd import', 'accepted', ['ar-01']],
    ['sec-01', 'sec', 'Age gate and consent', 'accepted', ['fe-01']],
    ['qa-01', 'qa', 'Full qualification', 'accepted', ['ai-01', 'fe-01', 'sec-01']],
  ],
  '2025-06-08T10:20:00Z',
)

export const ASSIGNMENTS: Assignment[] = [...SYNQ, ...THEPMNOW, ...ADAPTIHIRE, ...BARRELHOPPER]

/* ── Assignment detail ─────────────────────────────────────────────── */

export type TimelineKind = 'action' | 'decision' | 'evidence' | 'outcome' | 'operator' | 'system'

export type AssignmentDetail = {
  objective: string
  scope: string[]
  restrictions: string[]
  acceptance: { text: string; met: boolean | null; evidence?: string }[]
  paths: string[]
  files: { path: string; role: 'owned' | 'read' | 'contract'; lines: number }[]
  contracts: { id: string; name: string; version: string }[]
  capabilities: { name: string; version: string; used: boolean }[]
  evals: { suite: string; passed: number; failed: number; skipped: number; evaluator: string; kind: 'deterministic' | 'ai' }[]
  outputs: { kind: string; label: string; ref: string }[]
  attemptsLog: { n: number; at: string; outcome: string; costUsd: number }[]
  timeline: { at: string; kind: TimelineKind; text: string; detail?: string }[]
}

const RICH: Record<string, AssignmentDetail> = {
  'synq/be-03': {
    objective:
      'Expose the itinerary optimizer as a versioned REST service that ranks candidate itineraries by total trip cost, card rewards and schedule fit, per contract itinerary-api v1.2.',
    scope: [
      'POST /v1/itineraries/optimize and GET /v1/itineraries/:id',
      'Fare result caching with a 15-minute TTL',
      'Deterministic scoring of fare + rewards; AI used only for tie-break explanations',
    ],
    restrictions: [
      'No changes outside authorized paths',
      'No schema changes — use tables from migration 0004 only',
      'Must not call Amadeus directly; use the int-01 adapter',
    ],
    acceptance: [
      { text: 'Endpoints conform to itinerary-api v1.2 (contract tests)', met: true, evidence: '18/18 contract assertions' },
      { text: 'p95 latency under 800 ms for 20 candidates', met: true, evidence: 'Load run: p95 612 ms' },
      { text: 'Scoring is deterministic for identical inputs', met: true, evidence: 'Property test, 500 seeds' },
      { text: 'Rewards logic reuses Card Rewards Rules v1.4', met: true, evidence: 'Import of @bsg/rewards-rules@1.4.0' },
      { text: 'Authorization enforced per org tenancy', met: true, evidence: 'authz matrix rows 12–15' },
      { text: 'Unit coverage ≥ 85% on scoring module', met: true, evidence: '91.4%' },
    ],
    paths: ['services/itinerary/**', 'packages/contracts/itinerary/**', 'tests/itinerary/**'],
    files: [
      { path: 'services/itinerary/src/optimize.ts', role: 'owned', lines: 214 },
      { path: 'services/itinerary/src/score.ts', role: 'owned', lines: 168 },
      { path: 'services/itinerary/src/cache.ts', role: 'owned', lines: 61 },
      { path: 'services/itinerary/src/routes.ts', role: 'owned', lines: 92 },
      { path: 'packages/adapters/amadeus/index.ts', role: 'read', lines: 140 },
      { path: 'packages/contracts/itinerary/v1.2.yaml', role: 'contract', lines: 312 },
    ],
    contracts: [
      { id: 'itinerary-api', name: 'Itinerary API', version: 'v1.2' },
      { id: 'fare-adapter', name: 'Fare search adapter', version: 'v1.0' },
      { id: 'tenancy', name: 'Org tenancy & authz', version: 'v1.1' },
    ],
    capabilities: [
      { name: 'Card Rewards Rules', version: '1.4.0', used: true },
      { name: 'Predictive optimization', version: '2.1.3', used: true },
      { name: 'AI expenditure controls', version: '1.2.0', used: true },
      { name: 'Audit logging', version: '3.0.1', used: false },
    ],
    evals: [
      { suite: 'Unit and property tests', passed: 31, failed: 0, skipped: 1, evaluator: 'CI · deterministic', kind: 'deterministic' },
      { suite: 'Contract tests: itinerary-api v1.2', passed: 18, failed: 0, skipped: 0, evaluator: 'qa-01 harness', kind: 'deterministic' },
      { suite: 'Architecture compliance', passed: 9, failed: 0, skipped: 0, evaluator: 'qualifier-01 · o4-mini', kind: 'ai' },
    ],
    outputs: [
      { kind: 'Pull request', label: '#48 Itinerary optimizer API', ref: 'github.com/buildsetgrow/synq/pull/48' },
      { kind: 'Preview', label: 'API preview deployment', ref: 'synq-git-be-03-bsg.vercel.app/api' },
      { kind: 'Report', label: 'Load test results', ref: 'evidence/be-03/load-2025-06-12.json' },
      { kind: 'Handoff', label: 'Structured handoff to fe-04, ai-03', ref: 'handoffs/be-03.json' },
    ],
    attemptsLog: [{ n: 1, at: '2025-06-12T10:52:00Z', outcome: 'Submitted for review', costUsd: 11.84 }],
    timeline: [
      { at: '2025-06-12T08:41:00Z', kind: 'system', text: 'Released by orchestrator', detail: 'Dependencies ar-02 and db-02 accepted.' },
      { at: '2025-06-12T08:42:00Z', kind: 'action', text: 'Loaded context pack: 6 files, 3 contracts', detail: '38.2K tokens — 71% below full-repo retrieval.' },
      { at: '2025-06-12T08:49:00Z', kind: 'decision', text: 'Reused Card Rewards Rules v1.4 instead of implementing rewards math', detail: 'Capability is qualified and matches contract fields. Avoids ~6 h of effort.' },
      { at: '2025-06-12T09:30:00Z', kind: 'action', text: 'Implemented optimize and score modules', detail: '4 files, +535 −12 lines.' },
      { at: '2025-06-12T09:58:00Z', kind: 'evidence', text: 'Deterministic tests: 30 passed, 1 failed', detail: 'Tie-break ordering unstable on equal scores.' },
      { at: '2025-06-12T10:14:00Z', kind: 'decision', text: 'Added stable secondary sort by departure time', detail: 'Targeted change to score.ts (+6 lines). No full-file rewrite.' },
      { at: '2025-06-12T10:31:00Z', kind: 'evidence', text: 'All deterministic and contract tests pass', detail: '49 passed, 1 skipped (live Amadeus, sandbox only).' },
      { at: '2025-06-12T10:52:00Z', kind: 'outcome', text: 'Submitted deliverable for review', detail: 'PR #48 · preview deployed.' },
      { at: '2025-06-12T11:06:00Z', kind: 'evidence', text: 'Independent architecture check passed', detail: 'qualifier-01: no boundary violations, no duplicate business rules.' },
    ],
  },
  'synq/int-02': {
    objective: 'Sync card transactions from Plaid into the ledger staging table with verified webhooks and idempotent upserts.',
    scope: ['Plaid Link token exchange', 'Transactions webhook handler with signature verification', 'Idempotent upsert to staging.transactions'],
    restrictions: ['Sandbox credentials only', 'No writes to ledger tables (owned by db-03)', 'Maximum 3 attempts'],
    acceptance: [
      { text: 'Webhook signatures verified with Plaid JWKS', met: false, evidence: '3 failing tests: signature mismatch' },
      { text: 'Replayed webhooks produce no duplicate rows', met: true, evidence: 'Idempotency test passed' },
      { text: 'Tokens stored encrypted via Supabase Vault', met: true, evidence: 'Security scan clean' },
      { text: 'Sync completes for 10K sandbox transactions in < 2 min', met: null },
    ],
    paths: ['services/integrations/plaid/**', 'tests/integrations/plaid/**'],
    files: [
      { path: 'services/integrations/plaid/webhook.ts', role: 'owned', lines: 133 },
      { path: 'services/integrations/plaid/verify.ts', role: 'owned', lines: 58 },
      { path: 'services/integrations/plaid/sync.ts', role: 'owned', lines: 176 },
      { path: 'packages/contracts/ledger/v1.0.yaml', role: 'contract', lines: 204 },
    ],
    contracts: [
      { id: 'ledger', name: 'Ledger state machine', version: 'v1.0' },
      { id: 'tenancy', name: 'Org tenancy & authz', version: 'v1.1' },
    ],
    capabilities: [
      { name: 'Email ingestion', version: '1.8.2', used: false },
      { name: 'Audit logging', version: '3.0.1', used: true },
    ],
    evals: [{ suite: 'Integration tests (sandbox)', passed: 17, failed: 3, skipped: 0, evaluator: 'CI · deterministic', kind: 'deterministic' }],
    outputs: [{ kind: 'Branch', label: 'Work in progress, not merged', ref: 'int/int-02-plaid-transactions-sync' }],
    attemptsLog: [
      { n: 1, at: '2025-06-12T07:10:00Z', outcome: 'Failed: signature verification', costUsd: 4.31 },
      { n: 2, at: '2025-06-12T09:44:00Z', outcome: 'Failed: same failure signature', costUsd: 4.81 },
    ],
    timeline: [
      { at: '2025-06-12T06:20:00Z', kind: 'system', text: 'Released by orchestrator', detail: 'Dependencies ar-02 and be-01 accepted.' },
      { at: '2025-06-12T07:10:00Z', kind: 'evidence', text: 'Attempt 1 failed: 3 signature tests', detail: 'JWT verification rejects sandbox webhooks.' },
      { at: '2025-06-12T07:18:00Z', kind: 'decision', text: 'Correction issued: use body hash from raw request', detail: 'Product Manager bounded retry to verify.ts only.' },
      { at: '2025-06-12T09:44:00Z', kind: 'evidence', text: 'Attempt 2 failed with the same signature', detail: 'Repeated failure detected by execution rules.' },
      { at: '2025-06-12T09:45:00Z', kind: 'outcome', text: 'Escalated to operator', detail: 'Rule ER-07: identical failure twice → human decision before attempt 3.' },
    ],
  },
  'synq/db-03': {
    objective: 'Persist ledger entries and an append-only audit trail, per the ledger state machine contract v1.0.',
    scope: ['Migration 0005: ledger_entries, ledger_audit', 'Change transactions.amount from float8 to numeric(14,2)', 'RLS policies for new tables'],
    restrictions: ['Migrations must be reversible', 'Destructive changes require human authorization', 'No production execution'],
    acceptance: [
      { text: 'Migration applies and reverts cleanly on staging snapshot', met: true, evidence: 'Dry run on snapshot 2025-06-12' },
      { text: 'No precision loss converting existing amounts', met: true, evidence: '18,422 rows compared, 0 diffs' },
      { text: 'Audit table is append-only (no UPDATE/DELETE grants)', met: true },
      { text: 'Schema reference updated', met: null },
    ],
    paths: ['supabase/migrations/**', 'docs/schema.md'],
    files: [
      { path: 'supabase/migrations/0005_ledger.sql', role: 'owned', lines: 148 },
      { path: 'docs/schema.md', role: 'owned', lines: 260 },
      { path: 'packages/contracts/ledger/v1.0.yaml', role: 'contract', lines: 204 },
    ],
    contracts: [{ id: 'ledger', name: 'Ledger state machine', version: 'v1.0' }],
    capabilities: [
      { name: 'Database persistence', version: '2.0.4', used: true },
      { name: 'Audit logging', version: '3.0.1', used: true },
    ],
    evals: [{ suite: 'Migration dry run', passed: 14, failed: 0, skipped: 2, evaluator: 'CI · deterministic', kind: 'deterministic' }],
    outputs: [{ kind: 'Migration', label: '0005_ledger.sql (not applied)', ref: 'supabase/migrations/0005_ledger.sql' }],
    attemptsLog: [{ n: 1, at: '2025-06-12T09:20:00Z', outcome: 'Paused for database change approval', costUsd: 5.62 }],
    timeline: [
      { at: '2025-06-12T08:05:00Z', kind: 'system', text: 'Released by orchestrator', detail: 'Dependencies db-01 and ar-03 accepted.' },
      { at: '2025-06-12T08:40:00Z', kind: 'decision', text: 'Proposed numeric(14,2) for transactions.amount', detail: 'float8 causes rounding drift in reconciliation (contract ledger v1.0 §3).' },
      { at: '2025-06-12T09:12:00Z', kind: 'evidence', text: 'Dry run on staging snapshot: 0 precision diffs' },
      { at: '2025-06-12T09:20:00Z', kind: 'outcome', text: 'Paused awaiting database change approval', detail: 'Policy: altering a populated column needs human authorization.' },
    ],
  },
}

const WS_DETAIL: Record<WorkstreamId, { paths: string[]; contract: string; capability: string; suite: string }> = {
  arch: { paths: ['docs/architecture/**', 'packages/contracts/**'], contract: 'Architecture decision record', capability: 'Decision and evidence management', suite: 'Architecture review' },
  fe: { paths: ['apps/web/src/**', 'tests/web/**'], contract: 'UI design tokens (Magic Patterns)', capability: 'Notifications', suite: 'Component and browser tests' },
  be: { paths: ['services/**', 'tests/services/**'], contract: 'API contracts v1', capability: 'Workflow orchestration', suite: 'Unit and contract tests' },
  db: { paths: ['supabase/migrations/**', 'docs/schema.md'], contract: 'Schema reference', capability: 'Database persistence', suite: 'Migration dry run' },
  ai: { paths: ['services/intelligence/**', 'evals/**'], contract: 'Model I/O schema', capability: 'Evaluation and regression frameworks', suite: 'Offline evaluation set' },
  int: { paths: ['services/integrations/**'], contract: 'Adapter interface', capability: 'Audit logging', suite: 'Integration tests (sandbox)' },
  sec: { paths: ['docs/security/**', 'supabase/policies/**'], contract: 'Authorization matrix', capability: 'Authentication and authorization', suite: 'Security checks' },
  qa: { paths: ['tests/acceptance/**', 'evidence/**'], contract: 'Acceptance criteria (PRD)', capability: 'Evaluation and regression frameworks', suite: 'Acceptance suite' },
}

/** Rich detail where written; otherwise a consistent summary derived from the assignment. */
export function detailFor(a: Assignment): AssignmentDetail {
  const rich = RICH[`${a.projectId}/${a.id}`]
  if (rich) return rich
  const d = WS_DETAIL[a.ws]
  const done = a.status === 'accepted'
  const started = a.status !== 'queued'
  return {
    objective: `Deliver “${a.title}” to the approved PRD and architecture contracts, as a self-contained change on its own branch.`,
    scope: [`${a.title} as specified in the engineering plan`, 'Tests covering every acceptance criterion', 'Structured handoff for downstream assignments'],
    restrictions: ['No changes outside authorized paths', 'No production changes', `Maximum ${a.maxAttempts} attempts`],
    acceptance: [
      { text: 'Meets the acceptance criteria mapped from the PRD', met: done ? true : null },
      { text: `Conforms to ${d.contract}`, met: done ? true : null },
      { text: 'Deterministic tests pass before AI evaluation', met: started ? (a.status === 'failed' ? false : true) : null },
    ],
    paths: d.paths,
    files: d.paths.map((p, i) => ({ path: p.replace('/**', `/${a.id}.ts`), role: i === 0 ? 'owned' : 'read', lines: 80 + i * 40 })),
    contracts: [{ id: a.ws, name: d.contract, version: 'v1.0' }],
    capabilities: [{ name: d.capability, version: '1.0.0', used: done }],
    evals: a.tests
      ? [{ suite: d.suite, ...a.tests, evaluator: a.ws === 'qa' ? `${a.agent} · ${a.model}` : 'CI · deterministic', kind: 'deterministic' }]
      : [],
    outputs: done ? [{ kind: 'Pull request', label: `Merged: ${a.title}`, ref: `${a.branch}` }] : [],
    attemptsLog: started ? [{ n: 1, at: a.updatedAt, outcome: done ? 'Accepted' : 'In progress', costUsd: a.costUsd }] : [],
    timeline: started
      ? [
          { at: a.updatedAt, kind: 'system', text: 'Released by orchestrator', detail: a.deps.length ? `Dependencies ${a.deps.join(', ')} accepted.` : 'No upstream dependencies.' },
          { at: a.updatedAt, kind: 'action', text: 'Loaded assignment-scoped context pack' },
          ...(done ? [{ at: a.updatedAt, kind: 'outcome' as const, text: 'Accepted by Product Manager review' }] : []),
        ]
      : [],
  }
}

/* ── Decisions and activity ────────────────────────────────────────── */

export type Decision = {
  id: string
  projectId: string
  at: string
  title: string
  summary: string
  by: string
  authority: 'autonomous' | 'human'
  category: string
  refs: string[]
}

export const DECISIONS: Decision[] = [
  { id: 'D-031', projectId: 'synq', at: '2025-06-12T11:06:00Z', title: 'Hold fe-03 for design deviation review', summary: 'Mobile spend table condensed to 3 columns vs. prototype’s 5. Raised to operator as a design deviation.', by: 'Product Manager', authority: 'autonomous', category: 'Design', refs: ['fe-03'] },
  { id: 'D-030', projectId: 'synq', at: '2025-06-12T09:45:00Z', title: 'Escalate int-02 after repeated failure', summary: 'Identical webhook signature failure on two attempts. Execution rule ER-07 stops a third attempt without a human decision.', by: 'Product Manager', authority: 'autonomous', category: 'Execution', refs: ['int-02'] },
  { id: 'D-029', projectId: 'synq', at: '2025-06-12T09:20:00Z', title: 'Request approval for transactions.amount type change', summary: 'float8 → numeric(14,2). Dry run shows 0 precision diffs across 18,422 rows.', by: 'Database Engineer', authority: 'human', category: 'Database', refs: ['db-03'] },
  { id: 'D-028', projectId: 'synq', at: '2025-06-12T08:49:00Z', title: 'Reuse Card Rewards Rules v1.4 in optimizer', summary: 'Qualified capability matches contract fields; avoids a second implementation of rewards math.', by: 'Product Manager', authority: 'autonomous', category: 'Reuse', refs: ['be-03'] },
  { id: 'D-027', projectId: 'synq', at: '2025-06-12T07:18:00Z', title: 'Bound int-02 correction to verify.ts', summary: 'Correction limited to signature verification; 1 file, ≤ $5.', by: 'Product Manager', authority: 'autonomous', category: 'Execution', refs: ['int-02'] },
  { id: 'D-026', projectId: 'synq', at: '2025-06-11T21:30:00Z', title: 'Route ai-02 to o3', summary: 'Multi-objective scoring classed as complex reasoning; economical model failed calibration in a dry run.', by: 'Product Manager', authority: 'autonomous', category: 'Model routing', refs: ['ai-02'] },
  { id: 'D-025', projectId: 'synq', at: '2025-06-11T16:02:00Z', title: 'Defer multi-currency to v1.1', summary: 'Out of PRD v3 scope; noted as known limitation.', by: 'Operator', authority: 'human', category: 'Scope', refs: ['ar-02'] },
  { id: 'D-024', projectId: 'synq', at: '2025-06-11T10:40:00Z', title: 'Approve service architecture', summary: '4 services, Supabase persistence, Vercel edge for web. Reuses 5 capabilities.', by: 'Operator', authority: 'human', category: 'Architecture', refs: ['ar-01', 'ar-02'] },
  { id: 'D-023', projectId: 'synq', at: '2025-06-11T09:05:00Z', title: 'Execute fare cache TTL as config, not model call', summary: 'Deterministic operation moved to software; saves ~14K tokens per request path.', by: 'Solution Architect', authority: 'autonomous', category: 'Efficiency', refs: ['ar-02'] },
  { id: 'D-012', projectId: 'thepmnow', at: '2025-06-12T08:15:00Z', title: 'Hold release on summary quality failure', summary: 'AI quality suite at 93.3%, below the 98% gate.', by: 'Product Manager', authority: 'autonomous', category: 'Qualification', refs: ['qa-01'] },
  { id: 'D-004', projectId: 'adaptihire', at: '2025-06-12T10:20:00Z', title: 'Recommend Document ingestion v2.3 for résumés', summary: 'Reuse avoids ~14 h of parser work; needs operator approval as an architecture decision.', by: 'Solution Architect', authority: 'human', category: 'Architecture', refs: ['ar-02'] },
  { id: 'D-019', projectId: 'barrelhopper', at: '2025-06-09T18:10:00Z', title: 'Authorize production release 1.0.0', summary: 'All mandatory suites passed; rollback plan verified.', by: 'Operator', authority: 'human', category: 'Release', refs: ['qa-01'] },
]

export type ActivityEvent = {
  id: string
  projectId: string
  at: string
  actor: string
  text: string
  tone: 'ok' | 'warn' | 'err' | 'run' | 'review' | 'idle'
  ref?: string
}

export const ACTIVITY: ActivityEvent[] = [
  { id: 'e12', projectId: 'synq', at: '2025-06-12T11:06:00Z', actor: 'qualifier-01', text: 'Architecture check passed on be-03', tone: 'ok', ref: 'be-03' },
  { id: 'e11', projectId: 'synq', at: '2025-06-12T10:58:00Z', actor: 'frontend-02', text: 'Submitted fe-03 Spend dashboard for review', tone: 'review', ref: 'fe-03' },
  { id: 'e10', projectId: 'synq', at: '2025-06-12T10:52:00Z', actor: 'backend-01', text: 'Submitted be-03 Itinerary optimizer API (PR #48)', tone: 'review', ref: 'be-03' },
  { id: 'e09', projectId: 'synq', at: '2025-06-12T10:20:00Z', actor: 'ai-eng-01', text: 'Calibration run 3 of 5 complete on ai-02', tone: 'run', ref: 'ai-02' },
  { id: 'e08', projectId: 'synq', at: '2025-06-12T09:45:00Z', actor: 'Product Manager', text: 'Escalated int-02 after repeated failure', tone: 'err', ref: 'int-02' },
  { id: 'e07', projectId: 'synq', at: '2025-06-12T09:20:00Z', actor: 'database-01', text: 'Paused db-03 pending database change approval', tone: 'warn', ref: 'db-03' },
  { id: 'e06', projectId: 'synq', at: '2025-06-12T08:41:00Z', actor: 'Orchestrator', text: 'Released be-03 — ar-02 and db-02 accepted', tone: 'run', ref: 'be-03' },
  { id: 'e05', projectId: 'synq', at: '2025-06-12T08:30:00Z', actor: 'Product Manager', text: 'Accepted db-02 Trip and fare tables', tone: 'ok', ref: 'db-02' },
  { id: 'e04', projectId: 'synq', at: '2025-06-12T07:55:00Z', actor: 'Orchestrator', text: 'Released fe-02 and ai-02 in parallel', tone: 'run', ref: 'fe-02' },
  { id: 'e03', projectId: 'thepmnow', at: '2025-06-12T08:15:00Z', actor: 'qualifier-01', text: 'AI summary quality suite failed (56/60)', tone: 'err', ref: 'qa-01' },
  { id: 'e02', projectId: 'adaptihire', at: '2025-06-12T10:20:00Z', actor: 'architect-01', text: 'Submitted résumé parsing decision for approval', tone: 'review', ref: 'ar-02' },
  { id: 'e01', projectId: 'barrelhopper', at: '2025-06-09T18:20:00Z', actor: 'release-01', text: 'Released 1.0.0 to production', tone: 'ok' },
]

/** Architectural contracts per project, for the Files & Contracts tab. */
export const CONTRACTS = [
  { id: 'itinerary-api', name: 'Itinerary API', version: 'v1.2', owner: 'architect-01', consumers: ['be-03', 'fe-04', 'ai-03', 'qa-02'], path: 'packages/contracts/itinerary/v1.2.yaml', status: 'approved' },
  { id: 'ledger', name: 'Ledger state machine', version: 'v1.0', owner: 'architect-01', consumers: ['db-03', 'int-02', 'be-04'], path: 'packages/contracts/ledger/v1.0.yaml', status: 'approved' },
  { id: 'tenancy', name: 'Org tenancy & authz', version: 'v1.1', owner: 'security-01', consumers: ['be-01', 'be-03', 'int-02', 'sec-02'], path: 'packages/contracts/tenancy/v1.1.yaml', status: 'approved' },
  { id: 'expense', name: 'Expense ingestion events', version: 'v1.0', owner: 'architect-01', consumers: ['be-02', 'fe-03', 'ai-01'], path: 'packages/contracts/expense/v1.0.yaml', status: 'approved' },
  { id: 'fare-adapter', name: 'Fare search adapter', version: 'v1.0', owner: 'integrator-01', consumers: ['int-01', 'ai-02', 'be-03'], path: 'packages/contracts/fare/v1.0.ts', status: 'approved' },
  { id: 'design-tokens', name: 'UI design tokens (Magic Patterns)', version: 'mp-2025-06-10', owner: 'frontend-02', consumers: ['fe-01', 'fe-02', 'fe-03', 'fe-04'], path: 'apps/web/src/theme/tokens.ts', status: 'approved' },
  { id: 'ranking', name: 'Recommendation ranking I/O', version: 'v0.3', owner: 'ai-eng-01', consumers: ['ai-02', 'ai-03'], path: 'packages/contracts/ranking/v0.3.ts', status: 'draft' },
]

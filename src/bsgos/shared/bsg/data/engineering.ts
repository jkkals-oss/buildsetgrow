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

const SYNQ = [] as Assignment[]

const THEPMNOW = [] as Assignment[]

const ADAPTIHIRE = [] as Assignment[]

const BARRELHOPPER = [] as Assignment[]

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

const RICH: Record<string, AssignmentDetail> = {}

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

export const DECISIONS: Decision[] = []

export type ActivityEvent = {
  id: string
  projectId: string
  at: string
  actor: string
  text: string
  tone: 'ok' | 'warn' | 'err' | 'run' | 'review' | 'idle'
  ref?: string
}

export const ACTIVITY: ActivityEvent[] = []

/** Architectural contracts per project, for the Files & Contracts tab. */
export const CONTRACTS = []

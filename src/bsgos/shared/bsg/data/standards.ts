import { createStore, useStore } from '../store'

/** Engineering governance rules and model routing. Check results are simulated. */

export type StandardGroup = 'architecture' | 'repository' | 'context' | 'execution'
export type Severity = 'blocker' | 'major' | 'minor' | 'advisory'
export type Enforcement = 'block' | 'warn' | 'advise' | 'manual'
export type ExceptionPolicy = 'none' | 'operator' | 'architect' | 'expiring'

export type RuleVersion = { version: number; date: string; change: string; by: string }

export type Rule = {
  id: string
  group: StandardGroup
  title: string
  description: string
  /** How it is checked. Empty when the rule is reviewed by a person. */
  check: string
  automated: boolean
  severity: Severity
  enforcement: Enforcement
  exceptionPolicy: ExceptionPolicy
  violations: number
  exceptions: number
  lastRun: string
  version: number
  history: RuleVersion[]
}

export const GROUP_LABEL: Record<StandardGroup, string> = {
  architecture: 'Architecture',
  repository: 'Repository hygiene',
  context: 'Context management',
  execution: 'Engineering execution',
}

export const SEVERITY_LABEL: Record<Severity, string> = { blocker: 'Blocker', major: 'Major', minor: 'Minor', advisory: 'Advisory' }
export const ENFORCEMENT_LABEL: Record<Enforcement, string> = {
  block: 'Block merge',
  warn: 'Warn and continue',
  advise: 'Advise only',
  manual: 'Human review',
}
export const EXCEPTION_LABEL: Record<ExceptionPolicy, string> = {
  none: 'No exceptions',
  operator: 'Operator approval',
  architect: 'Solution Architect may grant',
  expiring: 'Auto-expiring (7 days)',
}

const h = (version: number, date: string, change: string, by = 'J. Morgan') => ({ version, date, change, by })

let n = 0
const rule = (
  group: StandardGroup,
  title: string,
  description: string,
  check: string,
  severity: Severity,
  enforcement: Enforcement,
  exceptionPolicy: ExceptionPolicy,
  violations = 0,
  exceptions = 0,
  history: RuleVersion[] = [h(1, '2025-03-04', 'Initial standard.')],
): Rule => ({
  id: `R-${String(++n).padStart(3, '0')}`,
  group,
  title,
  description,
  check,
  automated: check.length > 0,
  severity,
  enforcement,
  exceptionPolicy,
  violations,
  exceptions,
  lastRun: check ? '11:14 UTC' : '—',
  version: history[0].version,
  history,
})

export const RULES: Rule[] = [
  // Architecture
  rule('architecture', 'Modular service boundaries', 'Each service owns its module tree; cross-module imports go through the public index only.', 'dependency-cruiser: no deep imports across /services/*', 'blocker', 'block', 'architect', 1, 0, [
    h(3, '2025-05-21', 'Extended to /packages/* shared code.'),
    h(2, '2025-04-02', 'Raised from major to blocker after duplicate billing logic in ThePMNow.'),
    h(1, '2025-03-04', 'Initial standard.'),
  ]),
  rule('architecture', 'Single canonical implementation of business rules', 'A business rule (pricing, eligibility, scoring) exists in exactly one module, referenced everywhere else.', 'AST similarity > 0.85 on functions in /domain flags a duplicate', 'blocker', 'block', 'operator', 2),
  rule('architecture', 'Shared interfaces and contracts', 'Frontend, backend and agents depend on versioned contracts in /contracts, never on each other’s internals.', 'Contract files changed only by their owning assignment; tsc against contracts', 'major', 'block', 'architect'),
  rule('architecture', 'Deterministic logic separated from AI intelligence', 'Model calls live in /intelligence behind typed functions; domain logic never calls a model directly.', 'Lint: openai import outside /intelligence', 'major', 'block', 'architect', 0, 1),
  rule('architecture', 'Frontend, backend and persistence separated', 'UI never imports the database client; persistence is reached only through services.', 'Lint: @supabase/supabase-js in /app/(ui)', 'major', 'block', 'none'),
  rule('architecture', 'Versioned reusable capabilities', 'Reused capabilities are imported at an exact approved version; copying their source is not permitted.', 'Lockfile pins @bsg/cap-* to exact versions; source hash scan', 'blocker', 'block', 'none', 0, 0, [
    h(2, '2025-05-02', 'Source hash scan added to catch vendored copies.'),
    h(1, '2025-03-04', 'Initial standard.'),
  ]),
  // Repository hygiene
  rule('repository', 'Separate source from historical evaluation artifacts', 'Evaluation results are archived in evidence storage, never committed under /src or /docs.', 'Path guard: *.eval.json, /eval-runs outside /evidence', 'major', 'block', 'none'),
  rule('repository', 'Prevent unnecessary duplicate implementations', 'Before creating a module, agents search the codebase and Capability Library and cite why reuse does not fit.', 'Similarity scan on new files; planning handoff must cite library search', 'major', 'warn', 'operator', 3),
  rule('repository', 'Concise living architecture documentation', 'ARCHITECTURE.md stays under 400 lines and is updated by the assignment that changes a boundary.', 'Line count and staleness check against boundary changes', 'minor', 'warn', 'expiring', 1),
  rule('repository', 'Exclude generated artifacts from default agent context', 'Build output, snapshots and generated types are in .agentignore.', '.agentignore covers /dist, /.next, *.snap, *.gen.ts', 'major', 'block', 'none'),
  rule('repository', 'Preserve required dependency lockfiles', 'pnpm-lock.yaml is committed and only changes with package.json.', 'CI: lockfile present and in sync', 'blocker', 'block', 'none'),
  rule('repository', 'Maintain a current database schema reference', 'schema.md is regenerated with every migration.', 'Hash of schema.md matches generated output', 'major', 'block', 'none'),
  rule('repository', 'Preserve deployed migration history', 'Deployed migrations are immutable; fixes are new forward migrations.', 'Diff guard on migrations present in production', 'blocker', 'block', 'none'),
  rule('repository', 'Detect oversized modules requiring review', 'Modules over 600 lines or 25 exports go to the Solution Architect.', 'Size scan on changed files', 'minor', 'advise', 'architect', 2),
  // Context management
  rule('context', 'Retrieve only assignment-relevant files by default', 'Context starts from the assignment’s authorised paths and contracts, not the repository.', 'Context builder audits every load against authorised paths', 'major', 'block', 'operator'),
  rule('context', 'Dependency-aware source retrieval', 'Imports of authorised files are included one level deep; further levels on request.', 'Context builder', 'minor', 'warn', 'none'),
  rule('context', 'Load applicable contracts and approved decisions', 'Every assignment receives its contracts and the decisions tagged to its workstream.', 'Context builder manifest check', 'major', 'block', 'none'),
  rule('context', 'Maintain compact task-specific context', 'Default context budget 48K tokens per assignment.', 'Token meter on context assembly', 'major', 'warn', 'expiring', 4, 2, [
    h(2, '2025-05-30', 'Budget lowered from 64K to 48K after efficiency review.'),
    h(1, '2025-03-04', 'Initial standard.'),
  ]),
  rule('context', 'Exclude irrelevant history and generated artifacts', 'Past evaluation runs, old handoffs and build output are never in default context.', 'Context builder deny-list', 'major', 'block', 'none'),
  rule('context', 'Allow justified context expansion', 'An agent may request more context with a one-line reason; the PM agent approves under budget.', 'Expansion requests logged with reason', 'advisory', 'advise', 'none'),
  rule('context', 'Track repeated context consumption', 'Files loaded more than 5 times across attempts are flagged for summarisation.', 'Context meter', 'minor', 'advise', 'none', 6),
  rule('context', 'Compact, structured handoffs', 'Handoffs use the typed handoff schema: outcome, files changed, contracts touched, open issues.', 'Schema validation on handoff', 'major', 'block', 'none'),
  // Execution
  rule('execution', 'Explicit ownership of files and contracts', 'Every file has one owning assignment at a time; other agents request changes.', 'Ownership map checked on every commit', 'blocker', 'block', 'architect'),
  rule('execution', 'Targeted changes over full-file rewrites', 'Diffs replacing more than 70% of an existing file need a stated reason.', 'Diff ratio check', 'minor', 'warn', 'none', 2),
  rule('execution', 'Isolated branches', 'One branch per assignment, from the integration branch.', 'Branch naming and base check', 'major', 'block', 'none'),
  rule('execution', 'Deterministic tests before AI evaluation', 'Typecheck, lint and unit tests must pass before any model-graded evaluation runs.', 'Pipeline ordering', 'major', 'block', 'none'),
  rule('execution', 'Prevent unbounded retries', 'Maximum 3 attempts per assignment; the 4th requires the PM agent or operator.', 'Attempt counter', 'blocker', 'block', 'operator'),
  rule('execution', 'Detect repeated failures and escalate', 'Two failures with the same root cause escalate to the operator with evidence.', 'Failure signature matching', 'major', 'block', 'none', 1),
  rule('execution', 'No unauthorised production changes', 'Production deploys, migrations and secrets changes require human release authorisation.', 'Vercel and Supabase production tokens held by Release Engineer only', 'blocker', 'block', 'none'),
]

// ── Model routing ─────────────────────────────────────────────────────────────

export type Intensity = 'none' | 'low' | 'medium' | 'high'

export type ModelRoute = {
  id: string
  category: string
  examples: string
  preferred: string
  fallback: string
  intensity: Intensity
  maxContextK: number
  retries: number
  /** Simulated average cost per accepted assignment. */
  avgCost: number
  share: number
}

export const MODELS = ['gpt-4.1-nano', 'gpt-4.1-mini', 'gpt-4.1', 'o4-mini', 'o3', 'Software (no model)'] as const

export const ROUTES: ModelRoute[] = [
  { id: 'arch', category: 'Architecture & contracts', examples: 'Service boundaries, contract design, ADRs', preferred: 'o3', fallback: 'gpt-4.1', intensity: 'high', maxContextK: 96, retries: 1, avgCost: 6.8, share: 0.06 },
  { id: 'sec', category: 'Security & authorization', examples: 'RLS policies, auth flows, threat review', preferred: 'o3', fallback: 'o4-mini', intensity: 'high', maxContextK: 64, retries: 1, avgCost: 5.2, share: 0.05 },
  { id: 'state', category: 'State management & concurrency', examples: 'Workflow state, optimistic updates, races', preferred: 'o4-mini', fallback: 'o3', intensity: 'high', maxContextK: 64, retries: 2, avgCost: 3.4, share: 0.08 },
  { id: 'feature', category: 'Feature implementation', examples: 'Endpoints, services, data access', preferred: 'gpt-4.1', fallback: 'o4-mini', intensity: 'medium', maxContextK: 48, retries: 2, avgCost: 1.9, share: 0.27 },
  { id: 'ui', category: 'UI from approved design', examples: 'Components from Magic Patterns frames', preferred: 'gpt-4.1-mini', fallback: 'gpt-4.1', intensity: 'low', maxContextK: 32, retries: 2, avgCost: 0.84, share: 0.24 },
  { id: 'tests', category: 'Tests & fixtures', examples: 'Unit tests, seed data, mocks', preferred: 'gpt-4.1-mini', fallback: 'gpt-4.1', intensity: 'low', maxContextK: 24, retries: 2, avgCost: 0.41, share: 0.14 },
  { id: 'docs', category: 'Docs & handoffs', examples: 'Handoff summaries, changelog, README', preferred: 'gpt-4.1-nano', fallback: 'gpt-4.1-mini', intensity: 'none', maxContextK: 16, retries: 1, avgCost: 0.06, share: 0.09 },
  { id: 'eval', category: 'Independent evaluation', examples: 'Model-graded acceptance checks', preferred: 'o4-mini', fallback: 'gpt-4.1', intensity: 'medium', maxContextK: 48, retries: 1, avgCost: 1.2, share: 0.07 },
]

export const DETERMINISTIC_OPS = [
  { op: 'Formatting and lint fixes', runs: 'Prettier, ESLint --fix', saved: 1840 },
  { op: 'Type generation from schema', runs: 'supabase gen types', saved: 420 },
  { op: 'Migration diff', runs: 'supabase db diff', saved: 310 },
  { op: 'Dependency install and lockfile sync', runs: 'pnpm install --frozen-lockfile', saved: 960 },
  { op: 'Contract compatibility check', runs: 'tsc against /contracts', saved: 780 },
  { op: 'Scaffolding from capability templates', runs: 'bsg scaffold', saved: 260 },
]

// ── Local state ───────────────────────────────────────────────────────────────

export const standardsStore = createStore({ rules: RULES, routes: ROUTES })

export const useRules = () => useStore(standardsStore, (s) => s.rules)
export const useRoutes = () => useStore(standardsStore, (s) => s.routes)

export function saveRule(id: string, patch: Partial<Rule>, change: string) {
  standardsStore.set((s) => ({
    rules: s.rules.map((r) =>
      r.id === id
        ? { ...r, ...patch, version: r.version + 1, history: [h(r.version + 1, '2025-06-12', change), ...r.history] }
        : r,
    ),
  }))
}

export function saveRoute(id: string, patch: Partial<ModelRoute>) {
  standardsStore.set((s) => ({ routes: s.routes.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))
}

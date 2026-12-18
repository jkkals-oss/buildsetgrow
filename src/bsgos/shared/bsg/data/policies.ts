import { createStore, useStore } from '../store'

/**
 * Engineering governance: the versioned policy registry, project overlays, exception
 * requests and enforcement events. Every figure is simulated demonstration data.
 *
 * For Applicable Policies tabs:
 *   const rules = useProjectPolicies('synq')                    // effective policies for a project
 *   const rules = useAssignmentPolicies('fe-03', 'Frontend Engineer', 'synq')
 *   policiesForAssignment('backend', 'Backend Engineer')         // non-hook, current state
 */

// ── Types ─────────────────────────────────────────────────────────────────────

export type PolicyMode = 'hard-block' | 'approval' | 'warning' | 'monitoring'
export type PolicySeverity = 'critical' | 'high' | 'medium' | 'low'
export type MandatoryClass = 'security' | 'privacy' | 'authority' | 'expenditure'
export type EnforcementStage =
  | 'Planning'
  | 'Assignment dispatch'
  | 'Context assembly'
  | 'Runtime'
  | 'Pre-commit'
  | 'Pre-merge CI'
  | 'Qualification'
  | 'Pre-release'
  | 'Post-release'

export type AssignmentType =
  | 'coordination'
  | 'architecture'
  | 'frontend'
  | 'backend'
  | 'database'
  | 'ai'
  | 'integration'
  | 'security'
  | 'evaluation'
  | 'release'
  | 'correction'

export type Threshold = {
  key: string
  label: string
  value: number
  unit: string
  /** 'max': lower is stricter. 'min': higher is stricter. */
  dir: 'max' | 'min'
}

export type PolicyVersion = { version: number; date: string; change: string; by: string }

export type Policy = {
  id: string
  name: string
  description: string
  category: CategoryId
  severity: PolicySeverity
  mode: PolicyMode
  /** The named software control that enforces it. */
  control: string
  stage: EnforcementStage
  roles: string[]
  types: AssignmentType[] | ['all']
  thresholds: Threshold[]
  exceptionAuthority: string
  /** Set when an overlay may tighten but never weaken it. */
  mandatory?: MandatoryClass
  version: number
  history: PolicyVersion[]
  /** Times triggered in the last 30 days. */
  triggers30d: number
}

// ── Categories ────────────────────────────────────────────────────────────────

export const CATEGORY_LIST = [
  ['scope', 'Product scope and PRD traceability'],
  ['authority', 'Engineering authority'],
  ['proportionality', 'Architecture proportionality'],
  ['reuse', 'Reusable capabilities'],
  ['modularity', 'Code modularity'],
  ['contracts', 'Interface contracts'],
  ['hygiene', 'Repository hygiene'],
  ['data', 'Data management'],
  ['docs', 'Documentation'],
  ['dbgov', 'Database governance'],
  ['state', 'Persistent state'],
  ['assignment', 'Assignment contracts'],
  ['parallel', 'Parallel execution'],
  ['lifecycle', 'Execution lifecycle'],
  ['context', 'Context retrieval'],
  ['prompt', 'Prompt efficiency'],
  ['routing', 'Model routing'],
  ['budget', 'Budget enforcement'],
  ['breakers', 'Circuit breakers'],
  ['security', 'Security'],
  ['dbaccess', 'Database access controls'],
  ['privacy', 'Privacy'],
  ['detqual', 'Deterministic qualification'],
  ['indeval', 'Independent evaluation'],
  ['aiquality', 'AI intelligence quality'],
  ['scm', 'Source control'],
  ['design', 'Design compliance'],
  ['release', 'Release management'],
  ['postrelease', 'Post-release maintenance'],
  ['efficiency', 'Engineering efficiency'],
  ['improvement', 'Continuous improvement'],
] as const

export type CategoryId = (typeof CATEGORY_LIST)[number][0]

export const CATEGORY_LABEL = Object.fromEntries(CATEGORY_LIST) as Record<CategoryId, string>

/** Coarse groups for navigating 31 categories. */
export const CATEGORY_GROUPS: { label: string; ids: CategoryId[] }[] = [
  { label: 'Scope & authority', ids: ['scope', 'authority', 'assignment'] },
  { label: 'Architecture & code', ids: ['proportionality', 'reuse', 'modularity', 'contracts', 'hygiene', 'docs', 'scm', 'design'] },
  { label: 'Data & state', ids: ['data', 'dbgov', 'state', 'dbaccess', 'privacy'] },
  { label: 'Execution', ids: ['parallel', 'lifecycle', 'context', 'prompt', 'routing'] },
  { label: 'Expenditure', ids: ['budget', 'breakers', 'efficiency'] },
  { label: 'Security', ids: ['security'] },
  { label: 'Qualification & release', ids: ['detqual', 'indeval', 'aiquality', 'release', 'postrelease', 'improvement'] },
]

// ── Labels ────────────────────────────────────────────────────────────────────

export const MODE_META: Record<PolicyMode, { label: string; hint: string; tone: 'err' | 'warn' | 'review' | 'idle'; rank: number }> = {
  'hard-block': { label: 'Hard Block', hint: 'The control refuses the action. No agent can proceed.', tone: 'err', rank: 3 },
  approval: { label: 'Approval Required', hint: 'Execution pauses until the named authority decides.', tone: 'warn', rank: 2 },
  warning: { label: 'Warning', hint: 'Proceeds, flagged to the Product Manager and recorded.', tone: 'review', rank: 1 },
  monitoring: { label: 'Monitoring', hint: 'Measured and recorded only.', tone: 'idle', rank: 0 },
}

export const MODES: PolicyMode[] = ['hard-block', 'approval', 'warning', 'monitoring']

export const SEVERITY_META: Record<PolicySeverity, { label: string; tone: 'err' | 'warn' | 'idle' }> = {
  critical: { label: 'Critical', tone: 'err' },
  high: { label: 'High', tone: 'warn' },
  medium: { label: 'Medium', tone: 'idle' },
  low: { label: 'Low', tone: 'idle' },
}

export const MANDATORY_LABEL: Record<MandatoryClass, string> = {
  security: 'Security',
  privacy: 'Privacy',
  authority: 'Authority',
  expenditure: 'Expenditure',
}

export const TYPE_LABEL: Record<AssignmentType, string> = {
  coordination: 'Coordination',
  architecture: 'Architecture',
  frontend: 'Frontend',
  backend: 'Backend',
  database: 'Database',
  ai: 'AI intelligence',
  integration: 'Integration',
  security: 'Security',
  evaluation: 'Evaluation',
  release: 'Release',
  correction: 'Correction',
}

/** Workstream / assignment-id prefix → assignment type. */
const PREFIX_TYPE: Record<string, AssignmentType> = {
  pm: 'coordination',
  arch: 'architecture',
  ar: 'architecture',
  arc: 'architecture',
  fe: 'frontend',
  di: 'frontend',
  be: 'backend',
  db: 'database',
  ai: 'ai',
  int: 'integration',
  sec: 'security',
  qa: 'evaluation',
  rel: 'release',
  cor: 'correction',
}

export const PROJECT_LABEL: Record<string, string> = {
  synq: 'Synq',
  thepmnow: 'ThePMNow',
  adaptihire: 'AdaptiHire',
  barrelhopper: 'BarrelHopper',
}

// ── Registry ──────────────────────────────────────────────────────────────────

const R = {
  ALL: 'All agents',
  PM: 'Product Manager',
  ARCH: 'Solution Architect',
  DI: 'Design Integration Engineer',
  FE: 'Frontend Engineer',
  BE: 'Backend Engineer',
  DB: 'Database Engineer',
  AI: 'AI Intelligence Engineer',
  INT: 'Integration Engineer',
  SEC: 'Security Engineer',
  QA: 'Independent Qualification Engineer',
  REL: 'Release Engineer',
}
const IMPL: string[] = [R.FE, R.BE, R.DB, R.AI, R.INT]

const t = (key: string, label: string, value: number, unit: string, dir: 'max' | 'min' = 'max'): Threshold => ({ key, label, value, unit, dir })
const v = (version: number, date: string, change: string, by = 'J. Morgan'): PolicyVersion => ({ version, date, change, by })
const V1 = [v(1, '2025-03-04', 'Initial policy.')]

type Opts = { mandatory?: MandatoryClass; history?: PolicyVersion[]; triggers?: number }

function p(
  id: string,
  category: CategoryId,
  name: string,
  description: string,
  severity: PolicySeverity,
  mode: PolicyMode,
  control: string,
  stage: EnforcementStage,
  roles: string[],
  types: AssignmentType[] | ['all'],
  thresholds: Threshold[],
  exceptionAuthority: string,
  o: Opts = {},
): Policy {
  const history = o.history ?? V1
  return {
    id,
    name,
    description,
    category,
    severity,
    mode,
    control,
    stage,
    roles,
    types,
    thresholds,
    exceptionAuthority,
    mandatory: o.mandatory,
    version: history[0].version,
    history,
    triggers30d: o.triggers ?? 0,
  }
}

const NONE = 'None — non-waivable'
const OP = 'Operator'
const SA = 'Solution Architect'
const SE = 'Security Engineer'
const PMA = 'Product Manager agent'

export const POLICIES: Policy[] = [
  // Product scope and PRD traceability
  p('PRD-001', 'scope', 'Every assignment traces to a PRD requirement', 'Assignments without at least one approved requirement ID are not dispatched.', 'high', 'hard-block', 'Dispatcher manifest validator', 'Assignment dispatch', [R.PM], ['all'], [t('minReqs', 'Requirement links per assignment', 1, 'links', 'min')], OP, { triggers: 3 }),
  p('PRD-002', 'scope', 'Scope expansion requires approval', 'Work that adds endpoints, screens or tables absent from the approved PRD is held for the operator.', 'high', 'approval', 'Scope diff against PRD requirement graph', 'Planning', [R.PM, R.ARCH], ['all'], [t('maxNewSurfaces', 'Unapproved new surfaces tolerated', 0, 'surfaces')], OP, { mandatory: 'authority', triggers: 6, history: [v(2, '2025-05-18', 'Now counts new database tables as scope.'), v(1, '2025-03-04', 'Initial policy.')] }),
  p('PRD-003', 'scope', 'Acceptance criteria bound to evaluation', 'Each acceptance criterion maps to at least one qualification assertion before release.', 'high', 'hard-block', 'Traceability matrix check', 'Pre-release', [R.QA, R.REL], ['evaluation', 'release'], [t('coverage', 'Criteria with assertions', 100, '%', 'min')], OP),
  // Engineering authority
  p('AUTH-001', 'authority', 'Agents act only within granted authority', 'Each agent’s tokens are scoped to its authority level; actions outside it are refused by the provider, not by the agent.', 'critical', 'hard-block', 'Scoped GitHub / Supabase / Vercel tokens per role', 'Runtime', [R.ALL], ['all'], [], NONE, { mandatory: 'authority', triggers: 2 }),
  p('AUTH-002', 'authority', 'Consequential decisions need a human', 'Architecture, scope, database, security-exception and release decisions are raised to the Approval Inbox.', 'critical', 'approval', 'Decision classifier → Approval Inbox', 'Planning', [R.PM], ['all'], [], NONE, { mandatory: 'authority', triggers: 11 }),
  p('AUTH-003', 'authority', 'Production changes require release authorisation', 'Production deploys, migrations and secret changes need a recorded human authorisation.', 'critical', 'hard-block', 'Production token held by Release Engineer; signed authorisation required', 'Pre-release', [R.REL], ['release'], [], NONE, { mandatory: 'authority' }),
  // Architecture proportionality
  p('ARC-001', 'proportionality', 'Architecture proportional to the product', 'New services beyond the approved count need a justification and architect approval.', 'medium', 'approval', 'Service inventory diff in architecture plan', 'Planning', [R.ARCH, R.PM], ['architecture'], [t('maxServices', 'Services per product', 5, 'services')], SA, { triggers: 2 }),
  p('ARC-002', 'proportionality', 'No speculative infrastructure', 'Queues, caches and extra stores require a load or latency requirement in the PRD.', 'medium', 'warning', 'Infra manifest lint', 'Pre-merge CI', [R.ARCH, R.BE], ['architecture', 'backend'], [], SA),
  // Reusable capabilities
  p('REU-001', 'reuse', 'Search the Capability Library before building', 'Planning handoffs must cite a library search; a qualified match must be reused or rejected with a reason.', 'high', 'hard-block', 'Handoff schema: capabilitySearch field', 'Planning', [R.PM, R.ARCH], ['all'], [t('minMatch', 'Match score that requires reuse', 0.8, 'score', 'max')], SA, { triggers: 4 }),
  p('REU-002', 'reuse', 'Pin exact approved capability versions', 'Capabilities are imported at an exact approved version; ranges and vendored copies fail CI.', 'high', 'hard-block', 'Lockfile pin check + source hash scan', 'Pre-merge CI', IMPL, ['all'], [], SA, { history: [v(2, '2025-05-02', 'Source hash scan added.'), v(1, '2025-03-04', 'Initial policy.')] }),
  // Code modularity
  p('MOD-001', 'modularity', 'Single canonical business rule', 'A business rule lives in one module; duplicates detected by AST similarity are blocked.', 'high', 'hard-block', 'AST similarity scanner on /domain', 'Pre-merge CI', IMPL, ['backend', 'frontend', 'ai'], [t('similarity', 'Similarity flagged as duplicate', 0.85, 'score')], SA, { triggers: 12 }),
  p('MOD-002', 'modularity', 'Oversized modules go to review', 'Changed files over the size limit are routed to the Solution Architect.', 'low', 'warning', 'Module size scan', 'Pre-merge CI', IMPL, ['all'], [t('maxLines', 'Lines per module', 600, 'lines'), t('maxExports', 'Exports per module', 25, 'exports')], SA, { triggers: 5 }),
  p('MOD-003', 'modularity', 'Deterministic logic separate from AI calls', 'Model clients may only be imported inside /intelligence.', 'medium', 'hard-block', 'ESLint no-restricted-imports', 'Pre-commit', IMPL, ['backend', 'ai'], [], SA),
  // Interface contracts
  p('CON-001', 'contracts', 'Depend on contracts, not internals', 'Cross-workstream code compiles against versioned contracts in /contracts only.', 'high', 'hard-block', 'tsc against /contracts + dependency-cruiser', 'Pre-merge CI', IMPL, ['all'], [], SA, { triggers: 3 }),
  p('CON-002', 'contracts', 'Contract changes are owned and versioned', 'Only the owning assignment changes a contract; consumers are notified and re-validated.', 'high', 'approval', 'Contract ownership map', 'Pre-merge CI', [R.ARCH, R.BE, R.INT], ['architecture', 'backend', 'integration'], [], SA),
  // Repository hygiene
  p('REP-001', 'hygiene', 'Evaluation artifacts outside source', 'Eval runs are archived to evidence storage, never under /src or /docs.', 'medium', 'hard-block', 'Path guard', 'Pre-commit', [R.ALL], ['all'], [], NONE),
  p('REP-002', 'hygiene', 'Generated artifacts excluded from agent context', '.agentignore covers build output, snapshots and generated types.', 'medium', 'hard-block', '.agentignore validator', 'Pre-merge CI', [R.ALL], ['all'], [], SA),
  p('REP-003', 'hygiene', 'Lockfiles preserved', 'pnpm-lock.yaml is committed and only changes with package.json.', 'high', 'hard-block', 'CI lockfile sync check', 'Pre-merge CI', IMPL, ['all'], [], NONE),
  // Data management
  p('DAT-001', 'data', 'Seed and fixture data is synthetic', 'Fixtures may not contain production records; scanned for real emails, card numbers and names.', 'high', 'hard-block', 'Fixture PII scanner', 'Pre-commit', IMPL, ['all'], [], SE),
  p('DAT-002', 'data', 'Retention set per table', 'Every table declares a retention period in the schema reference.', 'medium', 'warning', 'Schema reference lint', 'Pre-merge CI', [R.DB], ['database'], [t('maxDays', 'Default retention', 730, 'days')], SA),
  // Documentation
  p('DOC-001', 'docs', 'Living architecture document stays concise', 'ARCHITECTURE.md is updated by assignments that change a boundary and kept under the limit.', 'low', 'warning', 'Doc size and staleness check', 'Pre-merge CI', [R.ARCH], ['architecture'], [t('maxLines', 'Document length', 400, 'lines')], PMA, { triggers: 1 }),
  p('DOC-002', 'docs', 'Structured handoffs', 'Handoffs use the typed schema: outcome, files changed, contracts touched, open issues.', 'medium', 'hard-block', 'Handoff schema validator', 'Runtime', [R.ALL], ['all'], [t('maxTokens', 'Handoff size', 1200, 'tokens')], PMA),
  // Database governance
  p('DBG-001', 'dbgov', 'Schema changes need approval', 'Type changes, drops and renames on populated tables require operator approval with a dry run.', 'critical', 'approval', 'Migration classifier + dry-run diff', 'Pre-merge CI', [R.DB], ['database'], [t('maxRows', 'Rows affected without approval', 0, 'rows')], OP, { mandatory: 'authority', triggers: 3 }),
  p('DBG-002', 'dbgov', 'Deployed migrations are immutable', 'Fixes to deployed migrations are new forward migrations.', 'critical', 'hard-block', 'Migration history diff guard', 'Pre-merge CI', [R.DB], ['database'], [], NONE),
  p('DBG-003', 'dbgov', 'Schema reference kept current', 'schema.md regenerated with every migration.', 'medium', 'hard-block', 'Schema hash check', 'Pre-merge CI', [R.DB], ['database'], [], SA),
  // Persistent state
  p('PST-001', 'state', 'State transitions through the state machine', 'Ledger and workflow state changes only through declared transitions.', 'high', 'hard-block', 'State machine contract tests', 'Pre-merge CI', [R.BE, R.DB], ['backend', 'database'], [], SA),
  p('PST-002', 'state', 'Idempotent writes for retried operations', 'Retried jobs and webhooks write with idempotency keys.', 'high', 'warning', 'Idempotency key lint', 'Pre-merge CI', [R.BE, R.INT], ['backend', 'integration'], [], SA, { triggers: 2 }),
  // Assignment contracts
  p('ASG-001', 'assignment', 'Assignments declare authorised paths', 'Writes outside the assignment’s authorised repository paths are rejected.', 'critical', 'hard-block', 'Branch protection with path allow-list', 'Pre-commit', IMPL, ['all'], [], NONE, { mandatory: 'authority', triggers: 7 }),
  p('ASG-002', 'assignment', 'Single owner per file and contract', 'A file has one owning assignment at a time.', 'high', 'hard-block', 'Ownership map', 'Pre-commit', IMPL, ['all'], [], SA, { triggers: 2 }),
  p('ASG-003', 'assignment', 'Assignments carry a budget and acceptance criteria', 'Dispatch is refused without a budget ceiling and machine-checkable criteria.', 'high', 'hard-block', 'Dispatcher manifest validator', 'Assignment dispatch', [R.PM], ['all'], [t('maxBudget', 'Default assignment ceiling', 12, 'USD')], OP, { mandatory: 'expenditure' }),
  // Parallel execution
  p('PAR-001', 'parallel', 'Concurrent agent ceiling', 'The scheduler never runs more agents than the project allows.', 'medium', 'hard-block', 'Scheduler concurrency limit', 'Assignment dispatch', [R.PM], ['all'], [t('maxAgents', 'Concurrent agents per project', 6, 'agents')], OP, { mandatory: 'expenditure' }),
  p('PAR-002', 'parallel', 'Downstream work released only when dependencies accepted', 'An assignment starts once every upstream deliverable is accepted.', 'high', 'hard-block', 'Dependency graph gate', 'Assignment dispatch', [R.PM], ['all'], [], NONE),
  // Execution lifecycle
  p('EXE-001', 'lifecycle', 'Isolated branch per assignment', 'One branch per assignment, based on the integration branch.', 'medium', 'hard-block', 'Branch naming and base check', 'Pre-commit', IMPL, ['all'], [], NONE),
  p('EXE-002', 'lifecycle', 'Targeted changes over rewrites', 'Diffs replacing most of an existing file need a stated reason.', 'low', 'warning', 'Diff ratio check', 'Pre-merge CI', IMPL, ['all'], [t('maxRewrite', 'File replaced', 70, '%')], PMA, { triggers: 9 }),
  p('EXE-003', 'lifecycle', 'Deterministic tests before AI evaluation', 'Typecheck, lint and unit tests pass before any model-graded check runs.', 'high', 'hard-block', 'Pipeline stage ordering', 'Qualification', [R.QA], ['all'], [], NONE),
  // Context retrieval
  p('CTX-001', 'context', 'Assignment-relevant context only', 'Context starts from authorised paths, contracts and tagged decisions.', 'high', 'hard-block', 'Context builder allow-list', 'Context assembly', [R.ALL], ['all'], [t('maxContext', 'Default context budget', 48, 'K tokens')], PMA, { history: [v(2, '2025-05-30', 'Budget lowered from 64K to 48K.'), v(1, '2025-03-04', 'Initial policy.')], triggers: 14 }),
  p('CTX-002', 'context', 'Justified context expansion', 'Expansion beyond budget requires a one-line reason and PM agent approval.', 'medium', 'approval', 'Context expansion request', 'Context assembly', [R.ALL], ['all'], [t('maxExpansion', 'Expansion without approval', 8, 'K tokens')], PMA, { triggers: 21 }),
  p('CTX-003', 'context', 'Repeated context is summarised', 'Files loaded repeatedly across attempts are replaced with a compact summary.', 'low', 'monitoring', 'Context meter', 'Context assembly', [R.ALL], ['all'], [t('maxReloads', 'Reloads before summarising', 5, 'loads')], PMA, { triggers: 18 }),
  // Prompt efficiency
  p('PRE-001', 'prompt', 'Structured prompts from templates', 'Agent prompts are compiled from role templates and structured state, not free-form transcripts.', 'medium', 'hard-block', 'Prompt compiler', 'Runtime', [R.ALL], ['all'], [t('maxSystem', 'System prompt size', 3, 'K tokens')], PMA),
  p('PRE-002', 'prompt', 'Cache stable prompt prefixes', 'Role instructions and contracts are ordered first for input caching.', 'low', 'monitoring', 'Cache hit meter', 'Runtime', [R.ALL], ['all'], [t('minCacheHit', 'Cached input share', 40, '%', 'min')], PMA, { triggers: 4 }),
  // Model routing
  p('MRT-001', 'routing', 'Route by task complexity', 'Routine work uses economical models; architecture, security and state work use reasoning models.', 'medium', 'hard-block', 'Model router policy table', 'Assignment dispatch', [R.PM], ['all'], [], PMA),
  p('MRT-002', 'routing', 'Deterministic operations run as software', 'Formatting, type generation, migration diffs and installs never call a model.', 'medium', 'hard-block', 'Operation classifier', 'Runtime', [R.ALL], ['all'], [], NONE, { triggers: 31 }),
  p('MRT-003', 'routing', 'Escalate model tier only after validation failure', 'A stronger model is used once, after the preferred model fails validation.', 'low', 'warning', 'Model router', 'Runtime', [R.PM], ['all'], [t('maxEscalations', 'Tier escalations per assignment', 1, 'times')], PMA, { triggers: 6 }),
  // Budget enforcement
  p('BUD-001', 'budget', 'Assignment spend ceiling', 'The budget ledger stops model calls once an assignment reaches its ceiling.', 'critical', 'hard-block', 'Budget ledger hard stop', 'Runtime', [R.ALL], ['all'], [t('ceiling', 'Ceiling per assignment', 12, 'USD'), t('warnAt', 'Warn at', 80, '%')], OP, { mandatory: 'expenditure', triggers: 5 }),
  p('BUD-002', 'budget', 'Project budget authorisation', 'Projected spend beyond the authorised project budget pauses new dispatch.', 'critical', 'approval', 'Budget ledger projection', 'Assignment dispatch', [R.PM], ['all'], [t('pauseAt', 'Pause dispatch at', 95, '% of budget'), t('warnAt', 'Warn at', 85, '% of budget')], OP, { mandatory: 'expenditure', triggers: 4 }),
  p('BUD-003', 'budget', 'Organisation monthly limit', 'All projects stop dispatching at the organisation hard limit.', 'critical', 'hard-block', 'Organisation ledger', 'Assignment dispatch', [R.PM], ['all'], [t('limit', 'Monthly limit', 4000, 'USD')], NONE, { mandatory: 'expenditure' }),
  // Circuit breakers
  p('CBR-001', 'breakers', 'Bounded retries', 'No assignment exceeds the attempt limit without a human decision.', 'critical', 'hard-block', 'Attempt counter', 'Runtime', [R.ALL], ['all'], [t('maxAttempts', 'Attempts per assignment', 3, 'attempts')], OP, { mandatory: 'expenditure', triggers: 3 }),
  p('CBR-002', 'breakers', 'Repeated failure signature', 'Two failures with the same signature stop the assignment and escalate.', 'high', 'hard-block', 'Failure signature matcher', 'Runtime', [R.ALL], ['all'], [t('maxRepeats', 'Identical failures', 2, 'failures')], OP, { mandatory: 'expenditure', triggers: 2 }),
  p('CBR-003', 'breakers', 'Runaway token rate', 'Calls are throttled when token burn exceeds the rate limit.', 'high', 'hard-block', 'Rate governor', 'Runtime', [R.ALL], ['all'], [t('maxRate', 'Tokens per minute per agent', 120, 'K')], OP, { mandatory: 'expenditure', triggers: 1 }),
  // Security
  p('SEC-001', 'security', 'No secrets in source or context', 'Secrets are injected at runtime; commits and prompts are scanned.', 'critical', 'hard-block', 'Secret scanner (pre-commit + context)', 'Pre-commit', [R.ALL], ['all'], [], NONE, { mandatory: 'security', triggers: 1 }),
  p('SEC-002', 'security', 'Dependency vulnerability gate', 'High and critical CVEs block merge.', 'critical', 'hard-block', 'Dependency audit in CI', 'Pre-merge CI', IMPL, ['all'], [t('maxHigh', 'High CVEs allowed', 0, 'CVEs')], SE, { mandatory: 'security', triggers: 2 }),
  p('SEC-003', 'security', 'Authorisation boundary tests', 'Every endpoint has a cross-tenant denial test.', 'critical', 'hard-block', 'Authorisation suite', 'Qualification', [R.SEC, R.QA], ['backend', 'security', 'evaluation'], [t('coverage', 'Endpoints covered', 100, '%', 'min')], SE, { mandatory: 'security' }),
  p('SEC-004', 'security', 'Outbound network allow-list', 'Agent sandboxes reach package registries and approved APIs only.', 'high', 'hard-block', 'Sandbox egress firewall', 'Runtime', [R.ALL], ['all'], [], SE, { mandatory: 'security', triggers: 3 }),
  // Database access controls
  p('DBA-001', 'dbaccess', 'Row-level security on every table', 'Tables without RLS policies fail CI.', 'critical', 'hard-block', 'RLS coverage check', 'Pre-merge CI', [R.DB, R.SEC], ['database', 'security'], [], NONE, { mandatory: 'security' }),
  p('DBA-002', 'dbaccess', 'Service-role key server-only', 'The service-role key is unavailable to client bundles and agent sandboxes.', 'critical', 'hard-block', 'Bundle scan + secret scope', 'Pre-merge CI', [R.FE, R.BE], ['frontend', 'backend'], [], NONE, { mandatory: 'security' }),
  // Privacy
  p('PRV-001', 'privacy', 'Personal data minimised in prompts', 'Names, emails and identifiers are tokenised before model calls.', 'critical', 'hard-block', 'PII redaction middleware', 'Runtime', [R.AI, R.BE], ['ai', 'backend'], [], NONE, { mandatory: 'privacy', triggers: 2 }),
  p('PRV-002', 'privacy', 'Production data never in agent context', 'Agents work against synthetic or masked data only.', 'critical', 'hard-block', 'Environment-scoped credentials', 'Context assembly', [R.ALL], ['all'], [], NONE, { mandatory: 'privacy' }),
  p('PRV-003', 'privacy', 'Data subject deletion supported', 'Every table holding personal data is covered by the deletion job.', 'high', 'hard-block', 'Deletion coverage test', 'Qualification', [R.DB, R.QA], ['database', 'evaluation'], [], OP, { mandatory: 'privacy' }),
  // Deterministic qualification
  p('DQL-001', 'detqual', 'Typecheck, lint and unit tests pass', 'Mandatory deterministic gates on every accepted assignment.', 'high', 'hard-block', 'CI required checks', 'Pre-merge CI', IMPL, ['all'], [t('minCoverage', 'Line coverage on changed files', 80, '%', 'min')], OP),
  p('DQL-002', 'detqual', 'Contract tests per consumer', 'Every contract consumer has a passing contract test.', 'high', 'hard-block', 'Contract test runner', 'Qualification', [R.QA], ['evaluation'], [], SA),
  // Independent evaluation
  p('IEV-001', 'indeval', 'Evaluator independence', 'The qualification agent never evaluates work it helped build, and has no write access.', 'critical', 'hard-block', 'Evaluator assignment rule + read-only token', 'Qualification', [R.QA], ['evaluation'], [], NONE, { mandatory: 'authority' }),
  p('IEV-002', 'indeval', 'Evaluate the integrated commit', 'Suites run against the exact integrated commit that will be released.', 'high', 'hard-block', 'Commit pin in suite manifest', 'Qualification', [R.QA], ['evaluation'], [], NONE),
  p('IEV-003', 'indeval', 'Bounded corrective assignments', 'A failure may generate one corrective assignment with a scoped budget.', 'medium', 'approval', 'Correction generator', 'Qualification', [R.QA, R.PM], ['evaluation', 'correction'], [t('maxBudget', 'Correction budget', 5, 'USD'), t('maxFiles', 'Files in scope', 3, 'files')], PMA, { triggers: 8 }),
  // AI intelligence quality
  p('AIQ-001', 'aiquality', 'Golden-set accuracy gate', 'AI features must meet the golden-set threshold before release.', 'high', 'hard-block', 'Eval harness gate', 'Qualification', [R.AI, R.QA], ['ai', 'evaluation'], [t('minAccuracy', 'Golden-set accuracy', 98, '%', 'min')], OP, { triggers: 1 }),
  p('AIQ-002', 'aiquality', 'Evidence on every extraction', 'Extracted fields carry an evidence span; unsupported fields are rejected.', 'medium', 'hard-block', 'Extraction validator', 'Runtime', [R.AI], ['ai'], [t('minConfidence', 'Minimum confidence', 0.8, 'score', 'min')], SA),
  p('AIQ-003', 'aiquality', 'Bias review for people-affecting models', 'Ranking or scoring of people needs a bias report signed off by the operator.', 'critical', 'approval', 'Bias report requirement', 'Pre-release', [R.AI, R.QA], ['ai', 'evaluation'], [t('maxDisparity', 'Selection-rate disparity', 0.8, 'ratio', 'min')], OP),
  // Source control
  p('SCM-001', 'scm', 'Protected integration and main branches', 'Direct pushes are refused; merges need passing checks.', 'critical', 'hard-block', 'GitHub branch protection', 'Pre-merge CI', [R.ALL], ['all'], [], NONE, { mandatory: 'authority' }),
  p('SCM-002', 'scm', 'Conventional commits referencing assignment', 'Commit messages include the assignment ID.', 'low', 'warning', 'Commit-msg hook', 'Pre-commit', IMPL, ['all'], [], PMA, { triggers: 4 }),
  // Design compliance
  p('DSN-001', 'design', 'Match approved design', 'Visual diff against the approved Magic Patterns frame; deviations raised for approval.', 'medium', 'approval', 'Visual diff against design frame', 'Qualification', [R.FE, R.DI], ['frontend'], [t('maxDiff', 'Pixel difference tolerated', 4, '%')], OP, { triggers: 3 }),
  p('DSN-002', 'design', 'Design tokens only', 'Colours, spacing and type come from the imported token set.', 'low', 'warning', 'Stylelint token rule', 'Pre-commit', [R.FE, R.DI], ['frontend'], [], PMA, { triggers: 6 }),
  // Release management
  p('REL-001', 'release', 'Release blocked until mandatory suites pass', 'Production release is refused while any mandatory suite is failing or blocked.', 'critical', 'hard-block', 'Release gate', 'Pre-release', [R.REL], ['release'], [], NONE, { mandatory: 'authority', triggers: 1 }),
  p('REL-002', 'release', 'Rollback plan verified', 'A tested rollback plan exists before deploy.', 'high', 'hard-block', 'Release checklist', 'Pre-release', [R.REL], ['release'], [], OP),
  // Post-release maintenance
  p('OPS-001', 'postrelease', 'Post-deploy health check', 'Error rate and latency checked after deploy; breaches roll back automatically.', 'high', 'hard-block', 'Vercel health probe + auto-rollback', 'Post-release', [R.REL], ['release'], [t('maxErrorRate', 'Error rate', 1, '%'), t('window', 'Observation window', 30, 'min', 'min')], OP),
  p('OPS-002', 'postrelease', 'Regression suite on every hotfix', 'Hotfixes run the full regression suite.', 'medium', 'hard-block', 'CI required checks', 'Pre-release', [R.QA, R.REL], ['release', 'correction'], [], OP),
  // Engineering efficiency
  p('EFF-001', 'efficiency', 'Retry cost tracked', 'Spend on failed attempts reported per project.', 'low', 'monitoring', 'Cost ledger', 'Runtime', [R.PM], ['all'], [t('warnShare', 'Retry share of spend', 15, '%')], PMA, { triggers: 3 }),
  p('EFF-002', 'efficiency', 'Human intervention budget', 'Interventions per build are tracked against target.', 'low', 'monitoring', 'Decision register meter', 'Runtime', [R.PM], ['all'], [t('maxInterventions', 'Interventions per build', 8, 'decisions')], PMA),
  // Continuous improvement
  p('CIM-001', 'improvement', 'Recurring violations become standards', 'A violation recurring across three projects proposes a new policy or capability.', 'low', 'monitoring', 'Violation pattern miner', 'Post-release', [R.PM, R.ARCH], ['all'], [t('minProjects', 'Projects before proposal', 3, 'projects', 'max')], OP, { triggers: 2 }),
  p('CIM-002', 'improvement', 'Corrections feed the capability library', 'Accepted corrections to capabilities are proposed upstream as new versions.', 'low', 'monitoring', 'Capability diff detector', 'Post-release', [R.ARCH], ['all'], [], SA),
]

// ── Overlays ──────────────────────────────────────────────────────────────────

export type OverlayEntry = { mode?: PolicyMode; thresholds?: Record<string, number>; note: string; by: string; at: string }
export type Overlays = Record<string, Record<string, OverlayEntry>>

export const OVERLAYS: Overlays = {
  synq: {
    'BUD-001': { thresholds: { ceiling: 8 }, note: 'Tighter ceiling; most Synq assignments close under $6.', by: 'J. Morgan', at: '2025-06-11' },
    'PRV-001': { thresholds: {}, mode: 'hard-block', note: 'Card and travel data — no change to mode, recorded for audit.', by: 'J. Morgan', at: '2025-06-11' },
    'DSN-001': { thresholds: { maxDiff: 2 }, note: 'Client-facing dashboards must match prototype closely.', by: 'J. Morgan', at: '2025-06-11' },
  },
  thepmnow: {
    'CBR-001': { thresholds: { maxAttempts: 2 }, note: 'Qualification overruns; fail fast to the operator.', by: 'J. Morgan', at: '2025-06-10' },
    'AIQ-001': { thresholds: { minAccuracy: 98.5 }, note: 'Executive summaries are customer-visible.', by: 'J. Morgan', at: '2025-06-10' },
  },
  adaptihire: {
    'AIQ-003': { mode: 'hard-block', note: 'Hiring decisions: bias report is a hard gate, not an approval.', by: 'J. Morgan', at: '2025-06-12' },
    'PRV-003': { note: 'Candidate deletion within 30 days of request (recorded).', by: 'J. Morgan', at: '2025-06-12' },
    'CTX-001': { thresholds: { maxContext: 32 }, note: 'Smaller context while architecture is in flux.', by: 'J. Morgan', at: '2025-06-12' },
  },
  barrelhopper: {
    'DOC-001': { mode: 'monitoring', note: 'Maintenance mode; documentation length tracked only.', by: 'J. Morgan', at: '2025-06-09' },
    'OPS-001': { thresholds: { window: 60 }, note: 'Longer observation after 1.0.0 launch.', by: 'J. Morgan', at: '2025-06-09' },
  },
}

/** Returns why a change would weaken a mandatory policy, or null if it is allowed. */
export function weakeningReason(policy: Policy, change: { mode?: PolicyMode; thresholds?: Record<string, number> }): string | null {
  if (!policy.mandatory) return null
  const cls = MANDATORY_LABEL[policy.mandatory].toLowerCase()
  if (change.mode && MODE_META[change.mode].rank < MODE_META[policy.mode].rank) {
    return `${policy.id} is a mandatory ${cls} policy. A project overlay can tighten it but cannot lower it from ${MODE_META[policy.mode].label} to ${MODE_META[change.mode].label}.`
  }
  for (const th of policy.thresholds) {
    const next = change.thresholds?.[th.key]
    if (next === undefined) continue
    const looser = th.dir === 'max' ? next > th.value : next < th.value
    if (looser) {
      return `${policy.id} is a mandatory ${cls} policy. “${th.label}” can only move ${th.dir === 'max' ? 'down from' : 'up from'} the organisation value of ${th.value} ${th.unit}.`
    }
  }
  return null
}

// ── Exceptions ────────────────────────────────────────────────────────────────

export type ExceptionStatus = 'pending' | 'approved' | 'rejected' | 'expired'
export type AuditEntry = { at: string; actor: string; text: string }

export type PolicyException = {
  id: string
  policyId: string
  projectId: string
  assignmentId: string
  requestedBy: string
  justification: string
  durationHours: number
  authority: string
  status: ExceptionStatus
  requestedAt: string
  /** Simulated cost or timeline impact. */
  impact: string
  trail: AuditEntry[]
}

export const EXCEPTIONS: PolicyException[] = [
  {
    id: 'EX-0142',
    policyId: 'BUD-001',
    projectId: 'synq',
    assignmentId: 'ai-02',
    requestedBy: 'Product Manager agent',
    justification: 'Multi-objective fare scoring needs two more calibration runs on o3. Projected $4.20 above the $8 Synq ceiling; the alternative is re-scoping to a single objective, which drops PRD requirement SYN-R14.',
    durationHours: 12,
    authority: 'Operator',
    status: 'pending',
    requestedAt: '2025-06-12T10:48:00Z',
    impact: '+$4.20 · no timeline change',
    trail: [
      { at: '2025-06-12T10:46:00Z', actor: 'Budget ledger', text: 'Hard stop at $8.00 on ai-02 (BUD-001 · Synq overlay).' },
      { at: '2025-06-12T10:48:00Z', actor: 'Product Manager agent', text: 'Requested 12 h exception with calibration evidence.' },
    ],
  },
  {
    id: 'EX-0141',
    policyId: 'CTX-001',
    projectId: 'adaptihire',
    assignmentId: 'ar-02',
    requestedBy: 'Solution Architect',
    justification: 'Résumé parsing decision compares three capability versions; needs 52K tokens against the 32K AdaptiHire budget for this one assignment.',
    durationHours: 4,
    authority: 'Product Manager agent',
    status: 'pending',
    requestedAt: '2025-06-12T10:22:00Z',
    impact: '+$0.38 · saves ~1 h',
    trail: [
      { at: '2025-06-12T10:21:00Z', actor: 'Context builder', text: 'Refused 52K context (budget 32K).' },
      { at: '2025-06-12T10:22:00Z', actor: 'Solution Architect', text: 'Requested exception with file list.' },
    ],
  },
  {
    id: 'EX-0140',
    policyId: 'MOD-002',
    projectId: 'thepmnow',
    assignmentId: 'be-04',
    requestedBy: 'Backend Engineer',
    justification: 'Generated OpenAPI client is 1,140 lines; splitting would diverge from the generator.',
    durationHours: 720,
    authority: 'Solution Architect',
    status: 'approved',
    requestedAt: '2025-06-11T14:05:00Z',
    impact: 'None',
    trail: [
      { at: '2025-06-11T14:03:00Z', actor: 'Module size scan', text: 'Flagged api-client.ts (1,140 lines).' },
      { at: '2025-06-11T14:05:00Z', actor: 'Backend Engineer', text: 'Requested 30-day exception.' },
      { at: '2025-06-11T14:31:00Z', actor: 'Solution Architect', text: 'Approved: generated file, excluded from agent context.' },
    ],
  },
  {
    id: 'EX-0139',
    policyId: 'SEC-002',
    projectId: 'thepmnow',
    assignmentId: 'int-02',
    requestedBy: 'Integration Engineer',
    justification: 'High CVE in transitive dependency of the Jira SDK; no patched version yet.',
    durationHours: 72,
    authority: 'Security Engineer',
    status: 'rejected',
    requestedAt: '2025-06-11T09:12:00Z',
    impact: 'Delays int-02 ~3 h',
    trail: [
      { at: '2025-06-11T09:10:00Z', actor: 'Dependency audit', text: 'Blocked merge: CVE-2025-31842 (high).' },
      { at: '2025-06-11T09:12:00Z', actor: 'Integration Engineer', text: 'Requested 72 h exception.' },
      { at: '2025-06-11T09:40:00Z', actor: 'Security Engineer', text: 'Rejected: call the REST API directly instead of the SDK.' },
      { at: '2025-06-11T12:55:00Z', actor: 'Integration Engineer', text: 'Removed SDK; merge passed.' },
    ],
  },
  {
    id: 'EX-0138',
    policyId: 'DSN-001',
    projectId: 'synq',
    assignmentId: 'fe-03',
    requestedBy: 'Frontend Engineer',
    justification: 'Mobile spend table condensed from 5 to 3 columns for legibility at 390px.',
    durationHours: 168,
    authority: 'Operator',
    status: 'approved',
    requestedAt: '2025-06-10T16:20:00Z',
    impact: 'None',
    trail: [
      { at: '2025-06-10T16:18:00Z', actor: 'Visual diff', text: '6.1% difference on spend table at 390px.' },
      { at: '2025-06-10T16:20:00Z', actor: 'Frontend Engineer', text: 'Requested exception with screenshots.' },
      { at: '2025-06-10T17:02:00Z', actor: 'J. Morgan', text: 'Approved for mobile only.' },
    ],
  },
  {
    id: 'EX-0131',
    policyId: 'EXE-002',
    projectId: 'barrelhopper',
    assignmentId: 'fe-02',
    requestedBy: 'Frontend Engineer',
    justification: 'Card component replaced wholesale by design import.',
    durationHours: 24,
    authority: 'Product Manager agent',
    status: 'expired',
    requestedAt: '2025-06-08T11:00:00Z',
    impact: 'None',
    trail: [
      { at: '2025-06-08T11:00:00Z', actor: 'Frontend Engineer', text: 'Requested exception.' },
      { at: '2025-06-08T11:01:00Z', actor: 'Product Manager agent', text: 'Approved for 24 h.' },
      { at: '2025-06-09T11:01:00Z', actor: 'Policy engine', text: 'Exception expired.' },
    ],
  },
]

// ── Enforcement events ────────────────────────────────────────────────────────

export type EventOutcome = 'blocked' | 'held' | 'warned' | 'recorded' | 'corrected' | 'excepted'
export type EventKind = 'violation' | 'duplication' | 'scope' | 'budget' | 'context' | 'correction' | 'exception'

export type EnforcementEvent = {
  id: string
  at: string
  policyId: string
  projectId: string
  assignmentId?: string
  outcome: EventOutcome
  kind: EventKind
  text: string
}

export const OUTCOME_META: Record<EventOutcome, { label: string; tone: 'err' | 'warn' | 'review' | 'idle' | 'ok' | 'run' }> = {
  blocked: { label: 'Blocked', tone: 'err' },
  held: { label: 'Held for approval', tone: 'warn' },
  warned: { label: 'Warned', tone: 'review' },
  recorded: { label: 'Recorded', tone: 'idle' },
  corrected: { label: 'Auto-corrected', tone: 'ok' },
  excepted: { label: 'Exception applied', tone: 'run' },
}

export const EVENTS: EnforcementEvent[] = [
  { id: 'ev-61', at: '2025-06-12T11:12:00Z', policyId: 'MOD-001', projectId: 'synq', assignmentId: 'be-03', outcome: 'blocked', kind: 'duplication', text: 'Second implementation of rewards-rate calculation (similarity 0.91 to domain/rewards.ts). Merge refused.' },
  { id: 'ev-60', at: '2025-06-12T11:04:00Z', policyId: 'MRT-002', projectId: 'synq', assignmentId: 'db-03', outcome: 'corrected', kind: 'correction', text: 'Type generation requested from model; re-routed to supabase gen types.' },
  { id: 'ev-59', at: '2025-06-12T10:46:00Z', policyId: 'BUD-001', projectId: 'synq', assignmentId: 'ai-02', outcome: 'blocked', kind: 'budget', text: 'Assignment reached $8.00 ceiling; model calls stopped. Exception EX-0142 requested.' },
  { id: 'ev-58', at: '2025-06-12T10:21:00Z', policyId: 'CTX-001', projectId: 'adaptihire', assignmentId: 'ar-02', outcome: 'blocked', kind: 'context', text: 'Context of 52K refused against 32K budget.' },
  { id: 'ev-57', at: '2025-06-12T10:02:00Z', policyId: 'PRD-002', projectId: 'adaptihire', assignmentId: 'be-01', outcome: 'held', kind: 'scope', text: 'Candidate self-scheduling endpoint not in PRD v2. Held; operator rejected at 10:15.' },
  { id: 'ev-56', at: '2025-06-12T09:45:00Z', policyId: 'CBR-002', projectId: 'synq', assignmentId: 'int-02', outcome: 'blocked', kind: 'violation', text: 'Identical webhook signature failure on attempts 1 and 2. Third attempt stopped; escalated.' },
  { id: 'ev-55', at: '2025-06-12T09:20:00Z', policyId: 'DBG-001', projectId: 'synq', assignmentId: 'db-03', outcome: 'held', kind: 'violation', text: 'transactions.amount float8 → numeric(14,2) on 18,422 rows. Held for operator.' },
  { id: 'ev-54', at: '2025-06-12T08:58:00Z', policyId: 'CTX-003', projectId: 'thepmnow', assignmentId: 'qa-01', outcome: 'corrected', kind: 'context', text: 'summary-prompts.md loaded 6 times; replaced with 380-token summary.' },
  { id: 'ev-53', at: '2025-06-12T08:31:00Z', policyId: 'REU-001', projectId: 'adaptihire', assignmentId: 'ai-01', outcome: 'corrected', kind: 'duplication', text: 'Planned new PDF parser; library match Document Ingestion 2.1.4 (0.92). Plan rewritten to reuse.' },
  { id: 'ev-52', at: '2025-06-12T08:15:00Z', policyId: 'AIQ-001', projectId: 'thepmnow', assignmentId: 'qa-01', outcome: 'blocked', kind: 'violation', text: 'Summary quality 93.3% below 98.5% gate. Release held.' },
  { id: 'ev-51', at: '2025-06-12T07:40:00Z', policyId: 'EXE-002', projectId: 'synq', assignmentId: 'fe-04', outcome: 'warned', kind: 'violation', text: 'Rewrote 82% of TripCard.tsx; reason requested.' },
  { id: 'ev-50', at: '2025-06-12T07:05:00Z', policyId: 'ASG-001', projectId: 'synq', assignmentId: 'fe-04', outcome: 'blocked', kind: 'violation', text: 'Write to packages/contracts/itinerary refused; outside authorised paths.' },
  { id: 'ev-49', at: '2025-06-11T21:30:00Z', policyId: 'BUD-002', projectId: 'thepmnow', outcome: 'held', kind: 'budget', text: 'Projected spend 96% of $380. New dispatch paused pending operator.' },
  { id: 'ev-48', at: '2025-06-11T16:40:00Z', policyId: 'SEC-004', projectId: 'synq', assignmentId: 'int-01', outcome: 'blocked', kind: 'violation', text: 'Egress to api.unknown-fares.io refused by sandbox firewall.' },
  { id: 'ev-47', at: '2025-06-11T14:31:00Z', policyId: 'MOD-002', projectId: 'thepmnow', assignmentId: 'be-04', outcome: 'excepted', kind: 'exception', text: 'EX-0140 applied to api-client.ts.' },
  { id: 'ev-46', at: '2025-06-11T11:10:00Z', policyId: 'PRV-001', projectId: 'adaptihire', assignmentId: 'ai-01', outcome: 'corrected', kind: 'correction', text: '14 candidate names tokenised before extraction call.' },
  { id: 'ev-45', at: '2025-06-11T09:10:00Z', policyId: 'SEC-002', projectId: 'thepmnow', assignmentId: 'int-02', outcome: 'blocked', kind: 'violation', text: 'CVE-2025-31842 (high) in transitive dependency. Merge refused.' },
  { id: 'ev-44', at: '2025-06-10T15:22:00Z', policyId: 'PRD-002', projectId: 'synq', assignmentId: 'fe-05', outcome: 'held', kind: 'scope', text: 'Loyalty points page not in PRD v3. Operator rejected.' },
]

/** 30-day governance totals. Simulated. */
export const GOVERNANCE_30D = {
  blocked: 47,
  exceptionsApproved: 9,
  duplication: 12,
  scopeRejected: 6,
  budgetInterventions: 9,
  contextOverheadPct: 14,
  contextOverheadPrev: 21,
  corrections: 31,
  /** Last 6 weeks, oldest first. */
  blockedTrend: [14, 11, 12, 9, 8, 7],
  correctionTrend: [3, 5, 6, 7, 8, 9],
  savedUsd: 612,
}

// ── State ─────────────────────────────────────────────────────────────────────

type PolicyState = {
  policies: Policy[]
  overlays: Overlays
  exceptions: PolicyException[]
  events: EnforcementEvent[]
}

export const policyStore = createStore<PolicyState>({ policies: POLICIES, overlays: OVERLAYS, exceptions: EXCEPTIONS, events: EVENTS })

export const usePolicies = () => useStore(policyStore, (s) => s.policies)
export const useOverlays = () => useStore(policyStore, (s) => s.overlays)
export const useExceptions = () => useStore(policyStore, (s) => s.exceptions)
export const useEnforcementEvents = () => useStore(policyStore, (s) => s.events)

/** Organisation policy with a project's overlay applied. */
export type EffectivePolicy = Policy & { overlay?: OverlayEntry; orgMode: PolicyMode }

export function applyOverlay(policy: Policy, overlay?: OverlayEntry): EffectivePolicy {
  if (!overlay) return { ...policy, orgMode: policy.mode }
  return {
    ...policy,
    orgMode: policy.mode,
    overlay,
    mode: overlay.mode ?? policy.mode,
    thresholds: policy.thresholds.map((th) => (overlay.thresholds?.[th.key] !== undefined ? { ...th, value: overlay.thresholds[th.key] } : th)),
  }
}

export function assignmentTypeOf(typeOrId: string): AssignmentType | undefined {
  if ((Object.keys(TYPE_LABEL) as string[]).includes(typeOrId)) return typeOrId as AssignmentType
  const prefix = typeOrId.toLowerCase().split(/[-_]/)[0]
  return PREFIX_TYPE[prefix]
}

function selectForProject(s: PolicyState, projectId?: string): EffectivePolicy[] {
  const o = projectId ? s.overlays[projectId] ?? {} : {}
  return s.policies.map((p) => applyOverlay(p, o[p.id]))
}

function selectForAssignment(s: PolicyState, typeOrId: string, agentRole?: string, projectId?: string): EffectivePolicy[] {
  const type = assignmentTypeOf(typeOrId)
  return selectForProject(s, projectId).filter((p) => {
    const typeOk = p.types[0] === 'all' || (type ? (p.types as AssignmentType[]).includes(type) : false)
    const roleOk = !agentRole || p.roles.includes(R.ALL) || p.roles.includes(agentRole)
    return typeOk && roleOk
  })
}

/** Non-hook: effective policies for a project (org defaults + overlay). */
export const policiesForProject = (projectId: string) => selectForProject(policyStore.get(), projectId)

/** Non-hook: policies governing an assignment. `typeOrId` may be a type ('backend'), workstream ('be') or assignment id ('be-03'). */
export const policiesForAssignment = (typeOrId: string, agentRole?: string, projectId?: string) =>
  selectForAssignment(policyStore.get(), typeOrId, agentRole, projectId)

export function useProjectPolicies(projectId: string) {
  const s = useStore(policyStore, (x) => x)
  return selectForProject(s, projectId)
}

export function useAssignmentPolicies(typeOrId: string, agentRole?: string, projectId?: string) {
  const s = useStore(policyStore, (x) => x)
  return selectForAssignment(s, typeOrId, agentRole, projectId)
}

/** Exceptions currently in force for a project / assignment. */
export const activeExceptions = (projectId: string, assignmentId?: string) =>
  policyStore.get().exceptions.filter((e) => e.status === 'approved' && e.projectId === projectId && (!assignmentId || e.assignmentId === assignmentId))

export const eventsFor = (projectId: string, assignmentId?: string) =>
  policyStore.get().events.filter((e) => e.projectId === projectId && (!assignmentId || e.assignmentId === assignmentId))

export function updatePolicy(id: string, patch: Partial<Pick<Policy, 'mode' | 'thresholds' | 'exceptionAuthority' | 'severity'>>, change: string) {
  policyStore.set((s) => ({
    policies: s.policies.map((p) =>
      p.id === id ? { ...p, ...patch, version: p.version + 1, history: [v(p.version + 1, '2025-06-12', change), ...p.history] } : p,
    ),
  }))
}

/** Applies an overlay entry, unless it would weaken a mandatory policy. */
export function setOverlay(projectId: string, policyId: string, entry: OverlayEntry | null): { ok: true } | { ok: false; reason: string } {
  const policy = policyStore.get().policies.find((p) => p.id === policyId)
  if (!policy) return { ok: false, reason: 'Unknown policy.' }
  if (entry) {
    const reason = weakeningReason(policy, entry)
    if (reason) return { ok: false, reason }
  }
  policyStore.set((s) => {
    const proj = { ...(s.overlays[projectId] ?? {}) }
    if (entry) proj[policyId] = entry
    else delete proj[policyId]
    return { overlays: { ...s.overlays, [projectId]: proj } }
  })
  return { ok: true }
}

export function decideException(id: string, decision: 'approved' | 'rejected', note: string) {
  policyStore.set((s) => ({
    exceptions: s.exceptions.map((e) =>
      e.id === id
        ? {
            ...e,
            status: decision,
            trail: [...e.trail, { at: '2025-06-12T11:30:00Z', actor: 'J. Morgan', text: `${decision === 'approved' ? 'Approved' : 'Rejected'}${note ? `: ${note}` : '.'}` }],
          }
        : e,
    ),
    events:
      decision === 'approved'
        ? [
            {
              id: `ev-x-${id}`,
              at: '2025-06-12T11:30:00Z',
              policyId: s.exceptions.find((e) => e.id === id)!.policyId,
              projectId: s.exceptions.find((e) => e.id === id)!.projectId,
              assignmentId: s.exceptions.find((e) => e.id === id)!.assignmentId,
              outcome: 'excepted' as const,
              kind: 'exception' as const,
              text: `${id} approved by operator.`,
            },
            ...s.events,
          ]
        : s.events,
  }))
}

export function requestException(e: Omit<PolicyException, 'id' | 'status' | 'requestedAt' | 'trail' | 'impact'> & { impact?: string }) {
  policyStore.set((s) => {
    const id = `EX-0${143 + s.exceptions.length - EXCEPTIONS.length}`
    return {
      exceptions: [
        {
          ...e,
          id,
          impact: e.impact ?? 'To be assessed',
          status: 'pending',
          requestedAt: '2025-06-12T11:30:00Z',
          trail: [{ at: '2025-06-12T11:30:00Z', actor: e.requestedBy, text: `Requested ${e.durationHours} h exception.` }],
        },
        ...s.exceptions,
      ],
    }
  })
}

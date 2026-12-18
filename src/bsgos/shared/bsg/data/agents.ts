import { createStore, useStore } from '../store'
import type { WorkStatus } from '../ui/Status'

/** Specialised engineering agents. Performance figures are simulated. */

export type Authority = 'propose' | 'execute' | 'merge' | 'release'

export type AgentConfig = {
  authority: Authority
  primaryModel: string
  fallbackModel: string
  maxSpendPerAssignment: number
  maxAttempts: number
  permissions: Record<string, boolean>
  restrictions: string[]
  escalations: { id: string; when: string; to: string; on: boolean }[]
}

export type Agent = {
  id: string
  role: string
  summary: string
  responsibilities: string[]
  tools: string[]
  standards: string[]
  active: { projectId: string; id: string; title: string; status: WorkStatus }[]
  accepted30d: number
  avgCostPerAccepted: number
  failureRate: number
  correctionRate: number
  avgDurationMin: number
  /** Accepted assignments per week, oldest first. */
  trend: number[]
  config: AgentConfig
}

export const AUTHORITY_LABEL: Record<Authority, { label: string; hint: string }> = {
  propose: { label: 'Propose only', hint: 'Produces plans and reviews; changes nothing.' },
  execute: { label: 'Execute on branch', hint: 'Commits to its own assignment branch.' },
  merge: { label: 'Merge to integration', hint: 'Merges accepted work into the integration branch.' },
  release: { label: 'Deploy with authorisation', hint: 'Deploys once a human has authorised the release.' },
}

export const PERMISSION_LABEL: Record<string, string> = {
  readRepo: 'Read authorised repository paths',
  writeBranch: 'Commit to assignment branch',
  mergeIntegration: 'Merge to integration branch',
  migrateStaging: 'Apply migrations to staging',
  migrateProduction: 'Apply migrations to production',
  deployPreview: 'Deploy preview environments',
  deployProduction: 'Deploy to production',
  createAssignments: 'Create and assign work',
  network: 'Outbound network (package registries only)',
}

const perms = (on: string[]) => Object.fromEntries(Object.keys(PERMISSION_LABEL).map((k) => [k, on.includes(k)]))

const esc = (items: [string, string][]) => items.map(([when, to], i) => ({ id: `e${i}`, when, to, on: true }))

const BASE_ESC: [string, string][] = [
  ['Same failure signature twice', 'Product Manager'],
  ['Spend reaches 80% of assignment budget', 'Product Manager'],
  ['Change touches a file it does not own', 'Solution Architect'],
]

const cfg = (c: Partial<AgentConfig> & Pick<AgentConfig, 'primaryModel' | 'fallbackModel'>): AgentConfig => ({
  authority: 'execute',
  maxSpendPerAssignment: 8,
  maxAttempts: 3,
  permissions: perms(['readRepo', 'writeBranch', 'network']),
  restrictions: ['Writes only inside authorised paths', 'No production credentials'],
  escalations: esc(BASE_ESC),
  ...c,
})

export const AGENTS: Agent[] = [
  {
    id: 'pm',
    role: 'Product Manager',
    summary: 'Interprets the PRD, decomposes work, routes models and activates downstream assignments.',
    responsibilities: [
      'Interpret the approved PRD and acceptance criteria',
      'Decompose requirements into bounded assignments',
      'Maintain the dependency graph and activate eligible work',
      'Select models by complexity',
      'Reconcile conflicting engineering decisions',
      'Raise exceptions that need human authorisation',
    ],
    tools: ['Project state API', 'Assignment planner', 'Capability search', 'Decision register', 'Cost ledger'],
    standards: ['R-015', 'R-022', 'R-027', 'R-028'],
    active: [
      { projectId: 'synq', id: 'PM-01', title: 'Engineering coordination', status: 'executing' },
      { projectId: 'thepmnow', id: 'PM-01', title: 'Qualification triage', status: 'blocked' },
      { projectId: 'adaptihire', id: 'PM-01', title: 'Architecture decomposition', status: 'review' },
      { projectId: 'barrelhopper', id: 'PM-01', title: 'Engineering coordination', status: 'executing' },
    ],
    accepted30d: 18,
    avgCostPerAccepted: 3.1,
    failureRate: 0.02,
    correctionRate: 0.06,
    avgDurationMin: 22,
    trend: [3, 4, 5, 6],
    config: cfg({
      authority: 'merge',
      primaryModel: 'o3',
      fallbackModel: 'gpt-4.1',
      maxSpendPerAssignment: 25,
      permissions: perms(['readRepo', 'createAssignments', 'mergeIntegration']),
      restrictions: ['Cannot write source code', 'Cannot raise a budget above the authorised amount'],
      escalations: esc([
        ['Projected spend exceeds 90% of project budget', 'Operator'],
        ['Scope change against approved PRD', 'Operator'],
        ['Two agents disagree on a contract', 'Solution Architect'],
      ]),
    }),
  },
  {
    id: 'architect',
    role: 'Solution Architect',
    summary: 'Owns service boundaries, contracts and architecture decisions.',
    responsibilities: ['Propose architecture and contracts', 'Review boundary changes', 'Grant architecture exceptions', 'Keep ARCHITECTURE.md current'],
    tools: ['Repository read', 'Contract editor', 'Capability search', 'Decision register'],
    standards: ['R-001', 'R-002', 'R-003', 'R-004', 'R-005', 'R-014'],
    active: [{ projectId: 'adaptihire', id: 'ARC-02', title: 'Candidate data contracts', status: 'review' }],
    accepted30d: 9,
    avgCostPerAccepted: 6.4,
    failureRate: 0.0,
    correctionRate: 0.11,
    avgDurationMin: 48,
    trend: [2, 2, 3, 2],
    config: cfg({ primaryModel: 'o3', fallbackModel: 'gpt-4.1', maxSpendPerAssignment: 20, maxAttempts: 2 }),
  },
  {
    id: 'design',
    role: 'Design Integration Engineer',
    summary: 'Imports approved Magic Patterns frames and maps them to components and tokens.',
    responsibilities: ['Import approved design artifacts', 'Map frames to components', 'Report design deviations'],
    tools: ['Magic Patterns import', 'Repository write (branch)', 'Visual diff'],
    standards: ['R-003', 'R-024'],
    active: [{ projectId: 'barrelhopper', id: 'DI-02', title: 'Pairing screen tokens', status: 'executing' }],
    accepted30d: 14,
    avgCostPerAccepted: 0.92,
    failureRate: 0.04,
    correctionRate: 0.14,
    avgDurationMin: 26,
    trend: [3, 4, 3, 4],
    config: cfg({ primaryModel: 'gpt-4.1-mini', fallbackModel: 'gpt-4.1', maxSpendPerAssignment: 4 }),
  },
  {
    id: 'frontend',
    role: 'Frontend Engineer',
    summary: 'Builds UI and client state against approved designs and contracts.',
    responsibilities: ['Implement screens and components', 'Wire to service contracts', 'Write component tests'],
    tools: ['Repository write (branch)', 'Browser runner', 'Vercel preview'],
    standards: ['R-003', 'R-005', 'R-023', 'R-024', 'R-026'],
    active: [
      { projectId: 'synq', id: 'FE-04', title: 'Trip savings dashboard', status: 'executing' },
      { projectId: 'synq', id: 'FE-05', title: 'Receipt review queue', status: 'queued' },
      { projectId: 'barrelhopper', id: 'FE-03', title: 'Recommendation cards', status: 'review' },
    ],
    accepted30d: 31,
    avgCostPerAccepted: 1.12,
    failureRate: 0.06,
    correctionRate: 0.16,
    avgDurationMin: 34,
    trend: [6, 8, 9, 8],
    config: cfg({ primaryModel: 'gpt-4.1-mini', fallbackModel: 'gpt-4.1', maxSpendPerAssignment: 5, permissions: perms(['readRepo', 'writeBranch', 'deployPreview', 'network']) }),
  },
  {
    id: 'backend',
    role: 'Backend Engineer',
    summary: 'Implements services, endpoints and workflows behind shared contracts.',
    responsibilities: ['Implement services and endpoints', 'Integrate reusable capabilities', 'Write unit and contract tests'],
    tools: ['Repository write (branch)', 'Supabase staging', 'Test runner'],
    standards: ['R-001', 'R-002', 'R-004', 'R-023', 'R-026'],
    active: [
      { projectId: 'synq', id: 'BE-05', title: 'Fare optimisation service', status: 'blocked' },
      { projectId: 'adaptihire', id: 'BE-01', title: 'Pipeline stages', status: 'queued' },
    ],
    accepted30d: 27,
    avgCostPerAccepted: 1.94,
    failureRate: 0.07,
    correctionRate: 0.12,
    avgDurationMin: 41,
    trend: [5, 7, 7, 8],
    config: cfg({ primaryModel: 'gpt-4.1', fallbackModel: 'o4-mini', permissions: perms(['readRepo', 'writeBranch', 'migrateStaging', 'network']) }),
  },
  {
    id: 'database',
    role: 'Database Engineer',
    summary: 'Owns schema, migrations and row-level security.',
    responsibilities: ['Design schema and migrations', 'Generate RLS policies', 'Maintain schema reference'],
    tools: ['Supabase staging', 'Migration diff', 'Repository write (branch)'],
    standards: ['R-012', 'R-013', 'R-005'],
    active: [{ projectId: 'synq', id: 'DB-03', title: 'Savings ledger tables', status: 'accepted' }],
    accepted30d: 12,
    avgCostPerAccepted: 1.46,
    failureRate: 0.0,
    correctionRate: 0.08,
    avgDurationMin: 29,
    trend: [3, 3, 2, 4],
    config: cfg({
      primaryModel: 'gpt-4.1',
      fallbackModel: 'o4-mini',
      permissions: perms(['readRepo', 'writeBranch', 'migrateStaging']),
      restrictions: ['No production migrations', 'Deployed migrations are read-only'],
      escalations: esc([...BASE_ESC, ['Migration drops or rewrites a column with data', 'Operator']]),
    }),
  },
  {
    id: 'ai',
    role: 'AI Intelligence Engineer',
    summary: 'Builds extraction, ranking and model-backed features behind typed functions.',
    responsibilities: ['Implement AI features in /intelligence', 'Build golden evaluation sets', 'Keep spend guards in place'],
    tools: ['Repository write (branch)', 'Eval harness', 'OpenAI sandbox'],
    standards: ['R-004', 'R-006', 'R-026'],
    active: [
      { projectId: 'synq', id: 'AI-04', title: 'Merchant matching', status: 'failed' },
      { projectId: 'barrelhopper', id: 'AI-01', title: 'Pairing recommendations', status: 'executing' },
    ],
    accepted30d: 11,
    avgCostPerAccepted: 3.82,
    failureRate: 0.14,
    correctionRate: 0.24,
    avgDurationMin: 56,
    trend: [2, 3, 3, 3],
    config: cfg({ primaryModel: 'o4-mini', fallbackModel: 'o3', maxSpendPerAssignment: 12 }),
  },
  {
    id: 'integration',
    role: 'Integration Engineer',
    summary: 'Connects third-party services and merges workstreams on the integration branch.',
    responsibilities: ['Implement external integrations', 'Resolve integration conflicts', 'Run integration tests'],
    tools: ['Repository write (branch)', 'Secrets (staging)', 'Webhook tester'],
    standards: ['R-003', 'R-025', 'R-026'],
    active: [{ projectId: 'thepmnow', id: 'INT-02', title: 'Jira sync conflict', status: 'review' }],
    accepted30d: 10,
    avgCostPerAccepted: 2.21,
    failureRate: 0.05,
    correctionRate: 0.13,
    avgDurationMin: 38,
    trend: [2, 2, 3, 3],
    config: cfg({ primaryModel: 'gpt-4.1', fallbackModel: 'o4-mini', authority: 'merge', permissions: perms(['readRepo', 'writeBranch', 'mergeIntegration', 'network']) }),
  },
  {
    id: 'security',
    role: 'Security Engineer',
    summary: 'Reviews authorisation boundaries, secrets and dependencies.',
    responsibilities: ['Threat review per release', 'Verify authorisation boundaries', 'Dependency vulnerability triage'],
    tools: ['Repository read', 'Dependency scanner', 'Policy tester'],
    standards: ['R-001', 'R-006', 'R-029'],
    active: [{ projectId: 'adaptihire', id: 'SEC-01', title: 'Role matrix', status: 'review' }],
    accepted30d: 8,
    avgCostPerAccepted: 4.6,
    failureRate: 0.0,
    correctionRate: 0.05,
    avgDurationMin: 33,
    trend: [2, 2, 2, 2],
    config: cfg({ primaryModel: 'o3', fallbackModel: 'o4-mini', authority: 'propose', maxSpendPerAssignment: 15, maxAttempts: 2, permissions: perms(['readRepo']) }),
  },
  {
    id: 'qualification',
    role: 'Independent Qualification Engineer',
    summary: 'Evaluates delivered work independently of the agents that built it.',
    responsibilities: ['Run evaluation suites on the integrated commit', 'Record evidence and disposition', 'Raise bounded corrective assignments'],
    tools: ['Eval harness', 'Browser runner', 'Evidence store'],
    standards: ['R-007', 'R-026'],
    active: [{ projectId: 'thepmnow', id: 'QA-02', title: 'Regression suite', status: 'failed' }],
    accepted30d: 15,
    avgCostPerAccepted: 1.36,
    failureRate: 0.01,
    correctionRate: 0.03,
    avgDurationMin: 19,
    trend: [3, 4, 4, 4],
    config: cfg({
      primaryModel: 'o4-mini',
      fallbackModel: 'gpt-4.1',
      authority: 'propose',
      permissions: perms(['readRepo', 'deployPreview']),
      restrictions: ['Never evaluates work it helped build', 'Cannot modify source code'],
    }),
  },
  {
    id: 'release',
    role: 'Release Engineer',
    summary: 'Prepares release candidates and deploys once a human authorises.',
    responsibilities: ['Assemble release candidates', 'Verify configuration and migrations', 'Deploy and prepare rollback'],
    tools: ['Vercel deploy', 'Supabase migrations', 'Release checklist'],
    standards: ['R-011', 'R-013', 'R-029'],
    active: [{ projectId: 'thepmnow', id: 'REL-01', title: 'Release candidate rc.3', status: 'blocked' }],
    accepted30d: 6,
    avgCostPerAccepted: 0.48,
    failureRate: 0.0,
    correctionRate: 0.0,
    avgDurationMin: 12,
    trend: [1, 2, 1, 2],
    config: cfg({
      primaryModel: 'gpt-4.1-mini',
      fallbackModel: 'gpt-4.1',
      authority: 'release',
      maxSpendPerAssignment: 3,
      permissions: perms(['readRepo', 'deployPreview', 'migrateStaging', 'migrateProduction', 'deployProduction']),
      restrictions: ['Production actions require a recorded human authorisation', 'Rollback plan must exist before deploy'],
      escalations: esc([['Any production action', 'Operator'], ['Post-deploy health check fails', 'Operator']]),
    }),
  },
]

export const agentStore = createStore({ configs: {} as Record<string, AgentConfig> })

export function useAgents(): Agent[] {
  const configs = useStore(agentStore, (s) => s.configs)
  return AGENTS.map((a) => (configs[a.id] ? { ...a, config: configs[a.id] } : a))
}

export function saveAgentConfig(id: string, config: AgentConfig) {
  agentStore.set((s) => ({ configs: { ...s.configs, [id]: config } }))
}

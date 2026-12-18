import { createStore, useStore } from '../store'
import { PROJECTS } from './projects'
import type { Route } from '../router'

/**
 * Reusable package registry (formerly the Capability Library).
 * SIMULATED: repositories, commits, qualification runs, usage, effort and spend avoided are demonstration data.
 */

export type Lifecycle = 'candidate' | 'under-qualification' | 'qualified' | 'deprecated'
export type PipelineStage = 'detected' | 'packaged' | 'under-qualification' | 'qualified'

export type Evidence = { run: string; suite: string; passed: number; total: number; date: string; version: string }

/** How the system found and packaged a capability after a project closed. */
export type Detection = {
  stage: PipelineStage
  detectedAt: string
  /** Why the detector proposed it. */
  signal: string
  /** Source and supporting artifacts it packaged. */
  artifacts: string[]
}

export type CapabilityStatus = 'approved' | 'candidate' | 'deprecated'
export type Qualification = 'qualified' | 'conditional' | 'pending' | 'failed'
export type Security = 'Public' | 'Internal' | 'Confidential' | 'Restricted'

export type CapabilityVersion = {
  version: string
  commit: string
  date: string
  note: string
  qualification: Qualification
}

export type ConfigOption = { key: string; type: string; required: boolean; default?: string; description: string }

export type AgentReference = { projectId: string; assignment: string; agent: string; version: string }

export type Capability = {
  id: string
  name: string
  category: string
  description: string
  version: string
  repo: string
  commit: string
  integrations: string[]
  /** Exported surface, one signature per line. */
  publicInterface: string[]
  /** Other capability ids this one requires. */
  requires: string[]
  /** Third-party packages or services. */
  packages: string[]
  config: ConfigOption[]
  security: Security
  qualification: Qualification
  status: CapabilityStatus
  projects: string[]
  limitations: string[]
  /** Estimated engineering hours a project avoids by reusing it. */
  effortAvoidedHours: number
  /** Architecture components, in order of the request path. */
  architecture: { name: string; role: string }[]
  usage: string
  versions: CapabilityVersion[]
  agentRefs: AgentReference[]
  owner: string
  successorId?: string
  // ── Package registry fields ──
  lifecycle: Lifecycle
  /** Project the package was extracted from. */
  origin: string
  useCases: string[]
  evidence: Evidence[]
  /** Estimated agent spend a consuming project avoids (USD). */
  spendAvoidedUsd: number
  detection?: Detection
}

type RawCapability = Omit<Capability, 'lifecycle' | 'origin' | 'useCases' | 'evidence' | 'spendAvoidedUsd' | 'detection'>

export const CATEGORIES = [
  'Specialized AI agents',
  'Agent networks',
  'Intelligence engines',
  'Predictive and optimization systems',
  'Recommendation systems',
  'Data ingestion and extraction',
  'Operational workflows',
  'Decision and evidence management',
  'Security and governance',
  'Evaluation and qualification frameworks',
  'Frontend and backend foundations',
] as const

export type Category = (typeof CATEGORIES)[number]

const BASE: RawCapability[] = []

// ── Packages added since the registry replaced the library ──────────────────

const ADDED: RawCapability[] = []

const META: Record<string, { category: Category; origin: string; useCases: string[]; detection?: Detection }> = {}

/** Estimated agent spend avoided per engineering hour not rebuilt. Simulated. */
export const SPEND_PER_HOUR_USD = 0.9

function lifecycleOf(c: RawCapability, d?: Detection): Lifecycle {
  if (d) return d.stage === 'qualified' ? 'qualified' : d.stage === 'under-qualification' ? 'under-qualification' : 'candidate'
  if (c.status === 'deprecated') return 'deprecated'
  if (c.qualification === 'failed') return 'candidate'
  if (c.status === 'candidate') return 'under-qualification'
  return 'qualified'
}

const SUITES = ['Contract tests', 'Security boundary', 'Regression suite', 'AI quality']

function evidenceOf(c: RawCapability): Evidence[] {
  return c.versions
    .filter((v) => v.qualification !== 'pending')
    .map((v, i) => {
      const h = [...(c.id + v.version)].reduce((n, ch) => n + ch.charCodeAt(0), 0)
      const total = 40 + (h % 110)
      const passed = v.qualification === 'qualified' ? total : v.qualification === 'conditional' ? total - 2 : total - 7
      return { run: `Q-${150 + (h % 90)}`, suite: SUITES[(h + i) % SUITES.length], passed, total, date: v.date, version: v.version }
    })
}

export const CAPABILITIES: Capability[] = []

function pkg(p: Pick<RawCapability, 'id' | 'name' | 'description' | 'version' | 'commit' | 'publicInterface' | 'requires' | 'integrations' | 'owner' | 'effortAvoidedHours' | 'projects' | 'status' | 'qualification'> & Partial<RawCapability>): RawCapability {
  return {
    category: '',
    repo: `buildsetgrow/pkg-${p.id}`,
    packages: [],
    config: [],
    security: 'Internal',
    limitations: [],
    architecture: [],
    usage: `import { ${p.publicInterface[0].split('(')[0].replace(/[<>/{}…\s]/g, '') || 'use'} } from '@bsg/pkg-${p.id}@${p.version}'`,
    versions: [{ version: p.version, commit: p.commit, date: '2025-06-10', note: 'Packaged release.', qualification: p.qualification }],
    agentRefs: [],
    ...p,
  }
}

// ── Lifecycle and pipeline language ───────────────────────────────────────────

export const LIFECYCLES: Lifecycle[] = ['candidate', 'under-qualification', 'qualified', 'deprecated']

export const LIFECYCLE_META: Record<Lifecycle, { label: string; tone: 'ok' | 'idle' | 'review' | 'accent' }> = {
  candidate: { label: 'Candidate', tone: 'accent' },
  'under-qualification': { label: 'Under qualification', tone: 'review' },
  qualified: { label: 'Qualified', tone: 'ok' },
  deprecated: { label: 'Deprecated', tone: 'idle' },
}

export const PIPELINE: { stage: PipelineStage; label: string }[] = [
  { stage: 'detected', label: 'Detected' },
  { stage: 'packaged', label: 'Packaged' },
  { stage: 'under-qualification', label: 'Under qualification' },
  { stage: 'qualified', label: 'Qualified' },
]

/** Where a project link goes: active projects open their command center, finished ones their archive record. */
export function projectRoute(id: string): Route {
  const p = PROJECTS.find((x) => x.id === id)
  return p && p.status !== 'completed' ? { name: 'project', projectId: id } : { name: 'closed-project', projectId: id }
}

// ── Local state for operator actions ──────────────────────────────────────────

type CapState = {
  overrides: Record<string, Partial<Capability>>
  log: { id: string; capabilityId: string; action: string; at: string }[]
}

export const capabilityStore = createStore<CapState>({ overrides: {}, log: [] })

export function useCapabilities(): Capability[] {
  const overrides = useStore(capabilityStore, (s) => s.overrides)
  return CAPABILITIES.map((c) => (overrides[c.id] ? { ...c, ...overrides[c.id] } : c))
}

export function updateCapability(id: string, patch: Partial<Capability>, action: string) {
  capabilityStore.set((s) => ({
    overrides: { ...s.overrides, [id]: { ...s.overrides[id], ...patch } },
    log: [{ id: `${id}-${s.log.length}`, capabilityId: id, action, at: 'Just now' }, ...s.log],
  }))
}

export const QUALIFICATION_META: Record<Qualification, { label: string; tone: 'ok' | 'warn' | 'err' | 'idle' | 'review' }> = {
  qualified: { label: 'Qualified', tone: 'ok' },
  conditional: { label: 'Conditional', tone: 'warn' },
  pending: { label: 'Qualification pending', tone: 'review' },
  failed: { label: 'Failed qualification', tone: 'err' },
}

export const CAP_STATUS_META: Record<CapabilityStatus, { label: string; tone: 'ok' | 'idle' | 'review' }> = {
  approved: { label: 'Approved for reuse', tone: 'ok' },
  candidate: { label: 'Candidate', tone: 'review' },
  deprecated: { label: 'Deprecated', tone: 'idle' },
}

export const PROJECT_NAME: Record<string, string> = {}

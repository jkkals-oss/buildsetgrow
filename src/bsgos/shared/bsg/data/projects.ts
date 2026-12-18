/** The project registry. Other data (assignments, costs…) lives with the screens that own it, keyed by these ids. */

export const PHASES = [
  'intake',
  'architecture',
  'engineering',
  'integration',
  'qualification',
  'release',
] as const

export type Phase = (typeof PHASES)[number]

export const PHASE_LABEL: Record<Phase, string> = {
  intake: 'Product Intake',
  architecture: 'Architecture',
  engineering: 'Engineering',
  integration: 'Integration',
  qualification: 'Qualification',
  release: 'Release',
}

/** Build-level status of a project. */
export type BuildStatus = 'executing' | 'intervention' | 'paused' | 'blocked' | 'completed' | 'failed'

export type Project = {
  id: string
  name: string
  domain: string
  phase: Phase
  status: BuildStatus
  /** Short identifier shown in mono, e.g. repo slug. */
  repo: string
  previewUrl: string
  budgetUsd: number
  spentUsd: number
  /** ISO timestamp when the build started. */
  startedAt: string
  /** ISO timestamp of the estimated completion. */
  etaAt: string
}

export const PROJECTS: Project[] = [
  {
    id: 'synq',
    name: 'Synq',
    domain: 'Travel and financial optimization',
    phase: 'engineering',
    status: 'executing',
    repo: 'buildsetgrow/synq',
    previewUrl: 'synq-git-main-bsg.vercel.app',
    budgetUsd: 420,
    spentUsd: 186.4,
    startedAt: '2025-06-11T08:12:00Z',
    etaAt: '2025-06-12T16:00:00Z',
  },
  {
    id: 'thepmnow',
    name: 'ThePMNow',
    domain: 'Operational intelligence',
    phase: 'qualification',
    status: 'intervention',
    repo: 'buildsetgrow/thepmnow',
    previewUrl: 'thepmnow-git-release-bsg.vercel.app',
    budgetUsd: 380,
    spentUsd: 341.75,
    startedAt: '2025-06-10T13:40:00Z',
    etaAt: '2025-06-12T19:30:00Z',
  },
  {
    id: 'adaptihire',
    name: 'AdaptiHire',
    domain: 'Hiring intelligence',
    phase: 'architecture',
    status: 'intervention',
    repo: 'buildsetgrow/adaptihire',
    previewUrl: 'adaptihire-git-arch-bsg.vercel.app',
    budgetUsd: 520,
    spentUsd: 38.2,
    startedAt: '2025-06-12T07:05:00Z',
    etaAt: '2025-06-14T12:00:00Z',
  },
  {
    id: 'barrelhopper',
    name: 'BarrelHopper',
    domain: 'Food and beverage recommendations',
    phase: 'release',
    status: 'completed',
    repo: 'buildsetgrow/barrelhopper',
    previewUrl: 'barrelhopper.vercel.app',
    budgetUsd: 300,
    spentUsd: 247.9,
    startedAt: '2025-06-08T10:00:00Z',
    etaAt: '2025-06-09T18:20:00Z',
  },
]

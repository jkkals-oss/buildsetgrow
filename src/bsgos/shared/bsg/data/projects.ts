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

export const PROJECTS: Project[] = []

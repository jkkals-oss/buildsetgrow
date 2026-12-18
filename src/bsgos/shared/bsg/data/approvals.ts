/** Human approvals, routine autonomous decisions and past decisions. All simulated. */

export type ApprovalCategory =
  | 'architecture'
  | 'scope'
  | 'design'
  | 'security'
  | 'budget'
  | 'qualification'
  | 'database'
  | 'release'

export const CATEGORY_LABEL: Record<ApprovalCategory, string> = {
  architecture: 'Architecture decisions',
  scope: 'Scope changes',
  design: 'Design deviations',
  security: 'Security exceptions',
  budget: 'Budget increases',
  qualification: 'Failed qualification',
  database: 'Database changes',
  release: 'Production releases',
}

export const CATEGORIES = Object.keys(CATEGORY_LABEL) as ApprovalCategory[]

export type Option = { id: string; label: string; detail: string; costUsd: number; hours: number }

export type Approval = {
  id: string
  projectId: string
  category: ApprovalCategory
  /** The decision required, phrased as what the operator authorizes. */
  title: string
  context: string
  requestedBy: string
  requestedAt: string
  /** What is waiting on this decision. Empty when nothing is blocked. */
  blocks: string
  recommended: Option
  alternatives: Option[]
  evidence: { label: string; ref: string }[]
  ifApprove: string
  ifReject: string
}

export const APPROVALS: Approval[] = []

/** Routine decisions the system took on its own, within policy. Shown for awareness only. */
export type AutoDecision = { id: string; projectId: string; at: string; actor: string; summary: string; policy: string }

export const AUTONOMOUS: AutoDecision[] = []

export type Outcome = 'approved' | 'rejected' | 'revision'

export type HistoryEntry = {
  id: string
  projectId: string
  category: ApprovalCategory
  title: string
  outcome: Outcome
  choice: string
  note?: string
  decidedAt: string
}

export const HISTORY: HistoryEntry[] = []

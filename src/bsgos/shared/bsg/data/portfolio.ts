import type { Route } from '../router'

/** Live build figures per project (simulated). Projects without an entry fall back to NEW_BUILD. */
export type BuildStats = {
  progress: number
  activeAgents: number
  outstandingDeps: number
  /** One line on what the build is doing right now. */
  now: string
}

export const BUILD_STATS: Record<string, BuildStats> = {}

export const NEW_BUILD: BuildStats = { progress: 0, activeAgents: 0, outstandingDeps: 0, now: 'Not started' }

/** Exceptions that need the operator — the top of the portfolio. Routine activity is deliberately absent. */
export type Attention = {
  id: string
  projectId: string
  tone: 'warn' | 'err'
  title: string
  detail: string
  action: { label: string; to: Route }
  /** Approval that resolves it; the item disappears once that approval is decided. */
  approvalId?: string
}

export const ATTENTION: Attention[] = []

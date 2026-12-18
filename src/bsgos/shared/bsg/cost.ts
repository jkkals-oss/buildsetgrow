import { createStore, useStore } from './store'
import { PROJECTS } from './data/projects'

/**
 * Spending limits. Warning = notify the operator; hard stop = the orchestrator
 * pauses new model calls for that scope until the limit is raised.
 * Thresholds are fractions of the limit.
 */
export type Limit = {
  limitUsd: number
  warnAt: number
  stopAt: number
  /** When false, crossing stopAt only warns. */
  hardStop: boolean
}

export type CostState = {
  org: Limit
  projects: Record<string, Limit>
}

export const costStore = createStore<CostState>({
  org: { limitUsd: 4000, warnAt: 0.75, stopAt: 1, hardStop: true },
  projects: Object.fromEntries(
    PROJECTS.map((p) => [p.id, { limitUsd: p.budgetUsd, warnAt: 0.85, stopAt: 1, hardStop: true }]),
  ),
})

export const useCost = <S,>(sel: (s: CostState) => S) => useStore(costStore, sel)

export function setOrgLimit(patch: Partial<Limit>) {
  costStore.set((s) => ({ org: { ...s.org, ...patch } }))
}

export function setProjectLimit(id: string, patch: Partial<Limit>) {
  costStore.set((s) => ({
    projects: { ...s.projects, [id]: { ...(s.projects[id] ?? s.org), ...patch } },
  }))
}

/** Where spend sits against a limit. */
export function limitState(spent: number, l: Limit): 'ok' | 'warn' | 'stop' {
  const r = l.limitUsd ? spent / l.limitUsd : 0
  if (r >= l.stopAt) return l.hardStop ? 'stop' : 'warn'
  if (r >= l.warnAt) return 'warn'
  return 'ok'
}

import { APPROVALS, HISTORY, type Approval, type HistoryEntry, type Outcome } from './data/approvals'
import { appStore, createStore, useStore } from './store'
import { DEMO_NOW } from './format'

/** Pending approvals and the operator's decisions, in local state. */
export const approvalsStore = createStore<{ pending: Approval[]; history: HistoryEntry[] }>({
  pending: APPROVALS,
  history: HISTORY,
})

export const useApprovals = <S,>(sel: (s: { pending: Approval[]; history: HistoryEntry[] }) => S) => useStore(approvalsStore, sel)

const syncCount = () =>
  appStore.set((s) => ({ navCounts: { ...s.navCounts, approvals: approvalsStore.get().pending.length } }))
syncCount()

export function decide(id: string, outcome: Outcome, choice: string, note?: string) {
  const a = approvalsStore.get().pending.find((p) => p.id === id)
  if (!a) return
  approvalsStore.set((s) => ({
    pending: s.pending.filter((p) => p.id !== id),
    history: [
      { id: a.id, projectId: a.projectId, category: a.category, title: a.title, outcome, choice, note, decidedAt: DEMO_NOW.toISOString() },
      ...s.history,
    ],
  }))
  syncCount()
}

export function addApproval(a: Approval) {
  approvalsStore.set((s) => ({ pending: [a, ...s.pending] }))
  syncCount()
}

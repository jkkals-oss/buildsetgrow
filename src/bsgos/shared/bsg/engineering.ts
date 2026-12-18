import { createStore, useStore } from './store'
import { DEMO_NOW } from './format'
import {
  ACTIVITY,
  ASSIGNMENTS,
  DECISIONS,
  type ActivityEvent,
  type Assignment,
  type Decision,
  type AssignmentDetail,
} from './data/engineering'

/**
 * Simulated orchestration state: assignments, the decision register and activity.
 * Accepting an assignment releases every queued downstream assignment whose
 * dependencies are now all accepted — the same rule the orchestrator runs.
 */
type EngState = {
  assignments: Assignment[]
  decisions: Decision[]
  activity: ActivityEvent[]
  /** Operator-recorded timeline entries, keyed `project/assignment`. */
  extraTimeline: Record<string, AssignmentDetail['timeline']>
  /** Assignments released in the last operator action, for a brief highlight. */
  justReleased: string[]
  /** Overridden scope lines, keyed `project/assignment`. */
  scopeAmendments: Record<string, string[]>
}

export const engStore = createStore<EngState>({
  assignments: ASSIGNMENTS,
  decisions: DECISIONS,
  activity: ACTIVITY,
  extraTimeline: {},
  justReleased: [],
  scopeAmendments: {},
})

export const useEng = <S,>(selector: (s: EngState) => S) => useStore(engStore, selector)

let clock = DEMO_NOW.getTime()
/** Advances a simulated clock so each operator action lands after the last. */
const tick = () => new Date((clock += 60000)).toISOString()

let seq = 100
const key = (projectId: string, id: string) => `${projectId}/${id}`

export function projectAssignments(all: Assignment[], projectId: string) {
  return all.filter((a) => a.projectId === projectId)
}

/** Queued assignments whose dependencies are all accepted. */
export function eligible(list: Assignment[]) {
  const accepted = new Set(list.filter((a) => a.status === 'accepted').map((a) => a.id))
  return list.filter((a) => a.status === 'queued' && a.deps.every((d) => accepted.has(d)))
}

export function unmetDeps(a: Assignment, list: Assignment[]) {
  return a.deps.filter((d) => list.find((x) => x.id === d)?.status !== 'accepted')
}

function log(projectId: string, actor: string, text: string, tone: ActivityEvent['tone'], ref?: string) {
  const at = tick()
  engStore.set((s) => ({ activity: [{ id: `e${++seq}`, projectId, at, actor, text, tone, ref }, ...s.activity] }))
  return at
}

function timeline(projectId: string, id: string, entry: Omit<AssignmentDetail['timeline'][number], 'at'>) {
  const at = tick()
  engStore.set((s) => {
    const k = key(projectId, id)
    return { extraTimeline: { ...s.extraTimeline, [k]: [...(s.extraTimeline[k] ?? []), { at, ...entry }] } }
  })
}

export function recordDecision(d: Omit<Decision, 'id' | 'at'>) {
  const at = tick()
  engStore.set((s) => ({ decisions: [{ ...d, id: `D-${++seq}`, at }, ...s.decisions] }))
}

function patch(projectId: string, id: string, p: Partial<Assignment>) {
  engStore.set((s) => ({
    assignments: s.assignments.map((a) => (a.projectId === projectId && a.id === id ? { ...a, ...p, updatedAt: tick() } : a)),
  }))
}

/** Accept a deliverable and release eligible downstream work. Returns the ids released. */
export function acceptAssignment(projectId: string, id: string, note?: string): string[] {
  patch(projectId, id, { status: 'accepted', action: undefined, note: 'Accepted by operator.' })
  timeline(projectId, id, { kind: 'operator', text: 'Accepted by operator', detail: note })
  log(projectId, 'Operator', `Accepted ${id}`, 'ok', id)
  recordDecision({ projectId, title: `Accept ${id}`, summary: note || 'Deliverable accepted; acceptance criteria evidenced.', by: 'Operator', authority: 'human', category: 'Acceptance', refs: [id] })

  const list = projectAssignments(engStore.get().assignments, projectId)
  const released = eligible(list).map((a) => a.id)
  if (released.length) {
    engStore.set((s) => ({
      assignments: s.assignments.map((a) =>
        a.projectId === projectId && released.includes(a.id)
          ? { ...a, status: 'executing', attempts: 1, note: `Released automatically — ${a.deps.join(', ')} accepted.`, updatedAt: tick() }
          : a,
      ),
    }))
    released.forEach((r) => timeline(projectId, r, { kind: 'system', text: 'Released by orchestrator', detail: `Dependencies accepted after ${id}.` }))
    log(projectId, 'Orchestrator', `Released ${released.join(', ')} — dependencies satisfied`, 'run', released[0])
  }
  engStore.set({ justReleased: released })
  return released
}

export function approveBlocked(projectId: string, id: string, note?: string) {
  patch(projectId, id, { status: 'executing', action: undefined, note: 'Approval recorded; execution resumed.' })
  timeline(projectId, id, { kind: 'operator', text: 'Approved — execution resumed', detail: note })
  log(projectId, 'Operator', `Approved ${id}; execution resumed`, 'run', id)
  recordDecision({ projectId, title: `Approve ${id}`, summary: note || 'Operator authorized the pending change.', by: 'Operator', authority: 'human', category: 'Approval', refs: [id] })
}

export function rejectAssignment(projectId: string, id: string, reason: string) {
  patch(projectId, id, { status: 'failed', action: 'Rejected — awaiting re-plan', note: reason })
  timeline(projectId, id, { kind: 'operator', text: 'Rejected by operator', detail: reason })
  log(projectId, 'Operator', `Rejected ${id}`, 'err', id)
  recordDecision({ projectId, title: `Reject ${id}`, summary: reason, by: 'Operator', authority: 'human', category: 'Acceptance', refs: [id] })
}

export function requestCorrection(projectId: string, id: string, instruction: string, limitUsd: number) {
  const a = engStore.get().assignments.find((x) => x.projectId === projectId && x.id === id)
  patch(projectId, id, {
    status: 'executing',
    action: undefined,
    attempts: (a?.attempts ?? 0) + 1,
    note: `Bounded correction in progress (≤ $${limitUsd}).`,
  })
  timeline(projectId, id, { kind: 'operator', text: 'Correction requested', detail: `${instruction} · limit $${limitUsd}` })
  log(projectId, 'Operator', `Requested correction on ${id}`, 'run', id)
  recordDecision({ projectId, title: `Correction on ${id}`, summary: instruction, by: 'Operator', authority: 'human', category: 'Execution', refs: [id] })
}

export function amendScope(projectId: string, id: string, scope: string[], reason: string) {
  engStore.set((s) => ({ scopeAmendments: { ...s.scopeAmendments, [key(projectId, id)]: scope } }))
  timeline(projectId, id, { kind: 'operator', text: 'Scope amended', detail: reason })
  log(projectId, 'Operator', `Amended scope of ${id}`, 'review', id)
  recordDecision({ projectId, title: `Amend scope of ${id}`, summary: reason, by: 'Operator', authority: 'human', category: 'Scope', refs: [id] })
}

export function reassign(projectId: string, id: string, agent: string, model: string) {
  patch(projectId, id, { agent, model })
  timeline(projectId, id, { kind: 'operator', text: `Reassigned to ${agent} on ${model}` })
  log(projectId, 'Operator', `Reassigned ${id} to ${agent}`, 'review', id)
  recordDecision({ projectId, title: `Reassign ${id}`, summary: `Now ${agent} · ${model}.`, by: 'Operator', authority: 'human', category: 'Assignment', refs: [id] })
}

export function authorizeSpend(projectId: string, id: string, amount: number, reason: string) {
  const a = engStore.get().assignments.find((x) => x.projectId === projectId && x.id === id)
  patch(projectId, id, { budgetUsd: (a?.budgetUsd ?? 0) + amount })
  timeline(projectId, id, { kind: 'operator', text: `Authorized +$${amount} expenditure`, detail: reason })
  log(projectId, 'Operator', `Authorized +$${amount} on ${id}`, 'warn', id)
  recordDecision({ projectId, title: `Budget +$${amount} on ${id}`, summary: reason, by: 'Operator', authority: 'human', category: 'Budget', refs: [id] })
}

export function togglePauseAssignment(projectId: string, id: string, paused: boolean) {
  patch(projectId, id, paused ? { status: 'blocked', note: 'Paused by operator.' } : { status: 'executing', note: 'Resumed by operator.' })
  timeline(projectId, id, { kind: 'operator', text: paused ? 'Execution paused by operator' : 'Execution resumed by operator' })
  log(projectId, 'Operator', `${paused ? 'Paused' : 'Resumed'} ${id}`, paused ? 'idle' : 'run', id)
}

export function logProjectEvent(projectId: string, text: string, tone: ActivityEvent['tone']) {
  log(projectId, 'Operator', text, tone)
}

export const assignmentKey = key

/** Most urgent first: what the operator should see before anything else. */
export const STATUS_PRIORITY: Assignment['status'][] = ['failed', 'blocked', 'review', 'executing', 'queued', 'accepted']

export const byUrgency = (a: Assignment, b: Assignment) => STATUS_PRIORITY.indexOf(a.status) - STATUS_PRIORITY.indexOf(b.status)

/** A workstream's status is that of its most urgent assignment; accepted only when all are. */
export function workstreamStatus(list: Assignment[]): Assignment['status'] {
  if (!list.length) return 'queued'
  return [...list].sort(byUrgency)[0].status
}

/** The assignment a workstream is on now: the most urgent open one, else the last accepted. */
export function currentAssignment(list: Assignment[]): Assignment | undefined {
  const open = list.filter((a) => a.status !== 'accepted').sort(byUrgency)
  return open[0] ?? list[list.length - 1]
}

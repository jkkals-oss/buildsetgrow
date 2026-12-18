import { createStore, useStore } from '../store'
import type { Phase } from './projects'

/**
 * Archive of completed builds. SIMULATED: every figure, commit, deployment and
 * decision here is demonstration data, not a record of real engineering activity.
 * Package ids match the Reusable Packages registry (data/capabilities.ts).
 */

export type PackageState = 'candidate' | 'qualifying' | 'qualified' | 'deprecated'

export const PACKAGE_STATE: Record<PackageState, { label: string; tone: 'idle' | 'review' | 'ok' | 'err' }> = {
  candidate: { label: 'Candidate', tone: 'idle' },
  qualifying: { label: 'Under qualification', tone: 'review' },
  qualified: { label: 'Qualified', tone: 'ok' },
  deprecated: { label: 'Deprecated', tone: 'err' },
}

export type Requirement = { id: string; text: string; priority: 'Must' | 'Should'; verified: boolean }

export type ConsumedPackage = { packageId: string; name: string; version: string; use: 'As-is' | 'Configured' | 'Extended' }
export type ProducedPackage = { packageId: string; name: string; version: string; state: PackageState; summary: string }

export type ClosedProject = {
  id: string
  name: string
  domain: string
  summary: string
  startedAt: string
  closedAt: string
  durationHours: number
  budgetUsd: number
  spentUsd: number
  prd: { version: string; approvedBy: string; approvedAt: string; prototype: string; requirements: Requirement[] }
  deployment: { url: string; host: string; region: string; deploymentId: string; deployedAt: string; status: 'Live' | 'Retired' }
  repo: { slug: string; branch: string; tag: string; commit: string; mergedPrs: number }
  release: { version: string; approvedBy: string; notes: string[] }
  qualification: { reportId: string; suites: { name: string; passed: number; total: number }[]; waivers: string[] }
  spend: { label: string; usd: number }[]
  phases: { phase: Phase; hours: number }[]
  consumed: ConsumedPackage[]
  produced: ProducedPackage[]
  decisions: { date: string; title: string; decision: string; by: string }[]
}

export const CLOSED_PROJECTS: ClosedProject[] = []

export const getClosedProject = (id: string | undefined | null) => CLOSED_PROJECTS.find((p) => p.id === id)

/* ------------------------------------------------------------------ */
/*  Bounded change requests: reopening a closed project.  Simulated.  */
/* ------------------------------------------------------------------ */

export type ChangeRequest = {
  id: string
  projectId: string
  scope: string
  budgetCapUsd: number
  timeCapHours: number
  requirementIds: string[]
  packageIds: string[]
  createdAt: string
}

export const changeRequestStore = createStore<{ requests: ChangeRequest[]; nextNumber: number }>({
  requests: [],
  nextNumber: 31,
})

export const useChangeRequests = () => useStore(changeRequestStore, (s) => s.requests)

export function submitChangeRequest(cr: Omit<ChangeRequest, 'id' | 'createdAt'>): ChangeRequest {
  const n = changeRequestStore.get().nextNumber
  const created: ChangeRequest = { ...cr, id: `CR-${String(n).padStart(3, '0')}`, createdAt: new Date().toISOString() }
  changeRequestStore.set((s) => ({ requests: [...s.requests, created], nextNumber: s.nextNumber + 1 }))
  return created
}

import { CAPABILITIES } from '../../shared/bsg/data/capabilities'

/**
 * Simulated cross-reference of the Ledgerline PRD and prototype against the
 * reusable package registry. Each row is one capability the PRD needs.
 *
 *   reuse  – a qualified package covers it as-is; only wiring is needed
 *   extend – a package covers most of it; configuration or an extension is needed
 *   new    – nothing in the registry fits; new engineering
 *
 * scratch* is the effort to build it from nothing; plan* is the effort with the
 * package. Savings are scratch − plan when the package is used.
 */
export type Verdict = 'reuse' | 'extend' | 'new'

export type Match = {
  id: string
  /** Requirement reference in the PRD or prototype. */
  ref: string
  need: string
  verdict: Verdict
  /** Registry package id; null for new engineering. */
  packageId: string | null
  /** What configuration or extension is needed, or why nothing fits. */
  note: string
  scratchHours: number
  scratchCost: number
  planHours: number
  planCost: number
}

export const MATCHES: Match[] = [
  { id: 'm-auth', ref: 'FR-01', need: 'Controller and clerk roles with org sign-in', verdict: 'reuse', packageId: 'auth-rbac', note: 'Two roles map onto existing role policies.', scratchHours: 6, scratchCost: 64, planHours: 1, planCost: 10 },
  { id: 'm-email', ref: 'FR-02 · AC-01', need: 'Receive invoices sent to the ap@ mailbox', verdict: 'reuse', packageId: 'email-ingest', note: 'Mailbox address and attachment types are configuration only.', scratchHours: 7, scratchCost: 72, planHours: 1.5, planCost: 14 },
  { id: 'm-extract', ref: 'FR-03', need: 'Extract line items, totals and tax from PDF invoices', verdict: 'reuse', packageId: 'extract', note: 'Invoice schema ships with the package.', scratchHours: 8, scratchCost: 92, planHours: 2, planCost: 22 },
  { id: 'm-approval', ref: 'FR-06', need: 'Discrepancy approval queue with evidence', verdict: 'reuse', packageId: 'approvals', note: 'Matches the prototype’s review queue.', scratchHours: 5, scratchCost: 48, planHours: 1, planCost: 9 },
  { id: 'm-audit', ref: 'AC-03', need: 'Immutable record of every approval', verdict: 'reuse', packageId: 'audit-log', note: 'Satisfies AC-03 without change.', scratchHours: 3, scratchCost: 28, planHours: 0.5, planCost: 5 },
  { id: 'm-db', ref: 'NFR-02', need: 'Postgres persistence with row-level security', verdict: 'reuse', packageId: 'db-persistence', note: 'Migrations and RLS templates included.', scratchHours: 5, scratchCost: 46, planHours: 1, planCost: 9 },
  { id: 'm-evals', ref: 'AC-02', need: 'Validate ≥ 95% PO-match accuracy on 400 invoices', verdict: 'reuse', packageId: 'evals', note: 'Harness runs the validation set as a release gate.', scratchHours: 6, scratchCost: 58, planHours: 1.5, planCost: 14 },
  { id: 'm-entity', ref: 'FR-04', need: 'Match vendor names to the vendor master', verdict: 'extend', packageId: 'entity-res', note: 'Extend with vendor-alias rules. Package is still under qualification.', scratchHours: 7, scratchCost: 70, planHours: 3.5, planCost: 36 },
  { id: 'm-workflow', ref: 'FR-05', need: 'Nightly reconciliation runs before payment', verdict: 'extend', packageId: 'workflow', note: 'Configure a nightly schedule and retry policy.', scratchHours: 5, scratchCost: 50, planHours: 1.5, planCost: 15 },
  { id: 'm-notify', ref: 'FR-08', need: 'Alert controllers to blocked payments', verdict: 'extend', packageId: 'notify', note: 'Add two message templates.', scratchHours: 3, scratchCost: 26, planHours: 1, planCost: 9 },
  { id: 'm-match', ref: 'FR-04b', need: 'Three-way PO match with tolerance rules', verdict: 'new', packageId: null, note: 'No package covers PO tolerance matching. Candidate for a new package after release.', scratchHours: 9, scratchCost: 96, planHours: 9, planCost: 96 },
  { id: 'm-netsuite', ref: 'FR-07', need: 'Import nightly NetSuite PO export', verdict: 'new', packageId: null, note: 'No NetSuite connector in the registry.', scratchHours: 5, scratchCost: 52, planHours: 5, planCost: 52 },
  { id: 'm-ui', ref: 'Prototype', need: 'Reconciliation workspace from the approved prototype', verdict: 'new', packageId: null, note: 'Product-specific screens; built on the frontend foundation.', scratchHours: 8, scratchCost: 84, planHours: 8, planCost: 84 },
]

/** Architecture, integration and qualification effort every build carries. */
const OVERHEAD = { hours: 8, cost: 90 }

/** Agents work in parallel, so elapsed time is well under total agent effort. */
const PARALLELISM = 1.5

export const VERDICT_LABEL: Record<Verdict, string> = {
  reuse: 'Exists · reuse',
  extend: 'Needs configuration or extension',
  new: 'Needs new engineering',
}

export function packageFor(id: string | null) {
  return id ? CAPABILITIES.find((c) => c.id === id) : undefined
}

/** Effort and spend for the plan, given which package matches the operator accepted. */
export function planEstimate(used: string[]) {
  let hours = OVERHEAD.hours
  let cost = OVERHEAD.cost
  let savedHours = 0
  let savedCost = 0
  for (const m of MATCHES) {
    const on = m.verdict !== 'new' && used.includes(m.id)
    hours += on ? m.planHours : m.scratchHours
    cost += on ? m.planCost : m.scratchCost
    if (on) {
      savedHours += m.scratchHours - m.planHours
      savedCost += m.scratchCost - m.planCost
    }
  }
  return { hours, cost, savedHours, savedCost, elapsedHours: Math.round(hours / PARALLELISM) }
}

/** By default every package the registry offers is used. */
export const DEFAULT_USED = MATCHES.filter((m) => m.verdict !== 'new').map((m) => m.id)

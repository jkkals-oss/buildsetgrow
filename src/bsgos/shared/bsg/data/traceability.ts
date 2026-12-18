/**
 * PRD requirement traceability: approved requirements → assignments → commits →
 * qualification evidence → release disposition. Simulated demonstration data.
 */
import type { Assignment } from './engineering'

export type EvidenceStatus = 'passed' | 'failed' | 'running'
export type Evidence = { suite: string; passed: number; total: number; status: EvidenceStatus; commit?: string }
export type Disposition = 'ready' | 'pending' | 'blocked' | 'deferred' | 'unplanned'

export type Requirement = {
  id: string
  title: string
  kind: 'functional' | 'non-functional'
  priority: 'must' | 'should'
  criteria: number
  assignments: string[]
  evidence: Evidence[]
  disposition: Disposition
  note?: string
}

export const DISPOSITION_META: Record<Disposition, { label: string; tone: 'ok' | 'idle' | 'err' | 'warn' | 'review' }> = {
  ready: { label: 'In release candidate', tone: 'ok' },
  pending: { label: 'Awaiting qualification', tone: 'idle' },
  blocked: { label: 'Blocked', tone: 'err' },
  deferred: { label: 'Deferred to v1.1', tone: 'review' },
  unplanned: { label: 'Not planned', tone: 'warn' },
}

const e = (suite: string, passed: number, total: number, status: EvidenceStatus, commit?: string): Evidence => ({ suite, passed, total, status, commit })

const SYNQ: Requirement[] = [
  { id: 'REQ-001', title: 'Sign in with organisation SSO; data isolated per tenant', kind: 'functional', priority: 'must', criteria: 4, assignments: ['be-01', 'sec-01'], evidence: [e('Security · authorization boundaries', 12, 12, 'passed', '18d4fb6'), e('Interface contracts · tenancy v1.1', 8, 8, 'passed', '18d4fb6')], disposition: 'ready' },
  { id: 'REQ-002', title: 'Modular service boundaries and published API contracts', kind: 'non-functional', priority: 'must', criteria: 3, assignments: ['ar-01', 'ar-02'], evidence: [e('Architecture compliance', 21, 30, 'running', 'c9e2a70')], disposition: 'pending' },
  { id: 'REQ-003', title: 'Plan a trip across a date range with origin and destinations', kind: 'functional', priority: 'must', criteria: 5, assignments: ['fe-01', 'fe-02'], evidence: [], disposition: 'pending' },
  { id: 'REQ-004', title: 'Compare fares across carriers for a planned trip', kind: 'functional', priority: 'must', criteria: 3, assignments: ['int-01', 'ai-02', 'fe-02'], evidence: [e('Interface contracts · fare adapter v1.0', 14, 14, 'passed', '93ab6e4')], disposition: 'pending' },
  { id: 'REQ-005', title: 'Rank itineraries by total trip cost including card rewards', kind: 'functional', priority: 'must', criteria: 6, assignments: ['be-03', 'ai-02', 'fe-04'], evidence: [e('Unit and contract · itinerary-api v1.2', 49, 49, 'passed', 'c9e2a70')], disposition: 'pending' },
  { id: 'REQ-006', title: 'Explain why an itinerary is recommended', kind: 'functional', priority: 'should', criteria: 2, assignments: ['ai-03'], evidence: [], disposition: 'pending' },
  { id: 'REQ-007', title: 'Ingest receipts by email forward or upload', kind: 'functional', priority: 'must', criteria: 4, assignments: ['be-02', 'ai-01'], evidence: [e('Acceptance · receipt ingestion', 18, 18, 'passed', 'e07c5a3')], disposition: 'ready' },
  { id: 'REQ-008', title: 'Extract merchant, amount, date and category from receipts', kind: 'functional', priority: 'must', criteria: 3, assignments: ['ai-01'], evidence: [e('AI intelligence quality · extraction', 97, 100, 'passed', '5f2d81b')], disposition: 'ready' },
  { id: 'REQ-009', title: 'Sync card transactions from the connected bank', kind: 'functional', priority: 'must', criteria: 4, assignments: ['int-02'], evidence: [e('Integration · Plaid sandbox', 17, 20, 'failed', '2e8b4c9')], disposition: 'blocked', note: 'Webhook signature failures; escalated under CBR-002.' },
  { id: 'REQ-010', title: 'Reconcile card transactions to expenses automatically', kind: 'functional', priority: 'must', criteria: 3, assignments: ['be-04'], evidence: [], disposition: 'pending' },
  { id: 'REQ-011', title: 'Spend dashboard by category and trip', kind: 'functional', priority: 'must', criteria: 4, assignments: ['fe-03', 'be-02'], evidence: [], disposition: 'pending' },
  { id: 'REQ-012', title: 'Ledger with an append-only audit history', kind: 'functional', priority: 'must', criteria: 3, assignments: ['ar-03', 'db-03'], evidence: [e('Migration dry run · 0005', 14, 16, 'running', 'd1c07f8')], disposition: 'blocked', note: 'Held for database change approval (DBG-001).' },
  { id: 'REQ-013', title: 'Row-level security on all tenant tables', kind: 'non-functional', priority: 'must', criteria: 2, assignments: ['db-01', 'sec-02'], evidence: [e('RLS baseline', 9, 9, 'passed', '18d4fb6')], disposition: 'pending' },
  { id: 'REQ-014', title: 'Persist trips, fares and selections', kind: 'functional', priority: 'must', criteria: 3, assignments: ['db-02'], evidence: [e('Data integrity · migration 0004', 22, 22, 'passed', '7be03d1')], disposition: 'ready' },
  { id: 'REQ-015', title: 'Security regression passes before release', kind: 'non-functional', priority: 'must', criteria: 1, assignments: ['qa-03'], evidence: [], disposition: 'pending' },
  { id: 'REQ-016', title: 'Multi-currency expenses', kind: 'functional', priority: 'should', criteria: 2, assignments: [], evidence: [], disposition: 'deferred', note: 'Deferred by operator (D-025).' },
  { id: 'REQ-017', title: 'Optimizer p95 latency under 800 ms', kind: 'non-functional', priority: 'must', criteria: 1, assignments: ['be-03'], evidence: [e('Load test · 20 candidates', 1, 1, 'passed', 'c9e2a70')], disposition: 'pending' },
  { id: 'REQ-018', title: 'Trip planning meets acceptance criteria end to end', kind: 'non-functional', priority: 'must', criteria: 5, assignments: ['qa-01', 'qa-02'], evidence: [e('Contract test harness', 64, 64, 'passed', 'a41f9c2')], disposition: 'pending' },
  { id: 'REQ-019', title: 'Export an expense report as CSV', kind: 'functional', priority: 'should', criteria: 2, assignments: [], evidence: [], disposition: 'unplanned', note: 'No assignment yet — omitted from decomposition.' },
  { id: 'REQ-020', title: 'Organisation admins can invite members', kind: 'functional', priority: 'must', criteria: 2, assignments: ['be-01'], evidence: [], disposition: 'pending', note: 'Assignment accepted, but no qualification assertion maps to this requirement.' },
]

/** Work proposed or attempted with no approved requirement behind it. */
export type UntracedWork = { projectId: string; id: string; title: string; outcome: string; policy: string; at: string }

export const UNTRACED: UntracedWork[] = [
  { projectId: 'synq', id: 'fe-05', title: 'Loyalty points page', outcome: 'Held by PRD-002, rejected by operator', policy: 'PRD-002', at: '2025-06-10T15:22:00Z' },
  { projectId: 'adaptihire', id: 'be-01', title: 'Candidate self-scheduling endpoint', outcome: 'Held by PRD-002, rejected by operator', policy: 'PRD-002', at: '2025-06-12T10:02:00Z' },
]

/** Lighter, derived traceability for projects without a hand-written matrix. */
function derive(projectId: string, list: Assignment[]): Requirement[] {
  return list
    .filter((a) => a.ws !== 'qa')
    .map((a, i) => {
      const qa = list.filter((q) => q.ws === 'qa' && q.deps.includes(a.id))
      const qaFailed = qa.some((q) => q.status === 'failed')
      const qaPassed = qa.length > 0 && qa.every((q) => q.status === 'accepted')
      const evidence: Evidence[] = qa.map((q) =>
        e(q.title.replace('Qualification: ', ''), qaFailed ? 56 : 36, qaFailed ? 60 : 36, q.status === 'failed' ? 'failed' : q.status === 'accepted' ? 'passed' : 'running', q.commit?.sha),
      )
      const disposition: Disposition = qaFailed ? 'blocked' : qaPassed && a.status === 'accepted' ? 'ready' : 'pending'
      return {
        id: `REQ-${String(i + 1).padStart(3, '0')}`,
        title: a.title,
        kind: a.ws === 'arch' || a.ws === 'sec' ? 'non-functional' : 'functional',
        priority: 'must',
        criteria: 2 + (i % 3),
        assignments: [a.id, ...qa.map((q) => q.id)],
        evidence,
        disposition,
      }
    })
}

export function requirementsFor(projectId: string, list: Assignment[]): Requirement[] {
  return projectId === 'synq' ? SYNQ : derive(projectId, list)
}

export type TraceStatus = 'covered' | 'in-progress' | 'unevidenced' | 'gap' | 'failing' | 'deferred'

export const TRACE_META: Record<TraceStatus, { label: string; tone: 'ok' | 'run' | 'warn' | 'err' | 'idle' | 'review' }> = {
  covered: { label: 'Evidenced', tone: 'ok' },
  'in-progress': { label: 'In progress', tone: 'run' },
  unevidenced: { label: 'Unevidenced', tone: 'warn' },
  gap: { label: 'No assignment', tone: 'err' },
  failing: { label: 'Evidence failing', tone: 'err' },
  deferred: { label: 'Deferred', tone: 'idle' },
}

/** Trace status from the requirement and the live state of its assignments. */
export function traceStatus(r: Requirement, list: Assignment[]): TraceStatus {
  if (r.disposition === 'deferred') return 'deferred'
  if (!r.assignments.length) return 'gap'
  if (r.evidence.some((x) => x.status === 'failed')) return 'failing'
  const linked = r.assignments.map((id) => list.find((a) => a.id === id)).filter(Boolean) as Assignment[]
  const allAccepted = linked.length > 0 && linked.every((a) => a.status === 'accepted')
  const evidenced = r.evidence.length > 0 && r.evidence.every((x) => x.status === 'passed')
  if (allAccepted && evidenced) return 'covered'
  if (allAccepted && !evidenced) return 'unevidenced'
  return 'in-progress'
}

import { createStore, useStore, updateProject } from '../store'
import type { WorkStatus } from '../ui/Status'

/**
 * Qualification + release state, keyed by project. Everything here is simulated:
 * suite runs, corrective assignments and deployments advance on timers.
 */

export type Evaluator = { id: string; label: string; model: string | null }

export type Finding = { id: string; assertion: string; detail: string; severity: 'critical' | 'high' | 'medium' | 'low' }

export type Suite = {
  id: string
  name: string
  scope: string
  mandatory: boolean
  total: number
  passed: number
  failed: number
  skipped: number
  blocked: number
  status: WorkStatus
  commit: string
  evaluator: Evaluator
  spendUsd: number
  durationMin: number
  runAt: string
  evidence: string[]
  findings: Finding[]
  /** Why the suite cannot run yet. */
  waitingOn?: string
  /** Disposition note written by the evaluator. */
  disposition: string
  correctiveId?: string
}

export type Corrective = {
  id: string
  suiteId: string
  title: string
  agent: string
  model: string
  branch: string
  paths: string[]
  budgetUsd: number
  spentUsd: number
  maxAttempts: number
  attempts: number
  status: 'drafted' | 'executing' | 'review' | 'accepted' | 'failed'
}

export type ArchiveEntry = {
  id: string
  suiteName: string
  commit: string
  result: string
  at: string
  ref: string
}

export type DeployTarget = 'preview' | 'staging' | 'production'

export type Deployment = {
  status: 'idle' | 'deploying' | 'live' | 'rolled-back'
  progress: number
  step: string
  url: string
  commit?: string
  at?: string
}

export type Migration = { id: string; name: string; staging: boolean; production: boolean; reversible: boolean }

export type ConfigCheck = { key: string; preview: boolean; staging: boolean; production: boolean; note?: string }

export type ProjectQual = {
  candidate: string
  commit: string
  branch: string
  suites: Suite[]
  correctives: Corrective[]
  archive: ArchiveEntry[]
  autoCorrect: boolean
  correctiveCapUsd: number
  aiResidualAccepted: boolean
  acceptance: { by: string; at: string } | null
  securitySigned: boolean
  deploy: Record<DeployTarget, Deployment>
  migrations: Migration[]
  config: ConfigCheck[]
  log: { at: string; text: string }[]
}

const QE: Evaluator = { id: 'iqe-02', label: 'Independent Qualification Engineer · iqe-02', model: 'o4-mini' }
const QE_STRONG: Evaluator = { id: 'iqe-04', label: 'Independent Qualification Engineer · iqe-04', model: 'o3' }
const RUNNER: Evaluator = { id: 'det-runner', label: 'Deterministic runner · Vitest 1.6', model: null }
const PW: Evaluator = { id: 'det-browser', label: 'Deterministic runner · Playwright 1.44', model: null }

const COMMIT = 'a4f19c2e81b7'
const FIX_COMMIT = 'c81e0d3f4a92'

function synqSuites(): Suite[] {
  const base = { commit: COMMIT, runAt: '2025-06-12T10:48:00Z', findings: [] as Finding[] }
  return [
    { ...base, id: 'functional', name: 'Functional requirements', scope: 'PRD §2–§6 behaviours, 31 user flows', mandatory: true, total: 142, passed: 142, failed: 0, skipped: 0, blocked: 0, status: 'accepted', evaluator: RUNNER, spendUsd: 0, durationMin: 6, evidence: ['junit/functional-rc3.xml', 'coverage/lcov-rc3.html'], disposition: 'All PRD behaviours verified against rc-3.' },
    { ...base, id: 'acceptance', name: 'Acceptance criteria', scope: '38 approved acceptance criteria', mandatory: true, total: 38, passed: 38, failed: 0, skipped: 0, blocked: 0, status: 'accepted', evaluator: QE, spendUsd: 2.14, durationMin: 11, evidence: ['acceptance/matrix-rc3.csv', 'acceptance/walkthrough-rc3.webm'], disposition: 'Each criterion traced to a passing assertion and recorded evidence.' },
    { ...base, id: 'architecture', name: 'Architecture compliance', scope: 'Service boundaries, canonical rules, ADR-001–ADR-009', mandatory: true, total: 54, passed: 53, failed: 0, skipped: 1, blocked: 0, status: 'accepted', evaluator: QE_STRONG, spendUsd: 4.62, durationMin: 9, evidence: ['arch/boundary-report-rc3.json', 'arch/dup-scan-rc3.txt'], disposition: 'Compliant. One check skipped: ADR-007 (event bus) not used in this release.' },
    { ...base, id: 'contracts', name: 'Interface contracts', scope: 'OpenAPI v1.3 · 7 Supabase RPC contracts', mandatory: true, total: 61, passed: 61, failed: 0, skipped: 0, blocked: 0, status: 'accepted', evaluator: RUNNER, spendUsd: 0, durationMin: 3, evidence: ['contracts/schemathesis-rc3.json'], disposition: 'All responses conform to published contracts.' },
    { ...base, id: 'data', name: 'Data integrity', scope: 'Ledger reconciliation, FX rounding, migrations 0042–0044', mandatory: true, total: 47, passed: 47, failed: 0, skipped: 0, blocked: 0, status: 'accepted', evaluator: RUNNER, spendUsd: 0, durationMin: 5, evidence: ['data/reconcile-rc3.csv', 'data/migration-dryrun.log'], disposition: 'Ledger totals reconcile to the cent across 12k seeded trips.' },
    { ...base, id: 'security', name: 'Security', scope: 'SAST, dependency audit, secrets scan, DAST baseline', mandatory: true, total: 86, passed: 86, failed: 0, skipped: 0, blocked: 0, status: 'accepted', evaluator: QE_STRONG, spendUsd: 5.88, durationMin: 14, evidence: ['security/semgrep-rc3.sarif', 'security/zap-baseline.html', 'security/sbom.spdx.json'], disposition: 'No high or critical findings. 2 low findings accepted with 30-day expiry.' },
    {
      ...base,
      id: 'authz',
      name: 'Authorization boundaries',
      scope: 'Supabase RLS, household roles, service-role usage',
      mandatory: true,
      total: 44,
      passed: 41,
      failed: 3,
      skipped: 0,
      blocked: 0,
      status: 'failed',
      evaluator: QE_STRONG,
      spendUsd: 3.96,
      durationMin: 8,
      evidence: ['authz/rls-matrix-rc3.csv', 'authz/export-probe.har'],
      disposition: 'Rejected. A household viewer can read another household’s ledger through the export endpoint.',
      findings: [
        { id: 'AZ-031', assertion: 'Viewer cannot export ledger outside own household', detail: 'GET /api/ledger/export?household=… returns 200 for a foreign household id. The route uses the service-role client and skips the RLS policy.', severity: 'critical' },
        { id: 'AZ-032', assertion: 'Export honours trip-level sharing flags', detail: 'Private trips appear in the CSV for shared-household members.', severity: 'high' },
        { id: 'AZ-037', assertion: 'Service-role client is confined to server jobs', detail: 'supabase/server.ts exports the service-role client to the route layer.', severity: 'high' },
      ],
    },
    {
      ...base,
      id: 'ai',
      name: 'AI intelligence quality',
      scope: 'Itinerary savings recommendations · 120 golden cases',
      mandatory: true,
      total: 120,
      passed: 113,
      failed: 7,
      skipped: 0,
      blocked: 0,
      status: 'review',
      evaluator: QE_STRONG,
      spendUsd: 6.4,
      durationMin: 17,
      evidence: ['ai/eval-run-0612.jsonl', 'ai/rubric-v4.md', 'ai/failures-rc3.md'],
      disposition: 'Score 94.2% against a 90% threshold. 7 misses are conservative (no recommendation). Residual needs operator acceptance.',
      findings: [
        { id: 'AI-118', assertion: 'Recommends fare-class downgrade when savings > $80', detail: 'Declined to recommend on 4 multi-city itineraries; savings were real.', severity: 'low' },
        { id: 'AI-121', assertion: 'Cites the FX rate it used', detail: '3 responses omitted the rate source.', severity: 'medium' },
      ],
    },
    {
      ...base,
      id: 'browser',
      name: 'Browser and mobile experience',
      scope: 'Chrome, Safari, Firefox · iOS 17, Android 14 · 390–1440px',
      mandatory: true,
      total: 72,
      passed: 72,
      failed: 0,
      skipped: 0,
      blocked: 0,
      status: 'accepted',
      evaluator: PW,
      spendUsd: 0,
      durationMin: 12,
      evidence: ['playwright-report/rc3.zip', 'screens/ios-safari-17.png', 'a11y/axe-rc3.json'],
      disposition: 'Passed across the device matrix. Axe: 0 serious issues.',
    },
    {
      ...base,
      id: 'regression',
      name: 'Regression testing',
      scope: 'Full suite from rc-1 onwards',
      mandatory: true,
      total: 310,
      passed: 0,
      failed: 0,
      skipped: 0,
      blocked: 310,
      status: 'blocked',
      evaluator: RUNNER,
      spendUsd: 0,
      durationMin: 0,
      evidence: [],
      waitingOn: 'Runs on the corrected candidate once Authorization boundaries passes.',
      disposition: 'Not run. Running on rc-3 would be discarded by the authorization fix.',
    },
    {
      ...base,
      id: 'readiness',
      name: 'Production readiness',
      scope: 'Health checks, rollback drill, observability, limits',
      mandatory: true,
      total: 28,
      passed: 0,
      failed: 0,
      skipped: 0,
      blocked: 28,
      status: 'blocked',
      evaluator: QE,
      spendUsd: 0,
      durationMin: 0,
      evidence: [],
      waitingOn: 'Runs against the staging deployment.',
      disposition: 'Not run. Needs a live staging environment.',
    },
  ]
}

function seed(pid: string): ProjectQual {
  const suites = synqSuites()
  const synq = pid === 'synq'
  const done = pid === 'barrelhopper'
  const early = pid === 'adaptihire'
  const adjusted: Suite[] = suites.map((s) => {
    if (synq) return s
    if (done) return { ...s, passed: s.total, failed: 0, skipped: 0, blocked: 0, status: 'accepted', findings: [], waitingOn: undefined, evidence: s.evidence.length ? s.evidence : ['report.json'], disposition: 'Accepted.' }
    if (early) return { ...s, passed: 0, failed: 0, skipped: 0, blocked: 0, status: 'queued', findings: [], evidence: [], spendUsd: 0, durationMin: 0, waitingOn: 'Starts when an integration candidate exists.', disposition: 'Not started.' }
    // thepmnow: regression failing, the rest as Synq would be once corrected
    if (s.id === 'regression') return { ...s, passed: 296, failed: 14, blocked: 0, status: 'failed', waitingOn: undefined, evidence: ['junit/regression-rc5.xml'], disposition: 'Rejected. 14 regressions in report scheduling since rc-4.', findings: [{ id: 'RG-204', assertion: 'Weekly digest scheduling keeps tenant timezone', detail: 'Digests fire in UTC for 3 tenants after the scheduler refactor.', severity: 'high' }] }
    if (s.id === 'authz') return { ...s, passed: s.total, failed: 0, status: 'accepted', findings: [], disposition: 'Accepted.' }
    return s
  })
  const deploy: Record<DeployTarget, Deployment> = {
    preview: { status: 'live', progress: 1, step: 'Ready', url: `${pid}-rc3-bsg.vercel.app`, commit: COMMIT, at: '2025-06-12T10:41:00Z' },
    staging: { status: done ? 'live' : 'idle', progress: done ? 1 : 0, step: done ? 'Ready' : '', url: `staging.${pid}.buildsetgrow.dev`, commit: done ? COMMIT : undefined },
    production: { status: done ? 'live' : 'idle', progress: done ? 1 : 0, step: done ? 'Ready' : '', url: `${pid}.app`, commit: done ? COMMIT : undefined, at: done ? '2025-06-09T18:20:00Z' : undefined },
  }
  return {
    candidate: 'rc-3',
    commit: COMMIT,
    branch: 'integration/rc-3',
    suites: adjusted,
    correctives: synq
      ? [
          {
            id: 'fix-authz-01',
            suiteId: 'authz',
            title: 'Confine service-role client and enforce household scope on ledger export',
            agent: 'Security Engineer · sec-01',
            model: 'o3',
            branch: 'fix/authz-ledger-export',
            paths: ['app/api/ledger/export/route.ts', 'lib/supabase/server.ts', 'supabase/policies/ledger.sql'],
            budgetUsd: 14,
            spentUsd: 0,
            maxAttempts: 2,
            attempts: 0,
            status: 'drafted',
          },
        ]
      : [],
    archive: synq
      ? [
          { id: 'ar-3', suiteName: 'Browser and mobile experience', commit: '7d02be91c4e0', result: 'Failed 2 of 72 · iOS date picker overflow', at: '2025-06-12T07:55:00Z', ref: 'evidence://synq/rc-2/browser' },
          { id: 'ar-2', suiteName: 'Interface contracts', commit: '7d02be91c4e0', result: 'Failed 4 of 61 · /trips pagination shape', at: '2025-06-12T07:31:00Z', ref: 'evidence://synq/rc-2/contracts' },
          { id: 'ar-1', suiteName: 'Data integrity', commit: '3b9ae4017f55', result: 'Failed 1 of 47 · FX rounding on JPY', at: '2025-06-11T22:14:00Z', ref: 'evidence://synq/rc-1/data' },
        ]
      : [],
    autoCorrect: false,
    correctiveCapUsd: 15,
    aiResidualAccepted: done,
    acceptance: done ? { by: 'J. Marsh', at: '2025-06-09T17:02:00Z' } : null,
    securitySigned: done,
    deploy,
    migrations: [
      { id: '0042', name: 'create_household_members', staging: done, production: done, reversible: true },
      { id: '0043', name: 'ledger_export_view', staging: done, production: done, reversible: true },
      { id: '0044', name: 'add_fx_rate_source_column', staging: done, production: done, reversible: false },
    ],
    config: [
      { key: 'NEXT_PUBLIC_SUPABASE_URL', preview: true, staging: true, production: true },
      { key: 'SUPABASE_SERVICE_ROLE_KEY', preview: true, staging: true, production: true },
      { key: 'OPENAI_API_KEY', preview: true, staging: true, production: true },
      { key: 'AMADEUS_API_KEY', preview: true, staging: true, production: true },
      { key: 'PLAID_ENV', preview: true, staging: true, production: done, note: done ? undefined : 'Production is set to "sandbox"; the release manifest expects "production".' },
      { key: 'SENTRY_DSN', preview: true, staging: true, production: true },
    ],
    log: [],
  }
}

type State = { byProject: Record<string, ProjectQual> }

export const qualStore = createStore<State>({
  byProject: Object.fromEntries(['synq', 'thepmnow', 'adaptihire', 'barrelhopper'].map((id) => [id, seed(id)])),
})

const fallback: Record<string, ProjectQual> = {}

export function getQual(pid: string): ProjectQual {
  const s = qualStore.get().byProject[pid]
  if (s) return s
  const fresh = fallback[pid] ?? seed('adaptihire')
  qualStore.set((st) => ({ byProject: { ...st.byProject, [pid]: fresh } }))
  return fresh
}

/** For a project created this session, qualification has not started: show it as queued. */
export function useQual(pid: string): ProjectQual {
  return useStore(qualStore, (s) => s.byProject[pid] ?? (fallback[pid] ??= seed('adaptihire')))
}

function patch(pid: string, fn: (q: ProjectQual) => Partial<ProjectQual>) {
  const q = getQual(pid)
  qualStore.set((st) => ({ byProject: { ...st.byProject, [pid]: { ...q, ...st.byProject[pid], ...fn(st.byProject[pid] ?? q) } } }))
}

const nowIso = () => new Date().toISOString()
const log = (q: ProjectQual, text: string) => [{ at: nowIso(), text }, ...q.log].slice(0, 20)

function patchSuite(pid: string, id: string, p: Partial<Suite>) {
  patch(pid, (q) => ({ suites: q.suites.map((s) => (s.id === id ? { ...s, ...p } : s)) }))
}

function patchCorrective(pid: string, id: string, p: Partial<Corrective>) {
  patch(pid, (q) => ({ correctives: q.correctives.map((c) => (c.id === id ? { ...c, ...p } : c)) }))
}

/* ── Derived gates ───────────────────────────────────────────── */

export function mandatoryOpen(q: ProjectQual) {
  return q.suites.filter((s) => s.mandatory && s.status !== 'accepted')
}

/** What still stands between the candidate and human acceptance of qualification. */
export function acceptanceBlockers(q: ProjectQual): string[] {
  const out: string[] = []
  for (const s of mandatoryOpen(q)) {
    if (s.id === 'ai' && s.status === 'review') out.push('AI intelligence quality needs your residual-risk decision')
    else if (s.status === 'failed') out.push(`${s.name} failed ${s.failed} of ${s.total} assertions`)
    else if (s.status === 'executing') out.push(`${s.name} is running`)
    else out.push(`${s.name}: ${s.waitingOn ?? 'not yet run'}`)
  }
  return out
}

export type Gate = { id: string; label: string; ok: boolean; reason: string; action?: { label: string; to: 'qualification' | 'release' } }

export function productionGates(q: ProjectQual): Gate[] {
  const open = mandatoryOpen(q)
  const failedMandatory = q.suites.filter((s) => s.mandatory && s.status === 'failed')
  const security = q.suites.find((s) => s.id === 'security')!
  const configBad = q.config.filter((c) => !c.production)
  return [
    {
      id: 'suites',
      label: 'Mandatory qualification suites passed',
      ok: open.length === 0,
      reason: open.length === 0 ? `All ${q.suites.filter((s) => s.mandatory).length} mandatory suites accepted on ${q.commit.slice(0, 7)}` : `${open.length} outstanding: ${open.map((s) => s.name).join(', ')}`,
      action: open.length ? { label: 'Open qualification', to: 'qualification' } : undefined,
    },
    {
      id: 'acceptance',
      label: 'Qualification accepted by operator',
      ok: !!q.acceptance,
      reason: q.acceptance ? `Accepted by ${q.acceptance.by}` : 'Human acceptance has not been recorded',
      action: q.acceptance ? undefined : { label: 'Review & accept', to: 'qualification' },
    },
    {
      id: 'security',
      label: 'Security disposition signed',
      ok: q.securitySigned && security.status === 'accepted',
      reason: q.securitySigned ? 'Signed with 2 low findings accepted until Jul 12' : failedMandatory.some((s) => s.id === 'authz') ? 'Cannot sign while Authorization boundaries is failing' : 'Awaiting operator signature',
    },
    {
      id: 'staging',
      label: 'Staging verified with migrations applied',
      ok: q.deploy.staging.status === 'live' && q.deploy.staging.commit === q.commit && q.migrations.every((m) => m.staging),
      reason: q.deploy.staging.status === 'live' && q.deploy.staging.commit === q.commit ? 'Staging serving the candidate; 3 migrations applied' : 'Deploy the candidate to staging',
    },
    {
      id: 'config',
      label: 'Production configuration verified',
      ok: configBad.length === 0,
      reason: configBad.length ? configBad.map((c) => `${c.key} mismatch`).join(', ') : `${q.config.length} keys match the release manifest`,
    },
  ]
}

export function stagingBlocker(q: ProjectQual): string | null {
  const failing = q.suites.filter((s) => s.mandatory && s.status === 'failed')
  if (failing.length) return `${failing.map((s) => s.name).join(', ')} failing on ${q.candidate}. Staging takes a candidate with no failing mandatory suites.`
  const running = q.suites.filter((s) => s.status === 'executing')
  if (running.length) return `Wait for ${running.map((s) => s.name).join(', ')} to finish.`
  if (q.suites.some((s) => s.id === 'regression' && s.status !== 'accepted')) return 'Regression testing has not passed on this candidate.'
  return null
}

/* ── Actions ─────────────────────────────────────────────────── */

const later = (ms: number, fn: () => void) => setTimeout(fn, ms)

export function setAutoCorrect(pid: string, on: boolean) {
  patch(pid, (q) => ({ autoCorrect: on, log: log(q, on ? `Automatic corrective assignments authorized up to $${q.correctiveCapUsd} each` : 'Automatic corrective assignments now need approval') }))
  if (on) {
    const q = getQual(pid)
    q.correctives.filter((c) => c.status === 'drafted').forEach((c) => authorizeCorrective(pid, c.id))
  }
}

/** Runs a bounded corrective assignment, then re-qualifies its suite on the new commit. */
export function authorizeCorrective(pid: string, cid: string) {
  const c = getQual(pid).correctives.find((x) => x.id === cid)
  if (!c || c.status !== 'drafted') return
  patchCorrective(pid, cid, { status: 'executing', attempts: 1 })
  patch(pid, (q) => ({ log: log(q, `Corrective assignment ${cid} authorized ($${c.budgetUsd} cap, ${c.maxAttempts} attempts)`) }))
  later(2600, () => {
    patchCorrective(pid, cid, { status: 'review', spentUsd: 7.84 })
  })
  later(4200, () => {
    patchCorrective(pid, cid, { status: 'accepted', spentUsd: 8.31 })
    const q = getQual(pid)
    const s = q.suites.find((x) => x.id === c.suiteId)!
    // Old evidence goes to the archive, never back into active context.
    patch(pid, (qq) => ({
      archive: [
        { id: `ar-${Date.now()}`, suiteName: s.name, commit: s.commit, result: `Failed ${s.failed} of ${s.total} · ${s.findings[0]?.id ?? ''}`, at: nowIso(), ref: `evidence://${pid}/${qq.candidate}/${s.id}` },
        ...qq.archive,
      ],
      candidate: 'rc-4',
      commit: FIX_COMMIT,
      branch: 'integration/rc-4',
      deploy: { ...qq.deploy, preview: { ...qq.deploy.preview, commit: FIX_COMMIT, url: `${pid}-rc4-bsg.vercel.app`, at: nowIso() } },
      log: log(qq, `Fix merged as ${FIX_COMMIT.slice(0, 7)}; candidate advanced to rc-4. Re-running ${s.name}.`),
    }))
    patchSuite(pid, s.id, { status: 'executing', commit: FIX_COMMIT, passed: 0, failed: 0, blocked: 0, findings: [] })
    later(2400, () => {
      patchSuite(pid, s.id, {
        status: 'accepted',
        passed: s.total,
        failed: 0,
        spendUsd: +(s.spendUsd + 2.71).toFixed(2),
        runAt: nowIso(),
        evidence: s.id === 'authz' ? ['authz/rls-matrix-rc4.csv', 'authz/export-probe-rc4.har'] : s.evidence.map((e) => e.replace('rc3', 'rc4')),
        disposition: s.id === 'authz' ? 'Accepted. Export is scoped by household and the service-role client is server-only.' : 'Accepted on the corrected candidate.',
      })
      runRegression(pid)
    })
  })
}

function runRegression(pid: string) {
  patchSuite(pid, 'regression', { status: 'executing', commit: FIX_COMMIT, blocked: 0, waitingOn: undefined })
  patch(pid, (q) => ({ log: log(q, 'Dependency satisfied: Regression testing released to run on rc-4') }))
  // Other suites were evaluated on rc-3; contract-diff confirms the fix touched none of their scope.
  patch(pid, (q) => ({ suites: q.suites.map((s) => (s.status === 'accepted' && s.commit === COMMIT ? { ...s, commit: FIX_COMMIT } : s)) }))
  later(3000, () => {
    patchSuite(pid, 'regression', { status: 'accepted', passed: 308, skipped: 2, spendUsd: 0, durationMin: 9, runAt: nowIso(), evidence: ['junit/regression-rc4.xml'], disposition: 'No regressions. 2 skipped tests are quarantined flakes, tracked as TD-14.' })
  })
}

export function acceptAiResidual(pid: string) {
  patchSuite(pid, 'ai', { status: 'accepted', disposition: 'Accepted by operator with residual: conservative misses on multi-city itineraries tracked as follow-up.' })
  patch(pid, (q) => ({ aiResidualAccepted: true, log: log(q, 'Operator accepted AI quality residual (94.2% vs 90% threshold)') }))
}

export function rejectAiResidual(pid: string) {
  patchSuite(pid, 'ai', { status: 'failed', disposition: 'Rejected by operator. Recommendation recall must improve before release.' })
  patch(pid, (q) => ({
    correctives: [
      ...q.correctives,
      { id: 'fix-ai-01', suiteId: 'ai', title: 'Raise multi-city savings recall and cite FX source', agent: 'AI Intelligence Engineer · ai-02', model: 'gpt-4.1', branch: 'fix/ai-multicity-recall', paths: ['lib/intel/savings/*.ts', 'prompts/savings.v4.md'], budgetUsd: 12, spentUsd: 0, maxAttempts: 2, attempts: 0, status: 'drafted' },
    ],
    log: log(q, 'Operator rejected AI quality residual; corrective assignment drafted'),
  }))
}

export function acceptQualification(pid: string) {
  patch(pid, (q) => ({ acceptance: { by: 'J. Marsh', at: nowIso() }, log: log(q, 'Qualification accepted by J. Marsh') }))
  updateProject(pid, { phase: 'release' })
}

export function signSecurity(pid: string) {
  patch(pid, (q) => ({ securitySigned: true, log: log(q, 'Security disposition signed') }))
}

export function fixConfig(pid: string, key: string) {
  patch(pid, (q) => ({ config: q.config.map((c) => (c.key === key ? { ...c, production: true, note: undefined } : c)), log: log(q, `${key} set from release manifest in production`) }))
}

const STEPS: Record<DeployTarget, string[]> = {
  preview: ['Building', 'Uploading build output', 'Assigning preview URL', 'Ready'],
  staging: ['Building', 'Applying migrations 0042–0044', 'Seeding staging fixtures', 'Health checks', 'Ready'],
  production: ['Promoting staging build', 'Applying migrations 0042–0044', 'Health checks', 'Shifting traffic 10%', 'Shifting traffic 100%', 'Ready'],
}

export function deploy(pid: string, target: DeployTarget) {
  const steps = STEPS[target]
  const q = getQual(pid)
  patch(pid, (qq) => ({
    deploy: { ...qq.deploy, [target]: { ...qq.deploy[target], status: 'deploying', progress: 0, step: steps[0] } },
    log: log(qq, `${target[0].toUpperCase() + target.slice(1)} deployment of ${q.candidate} started`),
  }))
  steps.forEach((step, i) => {
    later((i + 1) * 900, () => {
      const last = i === steps.length - 1
      patch(pid, (qq) => {
        const d: Deployment = { ...qq.deploy[target], step, progress: (i + 1) / steps.length, status: last ? 'live' : 'deploying' }
        if (last) Object.assign(d, { commit: qq.commit, at: nowIso() })
        const migrations =
          step.startsWith('Applying migrations') && target !== 'preview'
            ? qq.migrations.map((m) => ({ ...m, [target]: true }))
            : qq.migrations
        return { deploy: { ...qq.deploy, [target]: d }, migrations, log: last ? log(qq, `${target[0].toUpperCase() + target.slice(1)} live at ${d.url}`) : qq.log }
      })
      if (last && target === 'staging') runReadiness(pid)
      if (last && target === 'production') updateProject(pid, { status: 'completed', phase: 'release' })
    })
  })
}

function runReadiness(pid: string) {
  patchSuite(pid, 'readiness', { status: 'executing', blocked: 0, waitingOn: undefined, commit: getQual(pid).commit })
  later(2800, () => {
    patchSuite(pid, 'readiness', { status: 'accepted', passed: 28, spendUsd: 1.92, durationMin: 7, runAt: nowIso(), evidence: ['readiness/staging-health.json', 'readiness/rollback-drill.log'], disposition: 'Health, alerts and rollback drill verified on staging.' })
  })
}

export function rollback(pid: string) {
  patch(pid, (q) => ({
    deploy: { ...q.deploy, production: { ...q.deploy.production, status: 'rolled-back', step: 'Rolled back to previous release' } },
    log: log(q, 'Production rolled back to previous release'),
  }))
  updateProject(pid, { status: 'intervention' })
}

import React, { useState } from 'react'
import { Archive, ArrowRight, Check, ExternalLink, FileText, Lock, ShieldCheck, Wrench, X } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { Button, Drawer, PageHeader, SectionHeading, SimulatedTag, StatusBadge, Table, Tabs, type Column } from '../shared/bsg/ui'
import { navigate, type Route } from '../shared/bsg/router'
import { useApp } from '../shared/bsg/store'
import { shortDateTime, shortSha, usd } from '../shared/bsg/format'
import {
  acceptAiResidual,
  acceptQualification,
  acceptanceBlockers,
  authorizeCorrective,
  rejectAiResidual,
  setAutoCorrect,
  useQual,
  type Corrective,
  type Suite,
} from '../shared/bsg/qualification/store'

type Props = Partial<typeof args> & { route?: Route }

export default function Qualification(props: Props) {
  const merged = { ...args, ...props }
  const pid = props.route?.projectId ?? merged.projectId
  const project = useApp((s) => s.projects.find((p) => p.id === pid))
  const q = useQual(pid)
  const [tab, setTab] = useState(props.route?.tab ?? merged.tab)
  const [openId, setOpenId] = useState<string | null>(null)
  const open = q.suites.find((s) => s.id === openId) ?? null

  const blockers = acceptanceBlockers(q)
  const mandatory = q.suites.filter((s) => s.mandatory)
  const accepted = mandatory.filter((s) => s.status === 'accepted').length
  const totals = q.suites.reduce((a, s) => ({ total: a.total + s.total, passed: a.passed + s.passed, failed: a.failed + s.failed }), { total: 0, passed: 0, failed: 0 })
  const spend = q.suites.reduce((a, s) => a + s.spendUsd, 0)
  const correctiveSpend = q.correctives.reduce((a, c) => a + c.spentUsd, 0)
  const pendingCorrectives = q.correctives.filter((c) => c.status === 'drafted').length
  const name = project?.name ?? 'Project'

  return (
    <AppShell>
      <PageHeader
        crumbs={[
          { label: 'Projects', to: { name: 'projects' } },
          { label: name, to: { name: 'project', projectId: pid } },
          { label: 'Qualification' },
        ]}
        title={
          <span className="flex flex-wrap items-center gap-2">
            Qualification
            <span className="font-mono text-[13px] font-normal text-ink-2">
              {q.candidate} · {shortSha(q.commit)}
            </span>
          </span>
        }
        description="Evaluated by qualification agents with read-only access to the candidate. Implementation agents cannot write to suites, results or evidence."
        actions={
          <Button icon={ArrowRight} onClick={() => navigate({ name: 'release', projectId: pid })}>
            Release
          </Button>
        }
      >
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { id: 'suites', label: 'Suites', count: q.suites.length },
            { id: 'corrective', label: 'Corrective assignments', count: q.correctives.length, tone: pendingCorrectives ? 'warn' : undefined },
            { id: 'archive', label: 'Evidence archive', count: q.archive.length },
          ]}
        />
      </PageHeader>

      <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-4 py-5 sm:px-6">
        {/* Release gate: the one thing the operator came for */}
        <section className={`rounded-lg border bg-surface ${q.acceptance ? 'border-ok/30' : blockers.length ? 'border-warn/40' : 'border-line'}`}>
          <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-start lg:gap-8">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {q.acceptance ? <ShieldCheck size={16} className="text-ok" /> : <Lock size={15} className="text-warn" />}
                <h2 className="text-[15px] font-semibold">
                  {q.acceptance
                    ? 'Qualification accepted. Release may proceed.'
                    : blockers.length
                      ? `Release blocked: ${blockers.length} mandatory condition${blockers.length > 1 ? 's' : ''} outstanding`
                      : 'All mandatory suites passed. Awaiting your acceptance.'}
                </h2>
              </div>
              {q.acceptance ? (
                <p className="mt-1 text-ink-2">
                  Accepted by {q.acceptance.by} on {shortDateTime(q.acceptance.at)} for {q.candidate} ({shortSha(q.commit)}).
                </p>
              ) : blockers.length ? (
                <ul className="mt-2 flex flex-col gap-1">
                  {blockers.map((b) => (
                    <li key={b} className="flex items-start gap-2 text-ink-2">
                      <span className="mt-[7px] size-1 shrink-0 rounded-full bg-warn" />
                      {b}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-ink-2">Every mandatory suite is accepted on {shortSha(q.commit)}. Your acceptance releases the candidate to production authorization.</p>
              )}
            </div>
            <div className="flex shrink-0 flex-col gap-2 lg:items-end">
              <Button
                variant="approve"
                icon={Check}
                disabled={blockers.length > 0 || !!q.acceptance}
                onClick={() => acceptQualification(pid)}
                title={blockers.length ? 'Available when every mandatory suite is accepted' : undefined}
              >
                {q.acceptance ? 'Accepted' : 'Accept qualification'}
              </Button>
              <span className="text-2xs text-ink-3">Human acceptance is required before production.</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
            <Figure label="Mandatory suites accepted" value={`${accepted} / ${mandatory.length}`} />
            <Figure label="Assertions passed" value={`${totals.passed.toLocaleString()} / ${totals.total.toLocaleString()}`} hint={totals.failed ? `${totals.failed} failing` : 'none failing'} tone={totals.failed ? 'err' : undefined} />
            <Figure label="Evaluation spend" value={usd(spend)} sim hint="Deterministic suites run as software" />
            <Figure label="Corrective spend" value={usd(correctiveSpend)} sim hint={`Capped at ${usd(q.correctiveCapUsd, 0)} per assignment`} />
          </div>
        </section>

        {tab === 'suites' && (
          <section>
            <SectionHeading
              title="Evaluation suites"
              meta={`Evaluated on ${q.branch}`}
              actions={
                <label className="flex cursor-pointer select-none items-center gap-2 text-xs text-ink-2">
                  <Toggle on={q.autoCorrect} onChange={(v) => setAutoCorrect(pid, v)} />
                  Auto-start corrective assignments up to {usd(q.correctiveCapUsd, 0)}
                </label>
              }
            />
            <Table<Suite>
              rows={q.suites}
              rowKey={(s) => s.id}
              onRowClick={(s) => setOpenId(s.id)}
              selectedKey={openId}
              rowTone={(s) => (s.status === 'failed' ? 'err' : s.status === 'review' ? 'warn' : undefined)}
              columns={SUITE_COLUMNS}
            />
            <p className="mt-2 text-2xs text-ink-3">Select a suite for findings, evidence and decisions. All runs and spend are simulated.</p>
          </section>
        )}

        {tab === 'corrective' && <CorrectiveList pid={pid} items={q.correctives} suites={q.suites} autoCorrect={q.autoCorrect} />}

        {tab === 'archive' && (
          <section>
            <SectionHeading title="Evidence archive" meta="Superseded results, retrievable by reference" />
            <p className="mb-3 max-w-2xl text-ink-2">
              Previous runs are stored here and kept out of the active engineering context. An agent loads one only by reference, with a recorded justification.
            </p>
            <div className="overflow-hidden rounded-lg border border-line bg-surface">
              {q.archive.length === 0 && <div className="px-4 py-8 text-center text-ink-3">No superseded runs yet.</div>}
              {q.archive.map((a) => (
                <div key={a.id} className="flex flex-col gap-1 border-b border-line px-4 py-3 last:border-b-0 sm:flex-row sm:items-center sm:gap-4">
                  <Archive size={14} className="hidden shrink-0 text-ink-3 sm:block" />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{a.suiteName}</div>
                    <div className="text-xs text-ink-2">{a.result}</div>
                  </div>
                  <span className="font-mono text-xs text-ink-2">{shortSha(a.commit)}</span>
                  <span className="truncate font-mono text-2xs text-ink-3 sm:w-64">{a.ref}</span>
                  <span className="text-xs text-ink-3 sm:w-28 sm:text-right">{shortDateTime(a.at)}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <SuiteDrawer pid={pid} suite={open} corrective={q.correctives.find((c) => c.suiteId === open?.id)} onClose={() => setOpenId(null)} />
    </AppShell>
  )
}

export const args = {
  projectId: 'synq',
  tab: 'suites',
}

export const argTypes = {
  projectId: { control: 'select', options: ['synq', 'thepmnow', 'adaptihire', 'barrelhopper'] },
  tab: { control: 'radio', options: ['suites', 'corrective', 'archive'] },
}

/* ── Pieces ──────────────────────────────────────────────────── */

const SUITE_COLUMNS: Column<Suite>[] = [
  {
    key: 'name',
    header: 'Suite',
    render: (s) => (
      <div className="min-w-[200px]">
        <div className="flex items-center gap-1.5 font-medium">
          {s.name}
          {!s.mandatory && <span className="text-2xs font-normal text-ink-3">optional</span>}
        </div>
        <div className="truncate text-2xs text-ink-3">{s.scope}</div>
      </div>
    ),
  },
  {
    key: 'assertions',
    header: 'Assertions',
    width: 'w-56',
    render: (s) => (
      <div className="flex min-w-[180px] flex-col gap-1">
        <AssertionBar s={s} />
        <div className="flex gap-2.5 text-2xs tabular-nums text-ink-3">
          <span className="text-ink-2">{s.total}</span>
          <span className="text-ok">{s.passed} pass</span>
          {s.failed > 0 && <span className="text-err">{s.failed} fail</span>}
          {s.skipped > 0 && <span>{s.skipped} skip</span>}
          {s.blocked > 0 && <span className="text-warn">{s.blocked} blocked</span>}
        </div>
      </div>
    ),
  },
  { key: 'commit', header: 'Commit', className: 'hidden md:table-cell', render: (s) => <span className="font-mono text-xs text-ink-2">{s.status === 'queued' ? '—' : shortSha(s.commit)}</span> },
  {
    key: 'evaluator',
    header: 'Evaluator',
    className: 'hidden lg:table-cell',
    render: (s) => (
      <div className="text-xs">
        <div className="text-ink-2">{s.evaluator.model ? s.evaluator.id : 'Deterministic'}</div>
        <div className="font-mono text-2xs text-ink-3">{s.evaluator.model ?? s.evaluator.label.split('· ')[1]}</div>
      </div>
    ),
  },
  { key: 'spend', header: 'Spend', align: 'right', className: 'hidden sm:table-cell', render: (s) => <span className="tabular-nums text-ink-2">{s.spendUsd ? usd(s.spendUsd) : '$0'}</span> },
  { key: 'status', header: 'Disposition', width: 'w-32', render: (s) => <StatusBadge status={s.status} label={s.status === 'review' ? 'Needs decision' : undefined} /> },
]

function AssertionBar({ s }: { s: Suite }) {
  const seg = (n: number) => `${(n / Math.max(1, s.total)) * 100}%`
  if (s.status === 'executing')
    return (
      <div className="relative h-1.5 overflow-hidden rounded-full bg-run-soft">
        <div className="absolute inset-y-0 w-1/3 rounded-full bg-run motion-safe:animate-[qual-scan_1.2s_linear_infinite]" />
        <style>{`@keyframes qual-scan{0%{left:-33%}100%{left:100%}}`}</style>
      </div>
    )
  return (
    <div className="flex h-1.5 overflow-hidden rounded-full bg-subtle">
      <div className="bg-ok" style={{ width: seg(s.passed) }} />
      <div className="bg-err" style={{ width: seg(s.failed) }} />
      <div className="bg-idle/50" style={{ width: seg(s.skipped) }} />
      <div className="bg-warn/40" style={{ width: seg(s.blocked) }} />
    </div>
  )
}

function Figure({ label, value, hint, tone, sim }: { label: string; value: string; hint?: string; tone?: 'err'; sim?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 bg-surface px-4 py-3">
      <span className="flex items-center gap-1.5 truncate text-xs text-ink-2">
        {label}
        {sim && <SimulatedTag />}
      </span>
      <span className={`text-lg font-semibold tabular-nums tracking-tight ${tone === 'err' ? 'text-err' : ''}`}>{value}</span>
      {hint && <span className="truncate text-2xs text-ink-3">{hint}</span>}
    </div>
  )
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`relative h-4 w-7 shrink-0 rounded-full transition-colors duration-150 ${on ? 'bg-accent' : 'bg-line-strong'}`}
    >
      <span className={`absolute top-0.5 size-3 rounded-full bg-white transition-transform duration-150 ease-out ${on ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
    </button>
  )
}

const SEVERITY: Record<string, string> = {
  critical: 'bg-err text-white',
  high: 'bg-err-soft text-err',
  medium: 'bg-warn-soft text-warn',
  low: 'bg-subtle text-ink-2',
}

function SuiteDrawer({ pid, suite, corrective, onClose }: { pid: string; suite: Suite | null; corrective?: Corrective; onClose: () => void }) {
  const s = suite
  return (
    <Drawer
      open={!!s}
      onClose={onClose}
      title={s?.name}
      subtitle={s && <span>{s.scope}</span>}
      footer={
        s?.status === 'review' && s.id === 'ai' ? (
          <>
            <Button variant="danger" icon={X} onClick={() => rejectAiResidual(pid)}>
              Reject, request correction
            </Button>
            <Button variant="approve" icon={Check} onClick={() => acceptAiResidual(pid)}>
              Accept residual
            </Button>
          </>
        ) : corrective?.status === 'drafted' ? (
          <Button variant="primary" icon={Wrench} onClick={() => authorizeCorrective(pid, corrective.id)}>
            Authorize corrective assignment
          </Button>
        ) : undefined
      }
    >
      {s && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={s.status} label={s.status === 'review' ? 'Needs decision' : undefined} />
            {s.mandatory && <span className="text-xs text-ink-2">Mandatory for release</span>}
          </div>

          <p className="text-ink">{s.disposition}</p>
          {s.waitingOn && <p className="rounded-md bg-warn-soft px-3 py-2 text-xs text-warn">{s.waitingOn}</p>}

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <Def k="Assertions" v={`${s.passed} passed · ${s.failed} failed · ${s.skipped} skipped · ${s.blocked} blocked`} wide />
            <Def k="Evaluated commit" v={<span className="font-mono">{s.status === 'queued' ? '—' : shortSha(s.commit)}</span>} />
            <Def k="Run" v={s.durationMin ? `${shortDateTime(s.runAt)} · ${s.durationMin}m` : 'Not run'} />
            <Def k="Evaluator" v={s.evaluator.label} wide />
            <Def k="Model" v={s.evaluator.model ? <span className="font-mono">{s.evaluator.model}</span> : 'None: runs as software'} />
            <Def k="Spend" v={<span className="inline-flex items-center gap-1.5">{usd(s.spendUsd)} <SimulatedTag /></span>} />
          </dl>

          {s.findings.length > 0 && (
            <div>
              <SectionHeading title="Findings" meta={`${s.findings.length}`} />
              <ul className="flex flex-col divide-y divide-line rounded-md border border-line">
                {s.findings.map((f) => (
                  <li key={f.id} className="flex flex-col gap-1 px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-2xs text-ink-3">{f.id}</span>
                      <span className={`rounded px-1.5 text-2xs font-medium capitalize ${SEVERITY[f.severity]}`}>{f.severity}</span>
                    </div>
                    <div className="font-medium">{f.assertion}</div>
                    <div className="text-xs text-ink-2">{f.detail}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {corrective && (
            <div>
              <SectionHeading title="Corrective assignment" meta={corrective.id} />
              <CorrectiveCard pid={pid} c={corrective} />
            </div>
          )}

          <div>
            <SectionHeading title="Evidence" meta={s.evidence.length ? `${s.evidence.length} artifacts` : undefined} />
            {s.evidence.length === 0 ? (
              <p className="text-xs text-ink-3">No artifacts until the suite runs.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {s.evidence.map((e) => (
                  <li key={e} className="flex items-center gap-2 text-xs">
                    <FileText size={13} className="text-ink-3" />
                    <span className="font-mono text-ink-2">{e}</span>
                    <ExternalLink size={11} className="text-ink-3" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Drawer>
  )
}

function Def({ k, v, wide }: { k: string; v: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'col-span-2' : ''}>
      <dt className="text-ink-3">{k}</dt>
      <dd className="mt-0.5 text-ink">{v}</dd>
    </div>
  )
}

const CORRECTIVE_LABEL: Record<Corrective['status'], { label: string; status: 'queued' | 'executing' | 'review' | 'accepted' | 'failed' }> = {
  drafted: { label: 'Awaiting authorization', status: 'queued' },
  executing: { label: 'Executing', status: 'executing' },
  review: { label: 'Deterministic tests passed', status: 'review' },
  accepted: { label: 'Merged · re-qualified', status: 'accepted' },
  failed: { label: 'Escalated', status: 'failed' },
}

function CorrectiveCard({ pid, c, showAction }: { pid: string; c: Corrective; showAction?: boolean }) {
  const meta = CORRECTIVE_LABEL[c.status]
  return (
    <div className="rounded-md border border-line bg-canvas/60 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 font-medium">{c.title}</div>
        <StatusBadge status={meta.status} label={meta.label} />
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-4">
        <Def k="Agent" v={c.agent} wide />
        <Def k="Model" v={<span className="font-mono">{c.model}</span>} />
        <Def k="Attempts" v={`${c.attempts} of ${c.maxAttempts}`} />
        <Def k="Branch" v={<span className="font-mono">{c.branch}</span>} wide />
        <Def k="Budget" v={`${usd(c.spentUsd)} of ${usd(c.budgetUsd, 0)}`} />
        <Def k="On failure" v="Escalate, no retry" />
      </dl>
      <div className="mt-3 text-2xs text-ink-3">Write access limited to</div>
      <div className="mt-1 flex flex-wrap gap-1">
        {c.paths.map((p) => (
          <span key={p} className="rounded bg-surface px-1.5 py-0.5 font-mono text-2xs text-ink-2 shadow-[0_0_0_1px_var(--color-line)]">
            {p}
          </span>
        ))}
      </div>
      {showAction && c.status === 'drafted' && (
        <div className="mt-3 flex justify-end">
          <Button size="sm" variant="primary" icon={Wrench} onClick={() => authorizeCorrective(pid, c.id)}>
            Authorize
          </Button>
        </div>
      )}
    </div>
  )
}

function CorrectiveList({ pid, items, suites, autoCorrect }: { pid: string; items: Corrective[]; suites: Suite[]; autoCorrect: boolean }) {
  return (
    <section>
      <SectionHeading title="Corrective assignments" meta="Generated from failed assertions, bounded by budget, attempts and paths" />
      <p className="mb-3 max-w-2xl text-ink-2">
        {autoCorrect
          ? 'Automatic: failures start a corrective assignment immediately when it fits the cap. Anything larger comes to you.'
          : 'Manual: each corrective assignment waits for your authorization before it starts.'}
      </p>
      {items.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface px-4 py-8 text-center text-ink-3">No corrective work on this candidate.</div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {items.map((c) => (
            <div key={c.id}>
              <div className="mb-1.5 text-xs text-ink-3">From {suites.find((s) => s.id === c.suiteId)?.name}</div>
              <CorrectiveCard pid={pid} c={c} showAction />
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

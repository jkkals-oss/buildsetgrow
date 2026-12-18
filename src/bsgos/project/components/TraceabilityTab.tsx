import React, { useMemo, useState } from 'react'
import { ArrowRight, Search } from 'lucide-react'

import type { Project } from '../../shared/bsg/data/projects'
import type { Assignment } from '../../shared/bsg/data/engineering'
import {
  DISPOSITION_META,
  TRACE_META,
  UNTRACED,
  requirementsFor,
  traceStatus,
  type Requirement,
  type TraceStatus,
} from '../../shared/bsg/data/traceability'
import { SectionHeading, SimulatedTag, StatusBadge, StatusDot, Table, WORK_STATUS } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'
import { shortDateTime } from '../../shared/bsg/format'

type Props = { project: Project; assignments: Assignment[] }
type Row = Requirement & { trace: TraceStatus }

const FILTERS: { id: 'all' | 'gaps' | TraceStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'gaps', label: 'Gaps' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'covered', label: 'Evidenced' },
  { id: 'deferred', label: 'Deferred' },
]

const GAP: TraceStatus[] = ['gap', 'unevidenced', 'failing']

export function TraceabilityTab({ project, assignments }: Props) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all')
  const [kind, setKind] = useState<'all' | 'functional' | 'non-functional'>('all')
  const [q, setQ] = useState('')

  const rows: Row[] = useMemo(
    () => requirementsFor(project.id, assignments).map((r) => ({ ...r, trace: traceStatus(r, assignments) })),
    [project.id, assignments],
  )
  const linkedIds = new Set(rows.flatMap((r) => r.assignments))
  const untraced = [
    ...assignments.filter((a) => !linkedIds.has(a.id)).map((a) => ({ id: a.id, title: a.title, outcome: `${WORK_STATUS[a.status].label} — no requirement link`, policy: 'PRD-001', at: a.updatedAt })),
    ...UNTRACED.filter((u) => u.projectId === project.id),
  ]

  const visible = rows.filter(
    (r) =>
      (filter === 'all' || (filter === 'gaps' ? GAP.includes(r.trace) : r.trace === filter)) &&
      (kind === 'all' || r.kind === kind) &&
      (!q || `${r.id} ${r.title} ${r.assignments.join(' ')}`.toLowerCase().includes(q.toLowerCase())),
  )

  const active = rows.filter((r) => r.trace !== 'deferred')
  const count = (s: TraceStatus) => rows.filter((r) => r.trace === s).length
  const gaps = rows.filter((r) => GAP.includes(r.trace)).length
  const open = (id: string) => navigate({ name: 'assignment', projectId: project.id, assignmentId: id })
  const find = (id: string) => assignments.find((a) => a.id === id)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-x-10 gap-y-4 border-b border-line pb-5">
        <Figure label="Requirements" value={`${rows.length}`} hint={`PRD v3 · ${rows.reduce((n, r) => n + r.criteria, 0)} acceptance criteria`} />
        <Figure label="Linked to assignments" value={`${active.filter((r) => r.assignments.length).length} / ${active.length}`} />
        <Figure label="Evidenced by qualification" value={`${count('covered')} / ${active.length}`} />
        <Figure label="In release candidate" value={`${rows.filter((r) => r.disposition === 'ready').length}`} />
        <Figure label="Gaps" value={`${gaps}`} tone={gaps ? 'text-warn' : 'text-ok'} hint={`${count('gap')} unassigned · ${count('unevidenced')} unevidenced · ${count('failing')} failing`} />
        <span className="ml-auto flex items-center gap-1.5 text-2xs text-ink-3">
          Enforced by PRD-001, PRD-003 <SimulatedTag />
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative flex-1 basis-56 sm:max-w-xs">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search requirement or assignment"
            className="h-8 w-full rounded-md border border-line bg-surface pl-8 pr-2 text-[13px] outline-none placeholder:text-ink-3 focus:border-line-strong"
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const n = f.id === 'all' ? rows.length : f.id === 'gaps' ? gaps : count(f.id)
            const on = filter === f.id
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs transition-colors duration-150 ${
                  on ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink'
                }`}
              >
                {f.label}
                <span className={`tabular-nums ${on ? 'text-white/70' : f.id === 'gaps' && n ? 'text-warn' : 'text-ink-3'}`}>{n}</span>
              </button>
            )
          })}
        </div>
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as typeof kind)}
          className="h-7 rounded-md border border-line bg-surface px-2 text-xs outline-none focus:border-line-strong"
        >
          <option value="all">Functional and non-functional</option>
          <option value="functional">Functional</option>
          <option value="non-functional">Non-functional</option>
        </select>
      </div>

      <Table
        rows={visible}
        rowKey={(r) => r.id}
        empty="No requirements match these filters."
        rowTone={(r) => (r.trace === 'gap' || r.trace === 'failing' ? 'err' : r.trace === 'unevidenced' ? 'warn' : undefined)}
        columns={[
          {
            key: 'req',
            header: 'Requirement',
            width: 'min-w-[240px]',
            render: (r) => (
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-2xs text-ink-3">
                  <span className="font-mono">{r.id}</span>
                  <span>{r.priority === 'must' ? 'Must' : 'Should'}</span>
                  {r.kind === 'non-functional' && <span>· NFR</span>}
                </div>
                <div className="text-[13px] leading-snug">{r.title}</div>
              </div>
            ),
          },
          {
            key: 'asg',
            header: 'Assignments',
            render: (r) =>
              r.assignments.length ? (
                <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                  {r.assignments.map((id) => {
                    const a = find(id)
                    return (
                      <span key={id} className="inline-flex items-center gap-1 font-mono text-2xs text-ink-2">
                        <StatusDot tone={a ? WORK_STATUS[a.status].tone : 'idle'} className="!size-1.5 [&>span]:!size-1.5" />
                        {id}
                      </span>
                    )
                  })}
                </div>
              ) : (
                <span className="text-xs text-ink-3">—</span>
              ),
          },
          {
            key: 'commit',
            header: 'Commits',
            className: 'hidden lg:table-cell',
            render: (r) => {
              const shas = [...new Set(r.assignments.map((id) => find(id)?.commit?.sha).filter(Boolean))]
              return shas.length ? <span className="font-mono text-2xs text-ink-2">{shas.slice(0, 3).join(' ')}</span> : <span className="text-xs text-ink-3">—</span>
            },
          },
          {
            key: 'ev',
            header: 'Qualification evidence',
            className: 'hidden md:table-cell',
            render: (r) =>
              r.evidence.length ? (
                <div className="space-y-0.5">
                  {r.evidence.map((x) => (
                    <div key={x.suite} className="flex items-center gap-1.5 text-xs">
                      <StatusDot tone={x.status === 'passed' ? 'ok' : x.status === 'failed' ? 'err' : 'run'} className="!size-1.5 [&>span]:!size-1.5" />
                      <span className="tabular-nums">
                        {x.passed}/{x.total}
                      </span>
                      <span className="max-w-[180px] truncate text-ink-3">{x.suite}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-ink-3">None yet</span>
              ),
          },
          { key: 'disp', header: 'Release disposition', render: (r) => <StatusBadge tone={DISPOSITION_META[r.disposition].tone} label={DISPOSITION_META[r.disposition].label} /> },
          { key: 'trace', header: 'Trace', render: (r) => <StatusBadge tone={TRACE_META[r.trace].tone} label={TRACE_META[r.trace].label} /> },
        ]}
        renderExpanded={(r) => (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <div className="mb-1.5 text-2xs font-medium text-ink-2">Engineering assignments · {r.criteria} acceptance criteria</div>
              {r.assignments.length === 0 ? (
                <p className="text-xs text-ink-3">{r.note ?? 'No assignment carries this requirement.'}</p>
              ) : (
                <ul className="divide-y divide-line rounded-md border border-line bg-surface">
                  {r.assignments.map((id) => {
                    const a = find(id)
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          onClick={() => open(id)}
                          className="grid w-full grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-x-3 px-3 py-1.5 text-left transition-colors duration-150 hover:bg-subtle/70 sm:grid-cols-[48px_minmax(0,1fr)_64px_auto]"
                        >
                          <span className="font-mono text-2xs text-ink-3">{id}</span>
                          <span className="truncate text-xs">{a?.title}</span>
                          <span className="hidden font-mono text-2xs text-ink-3 sm:block">{a?.commit?.sha ?? '—'}</span>
                          {a && <StatusBadge status={a.status} />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
              {r.note && r.assignments.length > 0 && <p className="mt-2 text-xs text-ink-2">{r.note}</p>}
            </div>
            <div className="min-w-0">
              <div className="mb-1.5 text-2xs font-medium text-ink-2">Qualification evidence</div>
              {r.evidence.length === 0 ? (
                <p className="text-xs text-ink-3">No assertion maps to this requirement yet. PRD-003 blocks release until one does.</p>
              ) : (
                <ul className="space-y-1">
                  {r.evidence.map((x) => (
                    <li key={x.suite} className="flex items-center justify-between gap-3 text-xs">
                      <span className="min-w-0 truncate">{x.suite}</span>
                      <span className="shrink-0 tabular-nums text-ink-2">
                        {x.passed}/{x.total} · <span className="font-mono text-2xs text-ink-3">{x.commit ?? '—'}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <button
                type="button"
                onClick={() => navigate({ name: 'qualification', projectId: project.id })}
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent-strong hover:text-accent"
              >
                Open qualification center <ArrowRight size={12} />
              </button>
            </div>
          </div>
        )}
      />

      <section>
        <SectionHeading title="Work without an approved requirement" meta="Scope creep is held at planning by PRD-001 and PRD-002" />
        {untraced.length === 0 ? (
          <p className="text-xs text-ink-3">None. Every assignment traces to the PRD.</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
            {untraced.map((u) => (
              <li key={u.id + u.title} className="flex flex-wrap items-center gap-x-4 gap-y-0.5 px-4 py-2.5">
                <span className="font-mono text-2xs text-ink-3">{u.id}</span>
                <span className="min-w-0 flex-1 text-[13px]">{u.title}</span>
                <span className="text-xs text-ink-2">{u.outcome}</span>
                <span className="font-mono text-2xs text-ink-3">{u.policy}</span>
                <span className="text-2xs text-ink-3">{shortDateTime(u.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function Figure({ label, value, hint, tone = 'text-ink' }: { label: string; value: string; hint?: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <div className="text-xs text-ink-2">{label}</div>
      <div className={`mt-1 text-xl font-semibold tabular-nums tracking-tight ${tone}`}>{value}</div>
      {hint && <div className="mt-0.5 text-2xs text-ink-3">{hint}</div>}
    </div>
  )
}

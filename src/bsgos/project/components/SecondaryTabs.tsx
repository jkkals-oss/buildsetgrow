import React, { useMemo, useState } from 'react'
import { ArrowRight, Lock, Search } from 'lucide-react'

import type { Project } from '../../shared/bsg/data/projects'
import { CONTRACTS, WORKSTREAMS, detailFor, type Assignment } from '../../shared/bsg/data/engineering'
import { Button, SectionHeading, SimulatedTag, StatusBadge, StatusDot, Table } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'
import { shortDateTime, usd } from '../../shared/bsg/format'
import { useEng } from '../../shared/bsg/engineering'

/* ── Decisions ─────────────────────────────────────────────────────── */

export function DecisionsTab({ project }: { project: Project }) {
  const all = useEng((s) => s.decisions)
  const [q, setQ] = useState('')
  const [who, setWho] = useState<'all' | 'human' | 'autonomous'>('all')
  const rows = all.filter(
    (d) =>
      d.projectId === project.id &&
      (who === 'all' || d.authority === who) &&
      (!q || `${d.id} ${d.title} ${d.summary} ${d.category} ${d.refs.join(' ')}`.toLowerCase().includes(q.toLowerCase())),
  )
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="relative flex-1 basis-60 sm:max-w-xs">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search decisions, assignments, categories"
            className="h-8 w-full rounded-md border border-line bg-surface pl-8 pr-2 text-[13px] outline-none placeholder:text-ink-3 focus:border-line-strong"
          />
        </label>
        <div className="flex rounded-md border border-line bg-surface p-0.5">
          {(['all', 'human', 'autonomous'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setWho(k)}
              className={`h-6 rounded px-2.5 text-xs transition-colors duration-150 ${who === k ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink'}`}
            >
              {k === 'all' ? 'All' : k === 'human' ? 'Human authority' : 'Autonomous'}
            </button>
          ))}
        </div>
        <Button size="sm" className="ml-auto" onClick={() => navigate({ name: 'manager', projectId: project.id })} iconRight={ArrowRight}>
          Full register in Product Manager
        </Button>
      </div>
      <Table
        rows={rows}
        rowKey={(d) => d.id}
        empty="No decisions match."
        columns={[
          { key: 'id', header: 'ID', render: (d) => <span className="font-mono text-2xs text-ink-3">{d.id}</span> },
          {
            key: 'title',
            header: 'Decision',
            width: 'min-w-[280px]',
            render: (d) => (
              <div>
                <div className="font-medium">{d.title}</div>
                <div className="text-xs text-ink-2">{d.summary}</div>
              </div>
            ),
          },
          { key: 'cat', header: 'Category', render: (d) => <span className="text-xs text-ink-2">{d.category}</span> },
          {
            key: 'auth',
            header: 'Authority',
            render: (d) => <StatusBadge tone={d.authority === 'human' ? 'accent' : 'idle'} label={d.authority === 'human' ? 'Human' : 'Autonomous'} />,
          },
          { key: 'by', header: 'Decided by', className: 'hidden md:table-cell', render: (d) => <span className="text-xs">{d.by}</span> },
          { key: 'at', header: 'When', className: 'hidden md:table-cell', render: (d) => <span className="whitespace-nowrap text-xs text-ink-3">{shortDateTime(d.at)}</span> },
        ]}
      />
    </div>
  )
}

/* ── Files & Contracts ─────────────────────────────────────────────── */

export function FilesTab({ project, assignments }: { project: Project; assignments: Assignment[] }) {
  const contracts = useMemo(() => {
    if (project.id === 'synq') return CONTRACTS
    const seen = new Map<string, (typeof CONTRACTS)[number]>()
    assignments.forEach((a) =>
      detailFor(a).contracts.forEach((c) => {
        const prev = seen.get(c.name)
        seen.set(c.name, {
          id: c.id,
          name: c.name,
          version: c.version,
          owner: prev?.owner ?? a.agent,
          consumers: [...(prev?.consumers ?? []), a.id],
          path: `packages/contracts/${c.id}/${c.version}.yaml`,
          status: 'approved',
        })
      }),
    )
    return [...seen.values()]
  }, [project.id, assignments])

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
      <section className="min-w-0">
        <SectionHeading title="Architectural contracts" meta="Loaded into each consuming assignment’s context by default" />
        <Table
          rows={contracts}
          rowKey={(c) => c.id}
          columns={[
            {
              key: 'name',
              header: 'Contract',
              render: (c) => (
                <div>
                  <div className="font-medium">{c.name}</div>
                  <div className="font-mono text-2xs text-ink-3">{c.path}</div>
                </div>
              ),
            },
            { key: 'v', header: 'Version', render: (c) => <span className="font-mono text-xs">{c.version}</span> },
            { key: 'owner', header: 'Owner', className: 'hidden md:table-cell', render: (c) => <span className="font-mono text-2xs text-ink-2">{c.owner}</span> },
            {
              key: 'consumers',
              header: 'Consumers',
              render: (c) => <span className="font-mono text-2xs text-ink-2">{c.consumers.join(', ')}</span>,
            },
            { key: 's', header: 'Status', render: (c) => <StatusBadge tone={c.status === 'approved' ? 'ok' : 'review'} label={c.status === 'approved' ? 'Approved' : 'Draft'} /> },
          ]}
        />
      </section>
      <section className="min-w-0">
        <SectionHeading title="File ownership" meta="One owner per path; other agents read only" />
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {WORKSTREAMS.map((w) => {
            const list = assignments.filter((a) => a.ws === w.id)
            if (!list.length) return null
            const paths = detailFor(list[0]).paths
            return (
              <li key={w.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-4 py-2.5">
                <div className="min-w-0">
                  <div className="text-[13px] font-medium">{w.name}</div>
                  <div className="font-mono text-2xs text-ink-3">{list[0].agent}</div>
                </div>
                <div className="flex flex-col items-end gap-0.5">
                  {paths.map((p) => (
                    <span key={p} className="flex items-center gap-1 font-mono text-2xs text-ink-2">
                      <Lock size={10} className="text-ink-3" />
                      {p}
                    </span>
                  ))}
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

/* ── Qualification ─────────────────────────────────────────────────── */

const SUITES: { name: string; mandatory: boolean; key: string }[] = [
  { name: 'Functional requirements', mandatory: true, key: 'fn' },
  { name: 'Acceptance criteria', mandatory: true, key: 'ac' },
  { name: 'Architecture compliance', mandatory: true, key: 'arch' },
  { name: 'Interface contracts', mandatory: true, key: 'contract' },
  { name: 'Security and authorization boundaries', mandatory: true, key: 'sec' },
  { name: 'AI intelligence quality', mandatory: true, key: 'ai' },
  { name: 'Browser and mobile experience', mandatory: false, key: 'ux' },
  { name: 'Regression', mandatory: true, key: 'reg' },
]

function suiteState(project: Project, key: string): { status: Assignment['status']; passed: number; total: number } {
  if (project.status === 'completed') return { status: 'accepted', passed: 40, total: 40 }
  if (project.phase === 'qualification') {
    if (key === 'ai') return { status: 'failed', passed: 56, total: 60 }
    return { status: 'accepted', passed: 36, total: 36 }
  }
  if (project.id === 'synq') {
    if (key === 'contract') return { status: 'accepted', passed: 64, total: 64 }
    if (key === 'arch') return { status: 'executing', passed: 21, total: 30 }
  }
  return { status: 'queued', passed: 0, total: 0 }
}

/** One line for the collapsed Qualification section. */
export function suiteSummary(project: Project) {
  const rows = SUITES.map((s) => ({ ...s, ...suiteState(project, s.key) }))
  const failed = rows.filter((r) => r.status === 'failed').length
  const passed = rows.filter((r) => r.status === 'accepted').length
  const outstanding = rows.filter((r) => r.mandatory && r.status !== 'accepted').length
  const text = failed
    ? `${failed} suite failed · release blocked`
    : outstanding
      ? `${passed} of ${rows.length} suites passed · ${outstanding} mandatory outstanding`
      : 'All mandatory suites passed'
  return { failed, outstanding, text }
}

export function QualificationTab({ project }: { project: Project; assignments: Assignment[] }) {
  const rows = SUITES.map((s) => ({ ...s, ...suiteState(project, s.key) }))
  const blocking = rows.filter((r) => r.mandatory && r.status !== 'accepted').length
  return (
    <div className="max-w-4xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-ink-2">
          Evaluated independently by <span className="font-mono text-xs">qualifier-01</span>, which cannot modify implementation branches.{' '}
          {blocking ? <span className="text-warn">{blocking} mandatory suites outstanding — release is blocked.</span> : <span className="text-ok">All mandatory suites passed.</span>}
        </p>
        <Button size="sm" iconRight={ArrowRight} onClick={() => navigate({ name: 'qualification', projectId: project.id })}>
          Open qualification center
        </Button>
      </div>
      <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
        {rows.map((r) => (
          <li key={r.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-2.5 sm:grid-cols-[minmax(0,1fr)_90px_120px]">
            <span className="min-w-0 truncate">
              {r.name}
              {r.mandatory && <span className="ml-2 text-2xs text-ink-3">Mandatory</span>}
            </span>
            <span className="hidden text-right text-xs tabular-nums text-ink-2 sm:block">{r.total ? `${r.passed} / ${r.total}` : '—'}</span>
            <span className="justify-self-end">
              <StatusBadge status={r.status} label={r.status === 'accepted' ? 'Passed' : r.status === 'queued' ? 'Not run' : undefined} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ── Releases ──────────────────────────────────────────────────────── */

function releaseConditions(project: Project, assignments: Assignment[]): [string, boolean][] {
  const open = assignments.filter((a) => a.status !== 'accepted').length
  const done = project.status === 'completed'
  return [
    ['All assignments accepted', open === 0],
    ['Mandatory qualification suites passed', done || (project.phase === 'release')],
    ['Database migrations verified on staging', done || project.phase === 'release'],
    ['Security disposition recorded', done || project.phase === 'release'],
    ['Production release authorized by operator', done],
  ]
}

/** Count of release conditions met, for the collapsed Release section. */
export function releaseSummary(project: Project, assignments: Assignment[]) {
  const c = releaseConditions(project, assignments)
  return { met: c.filter(([, ok]) => ok).length, total: c.length }
}

export function ReleasesTab({ project, assignments }: { project: Project; assignments: Assignment[] }) {
  const done = project.status === 'completed'
  const conditions = releaseConditions(project, assignments)
  return (
    <div className="max-w-3xl">
      <section>
        <SectionHeading title="Release conditions" meta="Production stays locked until each is met" />
        <ul className="space-y-2">
          {conditions.map(([t, ok]) => (
            <li key={t} className="flex items-center gap-2.5 text-[13px]">
              <StatusDot tone={ok ? 'ok' : 'idle'} />
              <span className={ok ? 'text-ink' : 'text-ink-2'}>{t}</span>
            </li>
          ))}
        </ul>
        <Button className="mt-4" variant={done ? 'secondary' : 'primary'} iconRight={ArrowRight} onClick={() => navigate({ name: 'release', projectId: project.id })}>
          {done ? 'View release record' : 'Open release preparation'}
        </Button>
      </section>
    </div>
  )
}

/* ── Activity ──────────────────────────────────────────────────────── */

export function ActivityTab({ project }: { project: Project }) {
  const events = useEng((s) => s.activity).filter((e) => e.projectId === project.id)
  return (
    <div className="max-w-3xl">
      <SectionHeading title="Material activity" meta="Routine agent steps are summarised, not streamed" actions={<SimulatedTag />} />
      <ol className="relative border-l border-line pl-5">
        {events.map((e) => (
          <li key={e.id} className="relative pb-4 last:pb-0">
            <StatusDot tone={e.tone} className="absolute -left-[24.5px] top-1.5 ring-4 ring-canvas" />
            <div className="text-[13px]">
              {e.text}
              {e.ref && (
                <button
                  type="button"
                  onClick={() => navigate({ name: 'assignment', projectId: project.id, assignmentId: e.ref })}
                  className="ml-2 font-mono text-2xs text-accent-strong hover:underline"
                >
                  {e.ref}
                </button>
              )}
            </div>
            <div className="text-2xs text-ink-3">
              {e.actor} · {shortDateTime(e.at)}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

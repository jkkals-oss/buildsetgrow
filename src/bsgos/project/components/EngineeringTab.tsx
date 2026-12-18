import React, { useState } from 'react'
import { ArrowRight } from 'lucide-react'

import type { Project } from '../../shared/bsg/data/projects'
import { WORKSTREAMS, type Assignment, type Workstream } from '../../shared/bsg/data/engineering'
import { SimulatedTag, StatusBadge, Table, WORK_STATUS, type Column, type WorkStatus } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'
import { tokens, usd } from '../../shared/bsg/format'
import { byUrgency, currentAssignment, unmetDeps, workstreamStatus } from '../../shared/bsg/engineering'

type Props = { project: Project; assignments: Assignment[] }

type Row = { ws: Workstream; list: Assignment[]; cur?: Assignment; status: WorkStatus }

const ORDER: WorkStatus[] = ['queued', 'executing', 'blocked', 'review', 'accepted', 'failed']

export function EngineeringTab({ project, assignments }: Props) {
  const [filter, setFilter] = useState<WorkStatus | 'all'>('all')
  const open = (id: string) => navigate({ name: 'assignment', projectId: project.id, assignmentId: id })

  const rows: Row[] = WORKSTREAMS.map((ws) => {
    const list = assignments.filter((a) => a.ws === ws.id)
    return { ws, list, cur: currentAssignment(list), status: workstreamStatus(list) }
  }).filter((r) => r.list.length && (filter === 'all' || r.list.some((a) => a.status === filter)))

  const columns: Column<Row>[] = [
    {
      key: 'ws',
      header: 'Workstream',
      width: 'min-w-[180px]',
      render: (r) => (
        <div className="min-w-0">
          <div className="font-medium">{r.ws.name}</div>
          <div className="font-mono text-2xs text-ink-3">
            {r.cur?.agent ?? r.ws.agent} · {r.cur?.model ?? r.ws.model}
          </div>
        </div>
      ),
    },
    {
      key: 'cur',
      header: 'Current assignment',
      width: 'min-w-[200px]',
      render: (r) =>
        r.cur && (
          <button type="button" onClick={(e) => (e.stopPropagation(), open(r.cur!.id))} className="block max-w-[260px] text-left hover:text-accent-strong">
            <span className="font-mono text-2xs text-ink-3">{r.cur.id}</span> <span className="line-clamp-1">{r.cur.title}</span>
          </button>
        ),
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'deps',
      header: 'Dependencies',
      render: (r) => {
        const waiting = r.cur ? unmetDeps(r.cur, assignments) : []
        return waiting.length ? (
          <span className="text-xs text-warn">Waiting on {waiting.join(', ')}</span>
        ) : (
          <span className="text-xs text-ink-3">{r.cur?.deps.length ? 'Satisfied' : 'None'}</span>
        )
      },
    },
    {
      key: 'branch',
      header: 'Branch',
      className: 'hidden xl:table-cell',
      render: (r) => <span className="block max-w-[180px] truncate font-mono text-2xs text-ink-2">{r.cur?.branch}</span>,
    },
    {
      key: 'commit',
      header: 'Latest commit',
      className: 'hidden lg:table-cell',
      render: (r) => (r.cur?.commit ? <span className="font-mono text-2xs text-ink-2">{r.cur.commit.sha}</span> : <span className="text-ink-3">—</span>),
    },
    {
      key: 'tests',
      header: 'Tests',
      render: (r) => {
        const t = r.cur?.tests
        if (!t) return <span className="text-ink-3">—</span>
        return (
          <span className="whitespace-nowrap text-xs tabular-nums">
            <span className="text-ok">{t.passed}</span>
            {t.failed > 0 && <span className="text-err"> · {t.failed} failed</span>}
          </span>
        )
      },
    },
    {
      key: 'tokens',
      header: 'Tokens',
      align: 'right',
      className: 'hidden md:table-cell',
      render: (r) => <span className="tabular-nums text-ink-2">{tokens(r.list.reduce((s, a) => s + a.tokens, 0))}</span>,
    },
    {
      key: 'cost',
      header: 'Cost',
      align: 'right',
      render: (r) => <span className="tabular-nums">{usd(r.list.reduce((s, a) => s + a.costUsd, 0))}</span>,
    },
    {
      key: 'action',
      header: 'Required action',
      width: 'min-w-[160px]',
      render: (r) => {
        const a = r.list.filter((x) => x.action).sort(byUrgency)[0]
        return a ? (
          <button type="button" onClick={(e) => (e.stopPropagation(), open(a.id))} className="line-clamp-2 max-w-[220px] text-left text-xs font-medium text-warn hover:underline">
            {a.action}
          </button>
        ) : (
          <span className="text-xs text-ink-3">None</span>
        )
      },
    },
  ]

  const counts = Object.fromEntries(ORDER.map((s) => [s, assignments.filter((a) => a.status === s).length])) as Record<WorkStatus, number>

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <FilterChip on={filter === 'all'} onClick={() => setFilter('all')} label="All" count={assignments.length} />
        {ORDER.map((s) => (
          <FilterChip key={s} on={filter === s} onClick={() => setFilter(s)} label={WORK_STATUS[s].label} count={counts[s]} status={s} />
        ))}
        <span className="ml-auto flex items-center gap-1.5 text-2xs text-ink-3">
          Tokens and cost <SimulatedTag />
        </span>
      </div>
      <Table
        columns={columns}
        rows={rows}
        rowKey={(r) => r.ws.id}
        defaultExpanded={['be']}
        rowTone={(r) => (r.status === 'failed' ? 'err' : r.status === 'blocked' ? 'warn' : undefined)}
        renderExpanded={(r) => <AssignmentList list={filter === 'all' ? r.list : r.list.filter((a) => a.status === filter)} all={assignments} onOpen={open} />}
        empty="No workstream has assignments in this state."
      />
    </div>
  )
}

function AssignmentList({ list, all, onOpen }: { list: Assignment[]; all: Assignment[]; onOpen: (id: string) => void }) {
  return (
    <ul className="divide-y divide-line rounded-md border border-line bg-surface">
      {list.map((a) => {
        const waiting = unmetDeps(a, all)
        return (
          <li key={a.id}>
            <button
              type="button"
              onClick={() => onOpen(a.id)}
              className="grid w-full grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-2 text-left transition-colors duration-150 hover:bg-subtle/70 lg:grid-cols-[52px_minmax(0,1fr)_200px_90px_70px_110px_16px]"
            >
              <span className="font-mono text-2xs text-ink-3">{a.id}</span>
              <span className="min-w-0 truncate text-[13px]">{a.title}</span>
              <span className="hidden truncate text-xs lg:block">
                {waiting.length ? <span className="text-warn">Waits on {waiting.join(', ')}</span> : <span className="text-ink-3">{a.deps.length ? `After ${a.deps.join(', ')}` : 'Independent'}</span>}
              </span>
              <span className="hidden text-xs tabular-nums text-ink-2 lg:block">
                {a.tests ? `${a.tests.passed} pass${a.tests.failed ? ` · ${a.tests.failed} fail` : ''}` : '—'}
              </span>
              <span className="hidden text-right text-xs tabular-nums text-ink-2 lg:block">{a.costUsd ? usd(a.costUsd) : '—'}</span>
              <span className="justify-self-end">
                <StatusBadge status={a.status} />
              </span>
              <ArrowRight size={13} className="hidden text-ink-3 lg:block" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function FilterChip({ on, onClick, label, count, status }: { on: boolean; onClick: () => void; label: string; count: number; status?: WorkStatus }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs transition-colors duration-150 ${
        on ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink'
      }`}
    >
      {label}
      <span className={`tabular-nums ${on ? 'text-white/70' : status === 'failed' && count ? 'text-err' : status === 'blocked' && count ? 'text-warn' : 'text-ink-3'}`}>{count}</span>
    </button>
  )
}

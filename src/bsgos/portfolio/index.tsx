import React, { useMemo } from 'react'
import { ArrowRight, CheckCircle2 } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { PageHeader, ProgressBar, SimulatedTag, StatusBadge, Table, budgetTone, type Column } from '../shared/bsg/ui'
import { navigate, type Route } from '../shared/bsg/router'
import { useApp } from '../shared/bsg/store'
import { useApprovals } from '../shared/bsg/approvals'
import { useEng } from '../shared/bsg/engineering'
import { ATTENTION, BUILD_STATS, NEW_BUILD } from '../shared/bsg/data/portfolio'
import { PHASES, PHASE_LABEL, type Project } from '../shared/bsg/data/projects'
import { shortDateTime, usd } from '../shared/bsg/format'

type Props = Partial<typeof args> & { route?: Route }

export default function Portfolio(props: Props) {
  const { state } = { ...args, ...props }
  const projects = useApp((s) => s.projects)
  const pending = useApprovals((s) => s.pending)
  const assignments = useEng((s) => s.assignments)

  const rows: Row[] = useMemo(() => {
    const active = state === 'empty' ? [] : projects.filter((p) => p.status !== 'completed')
    return active
      .map((p) => {
        const approvals = pending.filter((a) => a.projectId === p.id).length
        const reviews = assignments.filter((a) => a.projectId === p.id && a.action).length
        const blocker = ATTENTION.find((a) => a.projectId === p.id && (!a.approvalId || pending.some((x) => x.id === a.approvalId)))
        return { project: p, decisions: approvals + reviews, approvals, blocker, stats: BUILD_STATS[p.id] ?? NEW_BUILD }
      })
      .sort((a, b) => rank(b) - rank(a))
  }, [projects, pending, assignments, state])

  const blocked = rows.filter((r) => r.blocker).length
  const decisions = rows.reduce((n, r) => n + r.decisions, 0)
  const spent = rows.reduce((n, r) => n + r.project.spentUsd, 0)
  const budget = rows.reduce((n, r) => n + r.project.budgetUsd, 0)

  const columns: Column<Row>[] = [
    {
      key: 'name',
      header: 'Project',
      width: 'min-w-[200px]',
      render: ({ project, stats }) => (
        <div className="min-w-0">
          <div className="font-medium text-ink">{project.name}</div>
          <div className="max-w-[280px] truncate text-2xs text-ink-3">{stats.now}</div>
        </div>
      ),
    },
    { key: 'stage', header: 'Stage', render: ({ project }) => <StageCell project={project} /> },
    {
      key: 'progress',
      header: 'Progress',
      className: 'hidden md:table-cell',
      render: ({ stats }) => (
        <div className="flex items-center gap-2">
          <ProgressBar value={stats.progress} tone="run" size="xs" className="w-14" />
          <span className="tabular-nums text-ink-2">{Math.round(stats.progress * 100)}%</span>
        </div>
      ),
    },
    {
      key: 'blocker',
      header: 'Blocker',
      width: 'min-w-[200px]',
      className: 'hidden lg:table-cell',
      render: ({ blocker }) =>
        blocker ? (
          <span className={`line-clamp-2 max-w-[300px] text-xs leading-snug ${blocker.tone === 'err' ? 'text-err' : 'text-warn'}`}>{blocker.title}</span>
        ) : (
          <span className="text-xs text-ink-3">None</span>
        ),
    },
    {
      key: 'decisions',
      header: 'Your decisions',
      align: 'right',
      render: ({ project, decisions, approvals }) =>
        decisions ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              navigate(approvals ? { name: 'approvals', projectId: project.id } : { name: 'project', projectId: project.id, tab: 'decisions' })
            }}
            className="whitespace-nowrap rounded px-1.5 py-0.5 font-medium tabular-nums text-warn transition-colors duration-150 hover:bg-warn-soft"
          >
            {decisions} waiting
          </button>
        ) : (
          <span className="text-ink-3">—</span>
        ),
    },
    {
      key: 'spend',
      header: 'Spend / budget',
      width: 'w-36',
      className: 'hidden sm:table-cell',
      render: ({ project }) => (
        <div className="flex flex-col gap-1">
          <span className="whitespace-nowrap tabular-nums">
            {usd(project.spentUsd, 0)} <span className="text-ink-3">/ {usd(project.budgetUsd, 0)}</span>
          </span>
          <ProgressBar value={project.spentUsd / project.budgetUsd} tone={budgetTone(project.spentUsd, project.budgetUsd)} size="xs" className="w-24" />
        </div>
      ),
    },
    {
      key: 'eta',
      header: 'Est. completion',
      className: 'hidden xl:table-cell',
      render: ({ project }) => <span className="whitespace-nowrap tabular-nums text-ink-2">{shortDateTime(project.etaAt)}</span>,
    },
    {
      key: 'open',
      header: '',
      align: 'right',
      width: 'w-8',
      render: () => <ArrowRight size={14} className="text-ink-3" />,
    },
  ]

  return (
    <AppShell>
      <PageHeader
        title="Active projects"
        description="What is being built now. Engineering runs on its own under the standing rules; this list shows where it is and what needs you."
      />

      <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-5 sm:px-6">
        {/* Headline: one line, not a metrics wall */}
        <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-ink-2">
          <span>
            <span className="font-semibold tabular-nums text-ink">{rows.length}</span> in flight
          </span>
          <span className={blocked ? 'text-warn' : ''}>
            <span className="font-semibold tabular-nums">{blocked}</span> blocked
          </span>
          <button
            type="button"
            onClick={() => navigate({ name: 'approvals' })}
            className={`transition-colors duration-150 hover:text-ink ${decisions ? 'text-warn' : ''}`}
          >
            <span className="font-semibold tabular-nums">{decisions}</span> decisions waiting on you
          </button>
          <span className="inline-flex items-center gap-1.5">
            <span className="font-semibold tabular-nums text-ink">{usd(spent, 0)}</span> of {usd(budget, 0)} authorized spent
            <SimulatedTag />
          </span>
        </p>

        {rows.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-lg border border-line bg-surface px-5 py-8">
            <span className="inline-flex items-center gap-2 text-ink-2">
              <CheckCircle2 size={16} className="text-ok" /> No projects are being built right now.
            </span>
            <button
              type="button"
              onClick={() => navigate({ name: 'new-project' })}
              className="text-xs font-medium text-accent-strong transition-colors duration-150 hover:text-accent"
            >
              Start a project from an approved PRD
            </button>
          </div>
        ) : (
          <Table
            columns={columns}
            rows={rows}
            rowKey={(r) => r.project.id}
            onRowClick={(r) => navigate({ name: 'project', projectId: r.project.id })}
            rowTone={(r) => (r.blocker?.tone === 'err' ? 'err' : undefined)}
          />
        )}

        <p className="text-2xs text-ink-3">
          Ordered by what needs you: blocked projects first, then those with decisions waiting. All projects, engineering activity and expenditure shown are simulated.
        </p>
      </div>
    </AppShell>
  )
}

export const args = {
  state: 'default',
}

export const argTypes = {
  state: { control: 'radio', options: ['default', 'empty'] },
}

type Row = {
  project: Project
  decisions: number
  approvals: number
  blocker?: (typeof ATTENTION)[number]
  stats: (typeof BUILD_STATS)[string]
}

const rank = (r: Row) => (r.blocker?.tone === 'err' ? 100 : r.blocker ? 50 : 0) + r.decisions

function StageCell({ project }: { project: Project }) {
  const idx = PHASES.indexOf(project.phase)
  return (
    <div className="flex flex-col gap-1">
      <span className="flex items-center gap-2 whitespace-nowrap">
        <span className="text-ink">{PHASE_LABEL[project.phase]}</span>
        {project.status !== 'executing' && <StatusBadge build={project.status} />}
      </span>
      <div className="flex gap-0.5" aria-hidden>
        {PHASES.map((ph, i) => (
          <span
            key={ph}
            className={`h-1 w-3 rounded-full ${i < idx ? 'bg-ok' : i === idx ? (project.status === 'intervention' ? 'bg-warn' : 'bg-run') : 'bg-line'}`}
          />
        ))}
      </div>
    </div>
  )
}

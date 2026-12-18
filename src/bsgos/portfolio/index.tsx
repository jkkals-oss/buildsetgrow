import React from 'react'
import { ArrowRight, ExternalLink, Pause, Play, Plus } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { Button, Metric, PageHeader, ProgressBar, SectionHeading, SimulatedTag, StatusBadge, StatusDot, Table, budgetTone, type Column } from '../shared/bsg/ui'
import { navigate, type Route } from '../shared/bsg/router'
import { updateProject, useApp } from '../shared/bsg/store'
import { useApprovals } from '../shared/bsg/approvals'
import { ATTENTION, BUILD_STATS, NEW_BUILD } from '../shared/bsg/data/portfolio'
import { PHASES, PHASE_LABEL, type Project } from '../shared/bsg/data/projects'
import { duration, shortDateTime, usd } from '../shared/bsg/format'

type Props = Partial<typeof args> & { route?: Route }

export default function Portfolio(props: Props) {
  const { showCompleted } = { ...args, ...props }
  const projects = useApp((s) => s.projects)
  const pending = useApprovals((s) => s.pending)

  const approvalsFor = (id: string) => pending.filter((a) => a.projectId === id).length
  const attention = ATTENTION.filter((a) => !a.approvalId || pending.some((p) => p.id === a.approvalId))
  const extraApprovals = pending.length - attention.filter((a) => a.approvalId).length

  const active = projects.filter((p) => p.status !== 'completed')
  const intervention = projects.filter((p) => p.status === 'intervention' || p.status === 'blocked' || p.status === 'failed')
  const completed = projects.filter((p) => p.status === 'completed')
  const spendThisMonth = HISTORICAL_SPEND + projects.reduce((n, p) => n + p.spentUsd, 0)
  const rows = showCompleted ? projects : active

  const columns: Column<Project>[] = [
    {
      key: 'name',
      header: 'Product',
      render: (p) => (
        <div className="min-w-0">
          <div className="font-medium text-ink">{p.name}</div>
          <div className="truncate text-2xs text-ink-3">{p.domain}</div>
        </div>
      ),
    },
    {
      key: 'phase',
      header: 'Phase',
      render: (p) => <PhaseCell project={p} />,
    },
    {
      key: 'progress',
      header: 'Progress',
      width: 'w-32',
      render: (p) => {
        const s = stats(p.id)
        return (
          <div className="flex items-center gap-2">
            <ProgressBar value={s.progress} tone={p.status === 'completed' ? 'ok' : 'run'} className="w-16" />
            <span className="tabular-nums text-ink-2">{Math.round(s.progress * 100)}%</span>
          </div>
        )
      },
    },
    {
      key: 'agents',
      header: 'Agents',
      align: 'right',
      className: 'hidden xl:table-cell',
      render: (p) => <span className="tabular-nums text-ink-2">{p.status === 'paused' ? 0 : stats(p.id).activeAgents}</span>,
    },
    {
      key: 'deps',
      header: 'Open deps',
      align: 'right',
      className: 'hidden xl:table-cell',
      render: (p) => <span className="tabular-nums text-ink-2">{stats(p.id).outstandingDeps}</span>,
    },
    {
      key: 'approvals',
      header: 'Approvals',
      align: 'right',
      render: (p) => {
        const n = approvalsFor(p.id)
        return n ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              navigate({ name: 'approvals', projectId: p.id })
            }}
            className="rounded px-1.5 py-0.5 font-medium tabular-nums text-warn hover:bg-warn-soft"
          >
            {n} waiting
          </button>
        ) : (
          <span className="text-ink-3">—</span>
        )
      },
    },
    {
      key: 'spend',
      header: 'Spend / budget',
      width: 'w-40',
      className: 'hidden lg:table-cell',
      render: (p) => (
        <div className="flex flex-col gap-1">
          <span className="tabular-nums">
            {usd(p.spentUsd, 0)} <span className="text-ink-3">/ {usd(p.budgetUsd, 0)}</span>
          </span>
          <ProgressBar value={p.spentUsd / p.budgetUsd} tone={budgetTone(p.spentUsd, p.budgetUsd)} size="xs" className="w-24" />
        </div>
      ),
    },
    {
      key: 'eta',
      header: 'Est. completion',
      className: 'hidden lg:table-cell',
      render: (p) => <span className="whitespace-nowrap tabular-nums text-ink-2">{p.status === 'completed' ? 'Delivered' : shortDateTime(p.etaAt)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => <StatusBadge build={p.status} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      width: 'w-20',
      render: (p) => (
        <div className="flex justify-end gap-1">
          {p.status !== 'completed' && (
            <button
              type="button"
              title={p.status === 'paused' ? 'Resume build' : 'Pause build'}
              onClick={(e) => {
                e.stopPropagation()
                updateProject(p.id, { status: p.status === 'paused' ? 'executing' : 'paused' })
              }}
              className="flex size-7 items-center justify-center rounded-md text-ink-3 transition-colors duration-150 hover:bg-hover hover:text-ink"
            >
              {p.status === 'paused' ? <Play size={14} /> : <Pause size={14} />}
            </button>
          )}
          <span className="flex size-7 items-center justify-center text-ink-3">
            <ArrowRight size={14} />
          </span>
        </div>
      ),
    },
  ]

  return (
    <AppShell>
      <PageHeader
        title="Portfolio"
        description={`${active.length} builds in flight across ${projects.length} products. Routine engineering runs on its own; only what needs you is surfaced here.`}
        actions={
          <Button variant="primary" icon={Plus} onClick={() => navigate({ name: 'new-project' })}>
            New project
          </Button>
        }
      />

      <div className="flex flex-col gap-8 px-4 py-6 sm:px-6">
        {/* What needs the operator — the reason this page exists */}
        <section>
          <SectionHeading
            title="Needs your attention"
            meta={attention.length ? `${attention.length} exceptions` : undefined}
            actions={
              pending.length > 0 && (
                <Button size="sm" variant="ghost" iconRight={ArrowRight} onClick={() => navigate({ name: 'approvals' })}>
                  All {pending.length} approvals
                </Button>
              )
            }
          />
          {attention.length === 0 ? (
            <div className="rounded-lg border border-line bg-surface px-4 py-5 text-ink-2">
              <span className="inline-flex items-center gap-2">
                <StatusDot tone="ok" /> Nothing needs you right now. All builds are within budget and policy.
              </span>
            </div>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
              {attention.map((a) => {
                const project = projects.find((p) => p.id === a.projectId)
                return (
                  <li key={a.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                    <span className={`hidden w-0.5 self-stretch rounded-full sm:block ${a.tone === 'err' ? 'bg-err' : 'bg-warn'}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-2xs font-medium text-ink-3">{project?.name}</span>
                        <span className="font-medium text-ink">{a.title}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-2">{a.detail}</p>
                    </div>
                    <Button size="sm" variant={a.tone === 'err' ? 'primary' : 'secondary'} onClick={() => navigate(a.action.to)}>
                      {a.action.label}
                    </Button>
                  </li>
                )
              })}
              {extraApprovals > 0 && (
                <li className="flex items-center justify-between gap-3 bg-canvas/60 px-4 py-2.5 text-xs text-ink-2">
                  <span>
                    {extraApprovals} further approval{extraApprovals > 1 ? 's' : ''} not blocking any build
                  </span>
                  <button type="button" onClick={() => navigate({ name: 'approvals' })} className="font-medium text-ink hover:text-accent">
                    Review
                  </button>
                </li>
              )}
            </ul>
          )}
        </section>

        {/* Summary figures */}
        <section className="grid grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-5 sm:grid-cols-3 xl:grid-cols-6">
          <Metric label="Active builds" value={active.length} hint={`${active.filter((p) => p.status === 'executing').length} executing`} />
          <Metric
            label="Need intervention"
            value={intervention.length}
            tone={intervention.length ? 'warn' : 'ok'}
            hint={intervention.map((p) => p.name).join(', ') || 'None'}
          />
          <Metric label="Completed builds" value={completed.length + HISTORICAL_COMPLETED} hint="This quarter" />
          <Metric label="AI spend this month" value={usd(spendThisMonth, 0)} hint="Of $4,000 org limit" simulated />
          <Metric label="Avg. build duration" value={duration(AVG_BUILD_MINUTES)} hint="Intake to production" simulated />
          <Metric label="Management hours saved" value="146 h" hint="Est. vs. manual coordination" simulated />
        </section>

        {/* Every build */}
        <section>
          <SectionHeading
            title="Builds"
            meta={<span className="inline-flex items-center gap-1.5">Live <SimulatedTag /></span>}
          />
          <Table
            columns={columns}
            rows={rows}
            rowKey={(p) => p.id}
            onRowClick={(p) => navigate({ name: 'project', projectId: p.id })}
            rowTone={(p) => (p.status === 'failed' ? 'err' : undefined)}
          />
          <p className="mt-2 flex items-center gap-1.5 text-2xs text-ink-3">
            <ExternalLink size={11} /> Open a row for its command center. Pausing stops new assignments; work in flight finishes its current attempt.
          </p>
        </section>
      </div>
    </AppShell>
  )
}

export const args = {
  showCompleted: true,
}

export const argTypes = {
  showCompleted: { control: 'boolean' },
}

const HISTORICAL_SPEND = 1284.6
const HISTORICAL_COMPLETED = 8
const AVG_BUILD_MINUTES = 31 * 60 + 20

const stats = (id: string) => BUILD_STATS[id] ?? NEW_BUILD

function PhaseCell({ project }: { project: Project }) {
  const idx = PHASES.indexOf(project.phase)
  const done = project.status === 'completed'
  return (
    <div className="flex flex-col gap-1">
      <span className="whitespace-nowrap text-ink">{PHASE_LABEL[project.phase]}</span>
      <div className="flex gap-0.5" aria-hidden>
        {PHASES.map((ph, i) => (
          <span
            key={ph}
            className={`h-1 w-3 rounded-full ${i < idx || done ? 'bg-ok' : i === idx ? (project.status === 'intervention' ? 'bg-warn' : 'bg-run') : 'bg-line'}`}
          />
        ))}
      </div>
    </div>
  )
}

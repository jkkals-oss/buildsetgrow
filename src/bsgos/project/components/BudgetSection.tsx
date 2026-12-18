import React from 'react'
import { ArrowRight } from 'lucide-react'

import type { Project } from '../../shared/bsg/data/projects'
import { WORKSTREAMS, type Assignment } from '../../shared/bsg/data/engineering'
import { ProgressBar, SimulatedTag, budgetTone } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'
import { minutesSince, usd } from '../../shared/bsg/format'

export function BudgetSection({ project, assignments }: { project: Project; assignments: Assignment[] }) {
  const rows = WORKSTREAMS.map((w) => {
    const list = assignments.filter((a) => a.ws === w.id)
    return { name: w.name, spent: list.reduce((n, a) => n + a.costUsd, 0), budget: list.reduce((n, a) => n + a.budgetUsd, 0) }
  }).filter((r) => r.budget > 0)
  const assigned = rows.reduce((n, r) => n + r.spent, 0)
  const overhead = Math.max(0, project.spentUsd - assigned)
  const window = (new Date(project.etaAt).getTime() - new Date(project.startedAt).getTime()) / 60000
  const elapsed = Math.min(1, minutesSince(project.startedAt) / window)
  const ratio = project.spentUsd / project.budgetUsd
  const max = Math.max(...rows.map((r) => r.budget), 1)

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-xs text-ink-2">
          Simulated expenditure, not actual spend <SimulatedTag />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tabular-nums tracking-tight">{usd(project.spentUsd)}</span>
          <span className="text-xs text-ink-3">of {usd(project.budgetUsd)} authorized</span>
        </div>
        <ProgressBar className="mt-2" value={ratio} tone={budgetTone(project.spentUsd, project.budgetUsd)} marker={elapsed} />
        <p className="mt-1.5 text-2xs text-ink-3">
          Marker is the share of the delivery window elapsed ({Math.round(elapsed * 100)}%). Spend {ratio > elapsed ? 'is ahead of' : 'is within'} schedule.
        </p>
        <dl className="mt-4 space-y-1.5 text-xs">
          <Row label="Assignment work" value={usd(assigned)} />
          <Row label="Orchestration and evaluation overhead" value={usd(overhead)} />
          <Row label="Remaining authorization" value={usd(Math.max(0, project.budgetUsd - project.spentUsd))} strong />
        </dl>
        <button
          type="button"
          onClick={() => navigate({ name: 'cost' })}
          className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent-strong transition-colors duration-150 hover:text-accent"
        >
          Spend controls in settings <ArrowRight size={12} />
        </button>
      </div>

      <div className="min-w-0">
        <div className="mb-2 text-2xs font-medium text-ink-2">By workstream · spent against assignment budgets</div>
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.name} className="grid grid-cols-[minmax(0,150px)_minmax(0,1fr)_88px] items-center gap-3 text-xs">
              <span className="truncate text-ink-2">{r.name}</span>
              <span className="relative h-1.5 rounded-full bg-line" style={{ width: `${(r.budget / max) * 100}%` }}>
                <span className="absolute inset-y-0 left-0 rounded-full bg-ink-3" style={{ width: `${Math.min(1, r.spent / r.budget) * 100}%` }} />
              </span>
              <span className="text-right tabular-nums">
                {usd(r.spent)} <span className="text-ink-3">/ {usd(r.budget, 0)}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-ink-2">{label}</dt>
      <dd className={`tabular-nums ${strong ? 'font-semibold text-ink' : ''}`}>{value}</dd>
    </div>
  )
}

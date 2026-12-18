import React from 'react'

import type { Project } from '../../shared/bsg/data/projects'
import type { Assignment } from '../../shared/bsg/data/engineering'
import { SectionHeading, StatusBadge } from '../../shared/bsg/ui'
import { useEng } from '../../shared/bsg/engineering'

type Props = { project: Project; assignments: Assignment[] }

export function Responsibilities({ project, assignments }: Props) {
  const decisions = useEng((s) => s.decisions).filter((d) => d.projectId === project.id)
  const released = useEng((s) => s.activity).filter((e) => e.projectId === project.id && e.actor === 'Orchestrator').length
  const auto = decisions.filter((d) => d.authority === 'autonomous').length
  const models = new Set(assignments.map((a) => a.model)).size
  const reviewed = assignments.filter((a) => a.status === 'accepted' || a.status === 'review').length

  const rows: { name: string; how: string; evidence: string; authority: 'auto' | 'human' | 'both' }[] = [
    { name: 'Interpret the approved PRD', how: 'Maps each acceptance criterion to the assignments that must evidence it.', evidence: 'PRD v3 · 42 criteria mapped', authority: 'auto' },
    { name: 'Decompose requirements', how: 'Breaks the plan into bounded assignments with owned paths and contracts.', evidence: `${assignments.length} assignments`, authority: 'auto' },
    { name: 'Manage dependencies', how: 'Holds the dependency graph; nothing starts before its inputs are accepted.', evidence: `${assignments.reduce((n, a) => n + a.deps.length, 0)} edges tracked`, authority: 'auto' },
    { name: 'Assign work to agents', how: 'Matches assignments to specialist roles and their permissions.', evidence: '8 specialist agents engaged', authority: 'auto' },
    { name: 'Select models by complexity', how: 'Applies routing policy; deterministic work runs as software.', evidence: `${models} models in use`, authority: 'auto' },
    { name: 'Maintain project context', how: 'Keeps a structured, versioned project state and compact handoffs.', evidence: '~14K tokens of state', authority: 'auto' },
    { name: 'Reconcile conflicting decisions', how: 'Resolves contract conflicts between agents; escalates if a contract must change.', evidence: '2 conflicts resolved', authority: 'both' },
    { name: 'Review deliverables', how: 'Checks evidence against criteria before acceptance; independent evaluation is separate.', evidence: `${reviewed} reviewed`, authority: 'both' },
    { name: 'Activate downstream work', how: 'Releases queued assignments the moment their dependencies are accepted.', evidence: `${released} release events`, authority: 'auto' },
    { name: 'Identify exceptions', how: 'Escalates policy-bound decisions, repeated failures and budget risk.', evidence: `${assignments.filter((a) => a.action).length} open`, authority: 'human' },
    { name: 'Manage budget and delivery', how: 'Forecasts spend and ETA; warns at 85%, hard-stops at the authorized limit.', evidence: `${Math.round((project.spentUsd / project.budgetUsd) * 100)}% of budget used`, authority: 'both' },
  ]

  const RULES = [
    ['ER-07', 'Same failure twice on one assignment', 'Stop retries; ask operator before the final attempt'],
    ['DB-02', 'Migration alters or drops a populated column', 'Require database change approval'],
    ['SC-01', 'Change touches PRD scope or acceptance criteria', 'Require scope approval'],
    ['BG-03', 'Assignment forecast exceeds its limit by > 20%', 'Pause and request expenditure authorization'],
    ['DS-01', 'Implementation deviates from the approved prototype', 'Raise a design deviation'],
    ['RL-01', 'Any production deployment', 'Always requires human release authorization'],
  ]

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_400px]">
      <section className="min-w-0">
        <SectionHeading title="Responsibilities" meta={`${auto} autonomous decisions recorded on ${project.name}`} />
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {rows.map((r) => (
            <li key={r.name} className="grid gap-x-4 gap-y-1 px-4 py-2.5 md:grid-cols-[200px_minmax(0,1fr)_150px_110px] md:items-center">
              <span className="font-medium">{r.name}</span>
              <span className="text-xs text-ink-2">{r.how}</span>
              <span className="text-xs tabular-nums text-ink-3">{r.evidence}</span>
              <span className="md:justify-self-end">
                <StatusBadge
                  tone={r.authority === 'auto' ? 'idle' : r.authority === 'human' ? 'accent' : 'review'}
                  label={r.authority === 'auto' ? 'Autonomous' : r.authority === 'human' ? 'Escalates' : 'Bounded'}
                />
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="min-w-0">
        <SectionHeading title="Escalation rules" meta="From Engineering Standards" />
        <ul className="space-y-3">
          {RULES.map(([id, when, then]) => (
            <li key={id} className="border-l-2 border-line pl-3">
              <div className="font-mono text-2xs text-ink-3">{id}</div>
              <div className="text-[13px]">{when}</div>
              <div className="text-xs text-ink-2">→ {then}</div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

import React from 'react'
import { ArrowRight } from 'lucide-react'

import type { Project } from '../../shared/bsg/data/projects'
import { PHASE_LABEL } from '../../shared/bsg/data/projects'
import type { Assignment } from '../../shared/bsg/data/engineering'
import { ProgressBar, StatusDot, WORK_STATUS, budgetTone, type WorkStatus } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'
import { shortDateTime, tokens, usd } from '../../shared/bsg/format'
import { byUrgency, eligible, useEng } from '../../shared/bsg/engineering'

type Props = { project: Project; assignments: Assignment[] }

const ORDER: WorkStatus[] = ['executing', 'review', 'blocked', 'failed', 'queued', 'accepted']

/** The structured state the Product Manager reasons over. Each block is a typed record, versioned on every change. */
export function ProjectState({ project, assignments }: Props) {
  const decisions = useEng((s) => s.decisions).filter((d) => d.projectId === project.id)
  const activity = useEng((s) => s.activity).filter((e) => e.projectId === project.id).length
  const exceptions = assignments.filter((a) => a.action).sort(byUrgency)
  const ready = eligible(assignments)
  const executing = assignments.filter((a) => a.status === 'executing')
  const version = 130 + activity + decisions.length
  const remaining = Math.max(0, project.budgetUsd * 0.78 - project.spentUsd)
  const go = (id: string) => navigate({ name: 'assignment', projectId: project.id, assignmentId: id })

  const byModel = executing.reduce<Record<string, number>>((m, a) => ((m[a.model] = (m[a.model] ?? 0) + 1), m), {})

  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">Structured project state</h2>
        <span className="font-mono text-2xs text-ink-3">
          state v{version} · {tokens(14200 + decisions.length * 180)} tokens · updated {shortDateTime(new Date(Date.UTC(2025, 5, 12, 11, 30)).toISOString())}
        </span>
      </div>

      <div className="divide-y divide-line rounded-lg border border-line bg-surface">
        <Block label="Mandate">
          <Grid
            rows={[
              ['Approved PRD', 'v3 · 42 acceptance criteria'],
              ['Design source', 'Magic Patterns · mp-2025-06-10'],
              ['Phase', PHASE_LABEL[project.phase]],
              ['Approval policy', 'Human: architecture, database, scope, security, release'],
            ]}
          />
        </Block>

        <Block label="Constraints">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-ink-2">Budget</span>
                <span className="tabular-nums">
                  {usd(project.spentUsd)} <span className="text-ink-3">/ {usd(project.budgetUsd)}</span>
                </span>
              </div>
              <ProgressBar className="mt-1.5" value={project.spentUsd / project.budgetUsd} tone={budgetTone(project.spentUsd, project.budgetUsd)} />
              <div className="mt-1 text-2xs text-ink-3">Estimated remaining spend {usd(remaining)} (forecast, not actual)</div>
            </div>
            <Grid
              rows={[
                ['Delivery target', shortDateTime(project.etaAt)],
                ['Concurrent agents', `${executing.length} of 6 allowed`],
              ]}
            />
          </div>
        </Block>

        <Block label="Assignments">
          <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1.5">
            {ORDER.map((s) => (
              <span key={s} className="flex items-center gap-1.5 text-xs text-ink-2">
                <StatusDot tone={WORK_STATUS[s].tone} />
                {WORK_STATUS[s].label}
                <span className="tabular-nums text-ink">{assignments.filter((a) => a.status === s).length}</span>
              </span>
            ))}
          </div>
          <div className="text-xs text-ink-2">
            {ready.length ? (
              <>
                Eligible for release: <span className="font-mono text-ink">{ready.map((r) => r.id).join(', ')}</span>
              </>
            ) : (
              <>
                Next releases are waiting on{' '}
                <span className="font-mono text-ink">
                  {[...new Set(assignments.filter((a) => a.status === 'queued').flatMap((a) => a.deps.filter((d) => assignments.find((x) => x.id === d)?.status !== 'accepted')))].join(', ') || '—'}
                </span>
              </>
            )}
          </div>
        </Block>

        <Block label="Open exceptions" count={exceptions.length}>
          {exceptions.length === 0 ? (
            <p className="text-xs text-ink-3">None. All work is proceeding within policy.</p>
          ) : (
            <ul className="-mx-1 space-y-0.5">
              {exceptions.map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => go(a.id)} className="group flex w-full items-start gap-2 rounded px-1 py-1 text-left hover:bg-hover">
                    <StatusDot tone={WORK_STATUS[a.status].tone} className="mt-1.5" />
                    <span className="font-mono text-2xs leading-5 text-ink-3">{a.id}</span>
                    <span className="min-w-0 flex-1 text-[13px]">{a.action}</span>
                    <ArrowRight size={12} className="mt-1 shrink-0 text-ink-3 opacity-0 group-hover:opacity-100" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Block>

        <Block label="Model routing (active)">
          {Object.keys(byModel).length === 0 ? (
            <p className="text-xs text-ink-3">No agents executing.</p>
          ) : (
            <div className="flex flex-wrap gap-x-6 gap-y-1">
              {Object.entries(byModel).map(([m, n]) => (
                <span key={m} className="text-xs">
                  <span className="font-mono">{m}</span> <span className="text-ink-3">× {n}</span>
                </span>
              ))}
            </div>
          )}
          <p className="mt-1.5 text-2xs text-ink-3">Economical models for routine work; o3 for architecture, security and multi-objective reasoning.</p>
        </Block>

        <Block label="Context held">
          <Grid
            rows={[
              ['Contracts', '7 approved, 1 draft'],
              ['Decisions in force', String(decisions.length)],
              ['Context vs. transcript', `${tokens(14200 + decisions.length * 180)} vs. ~410K tokens`],
              ['Handoffs', 'Structured JSON per accepted assignment'],
            ]}
          />
        </Block>
      </div>
    </div>
  )
}

function Block({ label, count, children }: { label: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-6 gap-y-2 px-4 py-3.5 md:grid-cols-[140px_minmax(0,1fr)]">
      <h3 className="flex items-center gap-1.5 text-xs font-medium text-ink-2">
        {label}
        {!!count && <span className="rounded bg-warn-soft px-1 text-2xs tabular-nums text-warn">{count}</span>}
      </h3>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

function Grid({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-2xs text-ink-3">{k}</dt>
          <dd className="truncate text-[13px]">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

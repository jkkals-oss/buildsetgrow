import React, { useMemo, useState } from 'react'
import { ArrowRight, ChevronRight } from 'lucide-react'

import { Metric } from '../../shared/bsg/ui/Metric'
import { SectionHeading } from '../../shared/bsg/ui/PageHeader'
import { StatusBadge, SimulatedTag } from '../../shared/bsg/ui/Status'
import { Button } from '../../shared/bsg/ui/Button'
import { shortDateTime } from '../../shared/bsg/format'
import { navigate } from '../../shared/bsg/router'
import {
  GOVERNANCE_30D,
  OUTCOME_META,
  PROJECT_LABEL,
  useEnforcementEvents,
  useExceptions,
  usePolicies,
  type EnforcementStage,
  type EventKind,
} from '../../shared/bsg/data/policies'

const STAGES: EnforcementStage[] = [
  'Planning',
  'Assignment dispatch',
  'Context assembly',
  'Runtime',
  'Pre-commit',
  'Pre-merge CI',
  'Qualification',
  'Pre-release',
  'Post-release',
]

const KIND_FILTERS: { id: 'all' | EventKind; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'violation', label: 'Violations' },
  { id: 'duplication', label: 'Duplication' },
  { id: 'scope', label: 'Scope' },
  { id: 'budget', label: 'Budget' },
  { id: 'context', label: 'Context' },
  { id: 'correction', label: 'Corrections' },
  { id: 'exception', label: 'Exceptions' },
]

export function ActivityTab({ onOpenExceptions }: { onOpenExceptions: () => void }) {
  const g = GOVERNANCE_30D
  const events = useEnforcementEvents()
  const exceptions = useExceptions()
  const policies = usePolicies()
  const [kind, setKind] = useState<'all' | EventKind>('all')
  const pending = exceptions.filter((e) => e.status === 'pending')
  const approved = exceptions.filter((e) => e.status === 'approved').length

  const byStage = useMemo(
    () =>
      STAGES.map((s) => {
        const ps = policies.filter((p) => p.stage === s)
        return { stage: s, total: ps.length, hard: ps.filter((p) => p.mode === 'hard-block').length, triggers: ps.reduce((n, p) => n + p.triggers30d, 0) }
      }),
    [policies],
  )
  const top = useMemo(() => [...policies].sort((a, b) => b.triggers30d - a.triggers30d).slice(0, 6), [policies])
  const shown = events.filter((e) => kind === 'all' || e.kind === kind)

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-x-8 gap-y-5 border-b border-line pb-6 md:grid-cols-4 xl:grid-cols-7">
        <Metric size="lg" label="Blocked violations" value={g.blocked} hint="Refused by a control · 30 days" simulated />
        <Metric label="Approved exceptions" value={g.exceptionsApproved + approved - 2} hint={`${pending.length} awaiting decision`} />
        <Metric label="Duplication detected" value={g.duplication} hint="Merges refused or plans rewritten" />
        <Metric label="Scope expansion rejected" value={g.scopeRejected} hint="Work outside the approved PRD" />
        <Metric label="Budget interventions" value={g.budgetInterventions} hint="Hard stops and dispatch pauses" />
        <Metric label="Context overhead" value={`${g.contextOverheadPct}%`} tone="ok" hint={`Down from ${g.contextOverheadPrev}% last month`} />
        <Metric label="Automated corrections" value={g.corrections} hint={`≈ $${g.savedUsd} model spend avoided`} />
      </div>

      <section>
        <SectionHeading title="Where enforcement happens" meta="Policies per control point · hard blocks in bold" />
        <ol className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-5 lg:grid-cols-9">
          {byStage.map((s, i) => (
            <li key={s.stage} className="flex min-w-0 flex-col gap-1 bg-surface px-3 py-2.5">
              <span className="flex items-center gap-1 truncate text-2xs text-ink-3">
                <span className="font-mono">{i + 1}</span> {s.stage}
              </span>
              <span className="text-sm tabular-nums">
                <span className="font-semibold">{s.hard}</span>
                <span className="text-ink-3"> / {s.total}</span>
              </span>
              <span className="text-2xs tabular-nums text-ink-3">{s.triggers} triggers</span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-ink-2">
          Each control runs as deterministic software in the pipeline. Agents receive the result — a refusal, a hold or a warning — and cannot proceed past a hard block.
        </p>
      </section>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0">
          <SectionHeading title="Enforcement events" meta={`${shown.length} recent`} />
          <div className="mb-3 flex flex-wrap gap-1">
            {KIND_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setKind(f.id)}
                className={`h-7 rounded-md px-2.5 text-xs transition-colors duration-150 ${
                  kind === f.id ? 'bg-surface font-medium text-ink shadow-[0_0_0_1px_var(--color-line-strong)]' : 'text-ink-2 hover:bg-hover hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <ol className="overflow-hidden rounded-lg border border-line bg-surface">
            {shown.map((e) => (
              <li key={e.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 border-b border-line px-4 py-3 last:border-b-0 sm:grid-cols-[7.5rem_minmax(0,1fr)_auto]">
                <span className="text-2xs tabular-nums text-ink-3 sm:pt-0.5">{shortDateTime(e.at)}</span>
                <div className="min-w-0 sm:order-none">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <button
                      type="button"
                      onClick={() => navigate({ name: 'standards', tab: `policy:${e.policyId}` })}
                      className="font-mono text-xs font-medium text-ink hover:text-accent-strong hover:underline"
                    >
                      {e.policyId}
                    </button>
                    <button type="button" onClick={() => navigate({ name: 'project', projectId: e.projectId })} className="text-xs text-ink-2 hover:text-ink hover:underline">
                      {PROJECT_LABEL[e.projectId]}
                    </button>
                    {e.assignmentId && (
                      <button
                        type="button"
                        onClick={() => navigate({ name: 'assignment', projectId: e.projectId, assignmentId: e.assignmentId })}
                        className="font-mono text-2xs text-ink-3 hover:text-ink hover:underline"
                      >
                        {e.assignmentId}
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 text-ink-2">{e.text}</p>
                </div>
                <div className="col-start-2 sm:col-start-auto">
                  <StatusBadge tone={OUTCOME_META[e.outcome].tone} label={OUTCOME_META[e.outcome].label} />
                </div>
              </li>
            ))}
            {shown.length === 0 && <li className="px-4 py-8 text-center text-ink-3">No events of this kind in the window.</li>}
          </ol>
        </section>

        <aside className="space-y-8">
          <section>
            <SectionHeading title="Exceptions awaiting decision" />
            {pending.length === 0 ? (
              <p className="text-ink-3">Nothing waiting.</p>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {pending.map((x) => (
                  <li key={x.id} className="py-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-xs font-medium">{x.policyId}</span>
                      <span className="text-2xs text-ink-3">{PROJECT_LABEL[x.projectId]} · {x.assignmentId}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-2">{x.justification}</p>
                    <div className="mt-1 text-2xs text-ink-3">Decides: {x.authority} · {x.impact}</div>
                  </li>
                ))}
              </ul>
            )}
            <Button size="sm" variant="secondary" className="mt-3" iconRight={ArrowRight} onClick={onOpenExceptions}>
              Review exceptions
            </Button>
          </section>

          <section>
            <SectionHeading title="Most triggered policies" meta="30 days" />
            <ul className="space-y-0.5">
              {top.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => navigate({ name: 'standards', tab: `policy:${p.id}` })}
                    className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors duration-150 hover:bg-hover"
                  >
                    <span className="w-16 shrink-0 font-mono text-2xs text-ink-3">{p.id}</span>
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                    <span className="shrink-0 tabular-nums text-ink-2">{p.triggers30d}</span>
                    <ChevronRight size={13} className="shrink-0 text-ink-3" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <SectionHeading title="Blocked violations per week" meta="Last 6 weeks" />
            <div className="flex h-20 items-end gap-2">
              {g.blockedTrend.map((n, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-2xs tabular-nums text-ink-3">{n}</span>
                  <div className="w-full rounded-sm bg-ink-3/40" style={{ height: `${(n / Math.max(...g.blockedTrend)) * 48}px` }} />
                </div>
              ))}
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-2xs text-ink-3">
              Falling as recurring violations become capabilities and stricter templates. <SimulatedTag />
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}

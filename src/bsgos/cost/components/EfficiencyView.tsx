import React, { useState } from 'react'
import { AlertTriangle, ArrowRight, ChevronRight, Eye, Lock, UserCheck } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'

import { Button, Metric, ProgressBar, SectionHeading, SimulatedTag, StatusDot, type Tone } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'
import { useApp } from '../../shared/bsg/store'
import { duration, pct, tokens, usd } from '../../shared/bsg/format'
import { limitState, useCost, type Limit } from '../../shared/bsg/cost'
import {
  COMPLETED_BUILDS,
  EFFICIENCY_CONTROLS,
  ENFORCEMENT_LABEL,
  PROJECT_COSTS,
  PROJECT_EFFICIENCY,
  type ControlId,
  type EnforcementMode,
  type ProjectCost,
  type ProjectEfficiency,
} from '../../shared/bsg/data/cost'

/** Efficiency per project, each figure shown beside the software control that constrains it. */
export function EfficiencyView() {
  const projects = useApp((s) => s.projects)
  const limits = useCost((s) => s.projects)
  const [open, setOpen] = useState<string | null>('thepmnow')

  const rows = PROJECT_EFFICIENCY.map((e) => {
    const c = PROJECT_COSTS.find((x) => x.projectId === e.projectId)!
    return { e, c, actual: total(c), name: projects.find((p) => p.id === e.projectId)?.name ?? e.projectId, limit: limits[e.projectId] }
  })

  const actual = sum(rows.map((r) => r.actual))
  const remaining = sum(rows.map((r) => r.c.estRemaining))
  const retryCost = sum(rows.map((r) => r.c.failedAttemptSpend))
  const repeated = sum(rows.map((r) => r.e.repeatedContextTokens))
  const avoided = sum(rows.map((r) => r.e.effortAvoidedHours))
  const reused = sum(rows.map((r) => r.e.capabilitiesReused))
  const interventions = sum(rows.map((r) => r.e.interventions))
  const interventionMin = sum(rows.map((r) => r.e.interventionMinutes))
  const flagged = rows.reduce((n, r) => n + EFFICIENCY_CONTROLS.filter((k) => controlTone(k.id, r.e, r.c, r.limit) !== 'ok').length, 0)

  return (
    <>
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <p className="max-w-2xl text-[13px] leading-5 text-ink-2">
            Every figure here is bounded by a control the orchestrator enforces in software: ledger checks before model calls, a capped retriever, an attempt counter. Agents
            cannot talk their way past them; exceptions route to a human.
          </p>
          <Button size="sm" iconRight={ArrowRight} onClick={() => navigate({ name: 'standards' })}>
            Engineering Standards
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-5 sm:grid-cols-3 lg:grid-cols-6">
          <Metric label="Actual expenditure" value={usd(actual)} hint="Month to date" simulated />
          <Metric label="Estimated remaining" value={<span className="text-ink-2">{usd(remaining)}</span>} hint="Forecast · not incurred" />
          <Metric label="Retry cost" value={usd(retryCost)} tone="warn" hint={`${pct(retryCost / actual, 1)} of spend`} />
          <Metric label="Repeated context" value={tokens(repeated)} hint="Tokens re-sent to models" />
          <Metric label="Capability reuse" value={`${reused} uses`} hint={`~${avoided} eng-hours avoided`} />
          <Metric label="Human interventions" value={interventions} hint={`${duration(interventionMin)} of operator time`} />
        </div>
      </section>

      {/* Primary: per project */}
      <section>
        <SectionHeading title="By project" meta={`${flagged} controls flagged · expand a row for enforcement detail`} />
        <div className="overflow-x-auto rounded-lg border border-line bg-surface">
          <table className="w-full min-w-[980px] text-[13px]">
            <thead className="bg-subtle text-left align-bottom text-2xs font-medium text-ink-2">
              <tr>
                <th className="w-8 px-2 py-2" />
                <Th label="Project" />
                <Th label="Actual · est. remaining" control="BUD-002 · pause at 95%" />
                <Th label="Repeated context" control="CTX-003 · target ≤ 10%" />
                <Th label="Retry cost" control="CBR-001 · max 3 attempts" align="right" />
                <Th label="Capability reuse" control="REU-001 · reuse ≥ 0.8 match" />
                <Th label="Human intervention" control="EFF-002 · ≤ 8 per build" />
                <Th label="Controls" align="right" />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ e, c, actual: a, name, limit }) => {
                const isOpen = open === e.projectId
                const forecast = a + c.estRemaining
                const tones = EFFICIENCY_CONTROLS.map((k) => controlTone(k.id, e, c, limit))
                const bad = tones.filter((t) => t !== 'ok').length
                return (
                  <React.Fragment key={e.projectId}>
                    <tr
                      onClick={() => setOpen(isOpen ? null : e.projectId)}
                      className={`cursor-pointer border-t border-line align-top transition-colors duration-150 hover:bg-hover/60 ${isOpen ? 'bg-subtle/60' : ''}`}
                    >
                      <td className="px-2 py-3 text-ink-3">
                        <ChevronRight size={14} className={`transition-transform duration-200 ease-out ${isOpen ? 'rotate-90' : ''}`} />
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium">{name}</div>
                        <div className="text-2xs text-ink-3">{duration(e.elapsedMinutes)} elapsed</div>
                      </td>
                      <td className="w-56 px-3 py-3">
                        <div className="flex items-baseline gap-1.5 tabular-nums">
                          <span className="font-medium">{usd(a)}</span>
                          <span className="text-xs text-ink-3">+ {c.estRemaining ? usd(c.estRemaining) : '$0'}</span>
                        </div>
                        <ProgressBar
                          className="mt-1.5"
                          size="xs"
                          value={a / limit.limitUsd}
                          marker={Math.min(1, forecast / limit.limitUsd)}
                          tone={toneMap(tones[0])}
                        />
                        <div className={`mt-1 text-2xs tabular-nums ${tones[0] === 'ok' ? 'text-ink-3' : tones[0] === 'warn' ? 'text-warn' : 'text-err'}`}>
                          Forecast {pct(forecast / limit.limitUsd)} of {usd(limit.limitUsd, 0)}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className={`tabular-nums ${tones[2] !== 'ok' ? 'text-warn' : ''}`}>{pct(e.repeatedContextShare, 1)}</div>
                        <div className="text-2xs tabular-nums text-ink-3">
                          {tokens(e.repeatedContextTokens)} · avg ctx {tokens(e.avgContextTokens)}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="tabular-nums">{usd(c.failedAttemptSpend)}</div>
                        <div className="text-2xs tabular-nums text-ink-3">
                          {e.retries} retries{e.breakerTrips ? ` · ${e.breakerTrips} tripped` : ''}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="tabular-nums">
                          {e.capabilitiesReused} reused · ~{e.effortAvoidedHours}h
                        </div>
                        <div className={`text-2xs ${e.duplicatesOpen ? 'text-warn' : 'text-ink-3'}`}>
                          {e.duplicatesOpen ? `${e.duplicatesOpen} duplicate awaiting approval` : 'No open duplicates'}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="tabular-nums">
                          {e.interventions} decisions · {duration(e.interventionMinutes)}
                        </div>
                        <div className={`text-2xs tabular-nums ${tones[5] !== 'ok' ? 'text-warn' : 'text-ink-3'}`}>Median response {e.medianDecisionMinutes}m</div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-end gap-1" title={`${bad} of ${tones.length} flagged`}>
                          {tones.map((t, i) => (
                            <StatusDot key={i} tone={toneMap(t)} />
                          ))}
                        </div>
                      </td>
                    </tr>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <tr>
                          <td colSpan={8} className="p-0">
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                              className="overflow-hidden"
                            >
                              <ControlDetail e={e} c={c} limit={limit} />
                            </motion.div>
                          </td>
                        </tr>
                      )}
                    </AnimatePresence>
                  </React.Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-2xs text-ink-3">
          <SimulatedTag /> Bar shows actual spend against the project limit; the tick marks forecast at completion. Dots follow the control order below.
        </p>
      </section>

      {/* Controls */}
      <section>
        <SectionHeading title="Controls in force" meta="Organization default profile · projects may tighten, never weaken" />
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          {EFFICIENCY_CONTROLS.map((k, i) => {
            const hits = rows.filter((r) => controlTone(k.id, r.e, r.c, r.limit) !== 'ok').map((r) => r.name)
            return (
              <div key={k.id} className="grid gap-x-4 gap-y-1 border-t border-line px-3 py-3 first:border-t-0 md:grid-cols-[1.25rem_minmax(0,1.1fr)_9.5rem_minmax(0,1.3fr)_minmax(0,0.9fr)] md:items-center">
                <span className="hidden text-2xs tabular-nums text-ink-3 md:block">{i + 1}</span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-medium">{k.name}</span>
                    <RuleLinks ids={k.rules} />
                  </div>
                  <div className="text-2xs text-ink-3">{k.mechanism}</div>
                </div>
                <ModeLabel mode={k.mode} />
                <span className="text-xs text-ink-2">{k.threshold}</span>
                <span className={`text-xs md:text-right ${hits.length ? 'text-warn' : 'text-ink-3'}`}>{hits.length ? `Flagged: ${hits.join(', ')}` : 'No projects flagged'}</span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <div>
          <SectionHeading title="Most reused capabilities" meta="Effort avoided, estimated" />
          <div className="overflow-hidden rounded-lg border border-line bg-surface">
            {CAPS.map((c) => (
              <div key={c.name} className="flex items-center gap-3 border-t border-line px-3 py-2.5 first:border-t-0">
                <span className="min-w-0 flex-1 truncate font-medium">{c.name}</span>
                <span className="font-mono text-2xs text-ink-3">{c.version}</span>
                <span className="w-20 text-right text-xs tabular-nums text-ink-2">{c.projects} projects</span>
                <span className="w-16 text-right text-xs font-medium tabular-nums">~{c.hours}h</span>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => navigate({ name: 'capabilities' })} className="mt-2 text-xs text-accent-strong hover:underline">
            Open Capability Library
          </button>
        </div>
        <div>
          <SectionHeading title="Completed builds" meta="Cost and elapsed time" />
          <div className="overflow-hidden rounded-lg border border-line bg-surface">
            {COMPLETED_BUILDS.map((b) => (
              <div key={b.name} className="flex items-center gap-3 border-t border-line px-3 py-2.5 first:border-t-0">
                <span className="min-w-0 flex-1 truncate font-medium">{b.name}</span>
                <span className="w-20 text-right text-xs tabular-nums text-ink-2">{b.hours.toFixed(1)}h</span>
                <span className="w-20 text-right text-xs font-medium tabular-nums">{usd(b.cost)}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-2xs text-ink-3">All three completed inside the 48-hour delivery window.</p>
        </div>
      </section>
    </>
  )
}

function ControlDetail({ e, c, limit }: { e: ProjectEfficiency; c: ProjectCost; limit: Limit }) {
  const a = total(c)
  const current: Record<ControlId, string> = {
    budget: `${usd(a)} actual · ${usd(a + c.estRemaining)} forecast of ${usd(limit.limitUsd, 0)}`,
    context: `Avg ${tokens(e.avgContextTokens)} per assignment`,
    repeat: `${pct(e.repeatedContextShare, 1)} of input · ${tokens(e.repeatedContextTokens)} tokens`,
    retry: `${e.retries} retries · ${e.breakerTrips} breaker trips · ${usd(c.failedAttemptSpend)}`,
    reuse: `${e.capabilitiesReused} capabilities reused · ${e.duplicatesOpen} open duplicates`,
    authority: `${e.interventions} decisions · median ${e.medianDecisionMinutes}m · ${duration(e.interventionMinutes)}`,
  }
  return (
    <div className="border-t border-line bg-canvas/60 px-4 py-3 pl-10">
      <div className="flex flex-col divide-y divide-line">
        {EFFICIENCY_CONTROLS.map((k) => {
          const t = controlTone(k.id, e, c, limit)
          return (
            <div key={k.id} className="grid gap-x-4 gap-y-0.5 py-2 md:grid-cols-[minmax(0,12rem)_9.5rem_minmax(0,1fr)_minmax(0,1.3fr)] md:items-center">
              <span className="flex items-center gap-2 text-xs font-medium">
                <StatusDot tone={toneMap(t)} />
                <span className="min-w-0">
                  {k.name}
                  <span className="ml-1.5 inline-flex">
                    <RuleLinks ids={k.rules.slice(0, 1)} />
                  </span>
                </span>
              </span>
              <ModeLabel mode={k.mode} />
              <span className="text-xs tabular-nums text-ink-2">{current[k.id]}</span>
              <span className={`text-xs ${t === 'ok' ? 'text-ink-3' : t === 'warn' ? 'text-warn' : 'text-err'}`}>{e.events[k.id] ?? 'No enforcement events this month'}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Rule IDs open the policy in the Engineering Standards registry. */
function RuleLinks({ ids }: { ids: string[] }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {ids.map((id) => (
        <button
          key={id}
          type="button"
          onClick={(ev) => {
            ev.stopPropagation()
            navigate({ name: 'standards', tab: `policy:${id}` })
          }}
          className="rounded border border-line px-1 font-mono text-[10px] font-normal leading-4 text-ink-2 transition-colors duration-150 hover:border-accent hover:text-accent-strong"
        >
          {id}
        </button>
      ))}
    </span>
  )
}

function Th({ label, control, align }: { label: string; control?: string; align?: 'right' }) {
  return (
    <th className={`px-3 py-2 font-medium ${align === 'right' ? 'text-right' : ''}`}>
      <div>{label}</div>
      {control && <div className="font-normal text-ink-3">{control}</div>}
    </th>
  )
}

const MODE_ICON: Record<EnforcementMode, typeof Lock> = {
  'hard-block': Lock,
  approval: UserCheck,
  warning: AlertTriangle,
  monitoring: Eye,
}

function ModeLabel({ mode }: { mode: EnforcementMode }) {
  const Icon = MODE_ICON[mode]
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-ink-2">
      <Icon size={12} strokeWidth={1.75} className={mode === 'hard-block' ? 'text-err' : mode === 'approval' ? 'text-accent' : 'text-ink-3'} />
      {ENFORCEMENT_LABEL[mode]}
    </span>
  )
}

type CTone = 'ok' | 'warn' | 'err'

function controlTone(id: ControlId, e: ProjectEfficiency, c: ProjectCost, limit: Limit | undefined): CTone {
  switch (id) {
    case 'budget': {
      if (!limit) return 'ok'
      const s = limitState(total(c) + c.estRemaining, limit)
      return s === 'stop' ? 'err' : s
    }
    case 'context':
      return e.avgContextTokens > 48_000 ? 'err' : e.avgContextTokens > 20_000 ? 'warn' : 'ok'
    case 'repeat':
      return e.repeatedContextShare > 0.1 ? 'warn' : 'ok'
    case 'retry':
      return e.breakerTrips > 0 ? 'warn' : 'ok'
    case 'reuse':
      return e.duplicatesOpen > 0 ? 'warn' : 'ok'
    case 'authority':
      return e.interventions > 8 || e.medianDecisionMinutes > 30 ? 'warn' : 'ok'
  }
}

const toneMap = (t: CTone): Tone => t

const CAPS = [
  { name: 'Auth & RBAC', version: 'v2.3.1', projects: 4, hours: 36 },
  { name: 'Document ingestion', version: 'v1.8.0', projects: 2, hours: 28 },
  { name: 'Human approval mechanism', version: 'v1.2.0', projects: 3, hours: 22 },
  { name: 'AI expenditure controls', version: 'v1.0.4', projects: 4, hours: 18 },
  { name: 'Audit logging', version: 'v3.0.2', projects: 4, hours: 14 },
]

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const total = (c: ProjectCost) => sum(Object.values(c.byKind))

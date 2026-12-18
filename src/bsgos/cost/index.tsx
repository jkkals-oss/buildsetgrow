import React, { useState } from 'react'
import { Download } from 'lucide-react'

import { SettingsLayout, DefaultPolicyNote } from '../shared/bsg/ui/SettingsLayout'
import { Button, Metric, PageHeader, ProgressBar, SectionHeading, SimulatedTag, StatusBadge, Tabs } from '../shared/bsg/ui'
import { navigate, type Route } from '../shared/bsg/router'
import { useApp } from '../shared/bsg/store'
import { pct, tokens, usd } from '../shared/bsg/format'
import type { Project } from '../shared/bsg/data/projects'

import { EfficiencyView } from './components/EfficiencyView'
import { limitState, setOrgLimit, setProjectLimit, useCost, type Limit } from '../shared/bsg/cost'
import {
  COMPLETED_BUILDS,
  MODEL_SPEND,
  MONTH_LABEL,
  PROJECT_COSTS,
  TOKEN_TOTALS,
  WORK_KIND_LABEL,
  WORKSTREAM_SPEND,
  type WorkKind,
} from '../shared/bsg/data/cost'

type Props = Partial<typeof args> & { route?: Route }

export default function CostEfficiency(props: Props) {
  const merged = { ...args, ...props }
  const [tab, setTab] = useState<string>(props.route?.tab ?? merged.tab)
  const projects = useApp((s) => s.projects)
  const limits = useCost((s) => s)

  const actual = sum(PROJECT_COSTS.map(totalOf))
  const remaining = sum(PROJECT_COSTS.map((c) => c.estRemaining))
  const orgState = limitState(actual, limits.org)
  const projectsOver = PROJECT_COSTS.filter((c) => {
    const l = limits.projects[c.projectId]
    return l && limitState(totalOf(c) + c.estRemaining, l) !== 'ok'
  }).length

  return (
    <SettingsLayout section="cost">
      <PageHeader
        title="Spending limits"
        description="Limits every build runs within, what simulated engineering has cost, and how much of it produced accepted work."
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 text-xs text-ink-3">
              {MONTH_LABEL} <SimulatedTag />
            </span>
            <Button icon={Download}>Export CSV</Button>
          </>
        }
      >
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { id: 'limits', label: 'Limits', count: projectsOver || undefined, tone: 'warn' },
            { id: 'spend', label: 'Expenditure' },
            { id: 'efficiency', label: 'Engineering efficiency' },
          ]}
        />
      </PageHeader>

      <div className="mx-auto flex max-w-[1240px] flex-col gap-8 px-4 py-6 sm:px-6">
        <DefaultPolicyNote>Builds warn and hard-stop at these limits by themselves; only increases beyond them come to your inbox. All figures here are simulated.</DefaultPolicyNote>
        {tab === 'spend' && <SpendView actual={actual} remaining={remaining} orgLimit={limits.org} orgState={orgState} projects={projects} onLimits={() => setTab('limits')} onEfficiency={() => setTab('efficiency')} />}
        {tab === 'efficiency' && <EfficiencyView />}
        {tab === 'limits' && <LimitsView actual={actual} remaining={remaining} />}
      </div>
    </SettingsLayout>
  )
}

export const args = {
  tab: 'limits',
}

export const argTypes = {
  tab: { control: 'radio', options: ['spend', 'efficiency', 'limits'] },
}

/* ───────────────────────── Expenditure ───────────────────────── */

const KINDS: WorkKind[] = ['implementation', 'corrections', 'integration', 'qualification']
const KIND_FILL: Record<WorkKind, string> = {
  implementation: 'bg-ink/75',
  corrections: 'bg-err/70',
  integration: 'bg-run/70',
  qualification: 'bg-review/70',
}

function SpendView({
  actual,
  remaining,
  orgLimit,
  orgState,
  projects,
  onLimits,
  onEfficiency,
}: {
  actual: number
  remaining: number
  orgLimit: Limit
  orgState: 'ok' | 'warn' | 'stop'
  projects: Project[]
  onLimits: () => void
  onEfficiency: () => void
}) {
  const byKind = Object.fromEntries(KINDS.map((k) => [k, sum(PROJECT_COSTS.map((c) => c.byKind[k]))])) as Record<WorkKind, number>
  const failed = sum(PROJECT_COSTS.map((c) => c.failedAttemptSpend))
  const accepted = sum(PROJECT_COSTS.map((c) => c.acceptedAssignments))
  const evalSpend = byKind.qualification
  const avgBuild = sum(COMPLETED_BUILDS.map((b) => b.cost)) / COMPLETED_BUILDS.length
  const daily = Array.from({ length: 12 }, (_, i) => sum(PROJECT_COSTS.map((c) => c.daily[i])))
  const nameOf = (id: string) => projects.find((p) => p.id === id)?.name ?? id
  const projected = actual + remaining
  const delta = actual / TOKEN_TOTALS.prevSpend - 1

  return (
    <>
      {/* Primary: actual vs. forecast against the org limit */}
      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
            <Metric size="lg" label="Model expenditure, month to date" value={usd(actual)} hint={`${delta >= 0 ? '+' : ''}${pct(delta)} vs. same period in May`} simulated />
            <Metric label="Estimated remaining" value={<span className="text-ink-2">{usd(remaining)}</span>} hint="Forecast for active builds · not incurred" />
          </div>
          <div>
            <div className="relative flex h-2.5 w-full overflow-hidden rounded-full bg-subtle">
              <div className={`h-full ${orgState === 'ok' ? 'bg-ink/80' : orgState === 'warn' ? 'bg-warn' : 'bg-err'}`} style={{ width: `${Math.min(100, (actual / orgLimit.limitUsd) * 100)}%` }} />
              <div
                className="h-full border-l border-surface bg-ink/20"
                style={{ width: `${Math.max(0, Math.min(100 - (actual / orgLimit.limitUsd) * 100, (remaining / orgLimit.limitUsd) * 100))}%` }}
              />
              <div className="absolute inset-y-0 w-px bg-warn" style={{ left: `${orgLimit.warnAt * 100}%` }} title="Warning threshold" />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs text-ink-3">
              <Legend swatch="bg-ink/80" label={`Actual ${usd(actual)}`} />
              <Legend swatch="bg-ink/20" label={`Forecast ${usd(projected)}`} />
              <Legend swatch="bg-warn" label={`Warn at ${pct(orgLimit.warnAt)}`} thin />
              <span className="ml-auto">
                Organization limit {usd(orgLimit.limitUsd)} ·{' '}
                <button type="button" onClick={onLimits} className="text-accent-strong hover:underline">
                  Adjust
                </button>
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-surface p-4">
          <SectionHeading title="Daily expenditure" meta="All projects" />
          <DailyBars values={daily} />
        </div>
      </section>

      {/* Secondary figures */}
      <section className="grid grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-5 sm:grid-cols-3 lg:grid-cols-6">
        <Metric label="Input tokens" value={tokens(TOKEN_TOTALS.input)} hint={`${pct(TOKEN_TOTALS.cachedInput / TOKEN_TOTALS.input)} served from cache`} />
        <Metric label="Cached input" value={tokens(TOKEN_TOTALS.cachedInput)} hint="Billed at 25% of input rate" />
        <Metric label="Output tokens" value={tokens(TOKEN_TOTALS.output)} />
        <Metric label="Cost per accepted assignment" value={usd(actual / accepted)} hint={`${accepted} accepted`} />
        <Metric label="Cost per completed build" value={usd(avgBuild, 0)} hint={`Last ${COMPLETED_BUILDS.length} builds`} />
        <Metric label="Failed & repeated attempts" value={usd(failed)} tone="warn" hint={`${pct(failed / actual, 1)} of spend · see efficiency`} onClick={onEfficiency} />
      </section>

      {/* Breakdown by kind of work, per project */}
      <section>
        <SectionHeading title="Where the money went" meta="Initial implementation vs. corrections, integration and qualification" />
        <div className="mb-3 flex h-3 w-full overflow-hidden rounded-sm">
          {KINDS.map((k) => (
            <div key={k} className={`${KIND_FILL[k]} border-r border-surface last:border-r-0`} style={{ width: `${(byKind[k] / actual) * 100}%` }} title={WORK_KIND_LABEL[k]} />
          ))}
        </div>
        <div className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-2">
          {KINDS.map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className={`size-2 rounded-sm ${KIND_FILL[k]}`} />
              {WORK_KIND_LABEL[k]}
              <span className="tabular-nums text-ink">{usd(byKind[k])}</span>
              <span className="tabular-nums text-ink-3">{pct(byKind[k] / actual)}</span>
            </span>
          ))}
        </div>

        <div className="overflow-x-auto rounded-lg border border-line bg-surface">
          <table className="w-full min-w-[820px] text-[13px]">
            <thead className="bg-subtle text-left text-2xs font-medium text-ink-2">
              <tr>
                <th className="px-3 py-2 font-medium">Project</th>
                {KINDS.map((k) => (
                  <th key={k} className="px-3 py-2 text-right font-medium">
                    {k === 'implementation' ? 'Implementation' : k === 'corrections' ? 'Corrections' : k === 'integration' ? 'Integration' : 'Qualification'}
                  </th>
                ))}
                <th className="px-3 py-2 text-right font-medium">Actual</th>
                <th className="px-3 py-2 text-right font-medium">Est. remaining</th>
                <th className="w-40 px-3 py-2 font-medium">Against budget</th>
              </tr>
            </thead>
            <tbody>
              {PROJECT_COSTS.map((c) => {
                const total = totalOf(c)
                const budget = projects.find((x) => x.id === c.projectId)?.budgetUsd ?? 1
                const r = (total + c.estRemaining) / budget
                return (
                  <tr key={c.projectId} className="border-t border-line">
                    <td className="px-3 py-2.5">
                      <button type="button" onClick={() => navigate({ name: 'project', projectId: c.projectId })} className="font-medium hover:text-accent-strong">
                        {nameOf(c.projectId)}
                      </button>
                    </td>
                    {KINDS.map((k) => (
                      <td key={k} className={`px-3 py-2.5 text-right tabular-nums ${k === 'corrections' && c.byKind[k] / total > 0.15 ? 'text-err' : 'text-ink-2'}`}>
                        {c.byKind[k] ? usd(c.byKind[k]) : '—'}
                      </td>
                    ))}
                    <td className="px-3 py-2.5 text-right font-medium tabular-nums">{usd(total)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-ink-3">{c.estRemaining ? usd(c.estRemaining) : '—'}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={total / budget} marker={Math.min(1, r)} tone={r > 1 ? 'err' : r > 0.9 ? 'warn' : 'ok'} />
                        <span className={`w-10 shrink-0 text-right text-2xs tabular-nums ${r > 1 ? 'text-err' : r > 0.9 ? 'text-warn' : 'text-ink-3'}`}>{pct(total / budget)}</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-2xs text-ink-3">Bar shows actual spend against budget; the tick marks forecast at completion. Corrections above 15% of a project's spend are shown in red.</p>
      </section>

      {/* By workstream and model */}
      <section className="grid gap-8 lg:grid-cols-2">
        <div>
          <SectionHeading title="By engineering workstream" meta={`Independent evaluation ${usd(evalSpend)}`} />
          <BarList
            rows={WORKSTREAM_SPEND.map((w) => ({
              label: w.name,
              value: w.spend,
              note: `${usd(w.spend / w.accepted)} / accepted`,
              fill: w.name === 'Independent evaluation' ? 'bg-review/70' : 'bg-ink/70',
            }))}
          />
        </div>
        <div>
          <SectionHeading title="By model" meta="Routing per Engineering Standards" />
          <BarList
            rows={MODEL_SPEND.map((m) => ({
              label: (
                <span className="flex items-center gap-2">
                  <span className="font-mono text-xs">{m.model}</span>
                  <span className="text-2xs text-ink-3">{m.tier}</span>
                </span>
              ),
              value: m.spend,
              note: `${m.calls.toLocaleString('en-US')} calls`,
              fill: m.tier === 'strong' ? 'bg-accent/80' : m.tier === 'standard' ? 'bg-accent/50' : 'bg-accent/25',
            }))}
          />
          <p className="mt-3 text-2xs text-ink-3">
            Economy models handled 68% of calls for 5% of spend. 412 deterministic operations ran as software and consumed no model calls.
          </p>
        </div>
      </section>
    </>
  )
}

/* ───────────────────────── Limits ───────────────────────── */

function LimitsView({ actual, remaining }: { actual: number; remaining: number }) {
  const org = useCost((s) => s.org)
  const limits = useCost((s) => s.projects)
  const projects = useApp((s) => s.projects)
  const orgState = limitState(actual, org)
  const orgForecast = limitState(actual + remaining, org)

  return (
    <>
      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div>
          <SectionHeading title="Organization limit" meta="Monthly · all projects" />
          <p className="text-[13px] leading-5 text-ink-2">
            At the warning threshold the operator is notified and the Approval Inbox receives a budget review. At the hard stop the orchestrator stops issuing new model calls
            organization-wide; in-flight assignments finish their current attempt.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <StateBadge state={orgState} />
            <span className="text-xs text-ink-3">
              Forecast at month end: {usd(actual + remaining)}
              {orgForecast !== 'ok' && <span className="text-warn"> · will cross a threshold</span>}
            </span>
          </div>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4">
          <LimitEditor limit={org} spent={actual} forecast={actual + remaining} onChange={setOrgLimit} />
        </div>
      </section>

      <section>
        <SectionHeading title="Project limits" meta="Default warning 85%, hard stop at 100% of authorized budget" />
        <div className="overflow-x-auto rounded-lg border border-line bg-surface">
          <table className="w-full min-w-[860px] text-[13px]">
            <thead className="bg-subtle text-left text-2xs font-medium text-ink-2">
              <tr>
                <th className="px-3 py-2 font-medium">Project</th>
                <th className="px-3 py-2 font-medium">Limit</th>
                <th className="px-3 py-2 font-medium">Warn at</th>
                <th className="px-3 py-2 font-medium">Hard stop</th>
                <th className="w-48 px-3 py-2 font-medium">Actual · forecast</th>
                <th className="px-3 py-2 font-medium">State</th>
              </tr>
            </thead>
            <tbody>
              {PROJECT_COSTS.map((c) => {
                const l = limits[c.projectId]
                const p = projects.find((x) => x.id === c.projectId)
                const spent = totalOf(c)
                const forecast = spent + c.estRemaining
                const st = limitState(spent, l)
                const fst = limitState(forecast, l)
                return (
                  <tr key={c.projectId} className="border-t border-line align-middle">
                    <td className="px-3 py-2.5 font-medium">{p?.name ?? c.projectId}</td>
                    <td className="px-3 py-2.5">
                      <MoneyInput value={l.limitUsd} onChange={(v) => setProjectLimit(c.projectId, { limitUsd: v })} />
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        value={l.warnAt}
                        onChange={(e) => setProjectLimit(c.projectId, { warnAt: Number(e.target.value) })}
                        className="h-7 rounded-md border border-line bg-surface px-1.5 text-xs tabular-nums focus:border-accent focus:outline-none"
                      >
                        {[0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95].map((v) => (
                          <option key={v} value={v}>
                            {pct(v)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5">
                      <Toggle on={l.hardStop} onChange={(v) => setProjectLimit(c.projectId, { hardStop: v })} label={l.hardStop ? 'At 100%' : 'Warn only'} />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-col gap-1">
                        <ProgressBar value={spent / l.limitUsd} marker={Math.min(1, forecast / l.limitUsd)} tone={st === 'ok' ? 'ok' : st === 'warn' ? 'warn' : 'err'} />
                        <span className="text-2xs tabular-nums text-ink-3">
                          {usd(spent)} · <span className={fst !== 'ok' ? 'text-warn' : ''}>{usd(forecast)} forecast</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <StateBadge state={st} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-2xs text-ink-3">Changes apply immediately to the orchestrator in this prototype and are recorded in the decision register.</p>
      </section>
    </>
  )
}

function LimitEditor({ limit, spent, forecast, onChange }: { limit: Limit; spent: number; forecast: number; onChange: (p: Partial<Limit>) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-ink-2">Monthly limit</span>
          <MoneyInput value={limit.limitUsd} onChange={(v) => onChange({ limitUsd: v })} wide />
        </label>
        <Toggle on={limit.hardStop} onChange={(v) => onChange({ hardStop: v })} label="Enforce hard stop" />
      </div>

      <div className="relative pt-6">
        <div className="relative h-2 w-full overflow-hidden rounded-full bg-subtle">
          <div className="absolute inset-y-0 left-0 bg-ink/20" style={{ width: `${Math.min(100, (forecast / limit.limitUsd) * 100)}%` }} />
          <div className="absolute inset-y-0 left-0 bg-ink/80" style={{ width: `${Math.min(100, (spent / limit.limitUsd) * 100)}%` }} />
        </div>
        <Tick at={limit.warnAt} label={`Warn ${pct(limit.warnAt)}`} tone="bg-warn" />
        <Tick at={Math.min(1, limit.stopAt)} label={limit.hardStop ? `Stop ${pct(limit.stopAt)}` : 'No stop'} tone={limit.hardStop ? 'bg-err' : 'bg-line-strong'} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Slider label="Warning threshold" value={limit.warnAt} min={0.5} max={0.95} onChange={(v) => onChange({ warnAt: Math.min(v, limit.stopAt - 0.05) })} />
        <Slider label="Hard-stop threshold" value={limit.stopAt} min={0.8} max={1} disabled={!limit.hardStop} onChange={(v) => onChange({ stopAt: Math.max(v, limit.warnAt + 0.05) })} />
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-2xs text-ink-3">
        <span>
          Warn at <span className="tabular-nums text-ink">{usd(limit.limitUsd * limit.warnAt, 0)}</span>
        </span>
        {limit.hardStop && (
          <span>
            Stop at <span className="tabular-nums text-ink">{usd(limit.limitUsd * limit.stopAt, 0)}</span>
          </span>
        )}
        <span>
          Headroom <span className="tabular-nums text-ink">{usd(Math.max(0, limit.limitUsd - spent), 0)}</span>
        </span>
      </div>
    </div>
  )
}

/* ───────────────────────── Small parts ───────────────────────── */

function DailyBars({ values }: { values: number[] }) {
  const max = Math.max(...values, 1)
  return (
    <div>
      <div className="flex h-28 items-end gap-1.5">
        {values.map((v, i) => (
          <div key={i} className="group relative flex h-full flex-1 flex-col justify-end" title={`Jun ${i + 1}: ${usd(v)}`}>
            <div className={`w-full rounded-t-sm ${v ? (i === values.length - 1 ? 'bg-accent' : 'bg-ink/70') : 'bg-subtle'}`} style={{ height: v ? `${(v / max) * 100}%` : '2px' }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5 text-[10px] tabular-nums text-ink-3">
        {values.map((_, i) => (
          <span key={i} className="flex-1 text-center">
            {i % 2 === 0 || i === values.length - 1 ? i + 1 : ''}
          </span>
        ))}
      </div>
      <p className="mt-1 text-2xs text-ink-3">June · today {usd(values[values.length - 1])} so far</p>
    </div>
  )
}

function BarList({ rows }: { rows: { label: React.ReactNode; value: number; note: string; fill: string }[] }) {
  const max = Math.max(...rows.map((r) => r.value))
  return (
    <div className="flex flex-col gap-2.5">
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_4.5rem] items-center gap-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_4.5rem_7rem]">
          <span className="truncate text-[13px]">{r.label}</span>
          <div className="h-2 overflow-hidden rounded-sm bg-subtle">
            <div className={`h-full ${r.fill}`} style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
          <span className="text-right text-xs font-medium tabular-nums">{usd(r.value)}</span>
          <span className="hidden text-right text-2xs tabular-nums text-ink-3 sm:block">{r.note}</span>
        </div>
      ))}
    </div>
  )
}

function Legend({ swatch, label, thin }: { swatch: string; label: string; thin?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`${thin ? 'h-2.5 w-px' : 'size-2 rounded-sm'} ${swatch}`} />
      {label}
    </span>
  )
}

function Tick({ at, label, tone }: { at: number; label: string; tone: string }) {
  return (
    <div className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `${at * 100}%` }}>
      <span className="whitespace-nowrap text-[10px] text-ink-3">{label}</span>
      <span className={`mt-0.5 h-4 w-px ${tone}`} />
    </div>
  )
}

function Slider({ label, value, min, max, onChange, disabled }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <label className={`flex flex-col gap-1.5 ${disabled ? 'opacity-45' : ''}`}>
      <span className="flex justify-between text-xs text-ink-2">
        {label}
        <span className="tabular-nums text-ink">{pct(value)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={0.05}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--color-accent)]"
      />
    </label>
  )
}

function MoneyInput({ value, onChange, wide }: { value: number; onChange: (v: number) => void; wide?: boolean }) {
  return (
    <span className={`flex h-7 items-center rounded-md border border-line bg-surface px-2 focus-within:border-accent ${wide ? 'w-36' : 'w-28'}`}>
      <span className="text-xs text-ink-3">$</span>
      <input
        type="number"
        min={0}
        step={10}
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className="w-full min-w-0 bg-transparent pl-1 text-xs tabular-nums focus:outline-none"
      />
    </span>
  )
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="inline-flex items-center gap-2 text-xs text-ink-2">
      <span className={`relative h-4 w-7 rounded-full transition-colors duration-150 ${on ? 'bg-accent' : 'bg-line-strong'}`}>
        <span className={`absolute top-0.5 size-3 rounded-full bg-white transition-transform duration-150 ease-out ${on ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
      </span>
      <span className="whitespace-nowrap">{label}</span>
    </button>
  )
}

function StateBadge({ state }: { state: 'ok' | 'warn' | 'stop' }) {
  if (state === 'stop') return <StatusBadge tone="err" label="Hard stop reached" />
  if (state === 'warn') return <StatusBadge tone="warn" label="Past warning" />
  return <StatusBadge tone="ok" label="Within limit" />
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const totalOf = (c: { byKind: Record<WorkKind, number> }) => sum(Object.values(c.byKind))


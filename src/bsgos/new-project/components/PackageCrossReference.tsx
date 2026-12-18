import React from 'react'
import { ArrowUpRight } from 'lucide-react'

import { SimulatedTag } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'
import { CAPABILITIES } from '../../shared/bsg/data/capabilities'
import { usd } from '../../shared/bsg/format'

import { MATCHES, VERDICT_LABEL, packageFor, planEstimate, type Match, type Verdict } from './packageMatches'

type Props = {
  name: string
  used: string[]
  onToggle: (id: string) => void
}

/**
 * Before any plan exists: every capability the approved PRD and prototype need,
 * checked against the reusable package registry.
 */
export function PackageCrossReference({ name, used, onToggle }: Props) {
  const est = planEstimate(used)
  const count = (v: Verdict) => MATCHES.filter((m) => m.verdict === v).length

  return (
    <div className="flex flex-col gap-7">
      <header>
        <h2 className="flex flex-wrap items-center gap-2 text-base font-semibold">
          Package cross-reference for {name} <SimulatedTag />
        </h2>
        <p className="mt-0.5 max-w-2xl text-xs text-ink-2">
          The approved PRD and prototype were checked against {CAPABILITIES.length} packages in the registry. The engineering plan is built from this result. Untick a package to build that capability from scratch instead.
        </p>
      </header>

      <div className="flex flex-col gap-4 border-y border-line py-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs text-ink-2">Saved by reuse</div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
            <span className="text-3xl font-semibold tabular-nums tracking-tight text-ok">{est.savedHours} h</span>
            <span className="text-lg font-medium tabular-nums text-ok">{usd(est.savedCost, 0)}</span>
          </div>
          <div className="mt-0.5 text-2xs text-ink-3">Estimated agent effort and spend, against building everything new</div>
        </div>
        <dl className="flex gap-6 text-[13px]">
          <Count label="Exists" value={count('reuse')} dot="bg-ok" />
          <Count label="Configure / extend" value={count('extend')} dot="bg-warn" />
          <Count label="New engineering" value={count('new')} dot="bg-accent" />
        </dl>
      </div>

      {(['reuse', 'extend', 'new'] as const).map((v) => (
        <Group key={v} verdict={v} rows={MATCHES.filter((m) => m.verdict === v)} used={used} onToggle={onToggle} />
      ))}
    </div>
  )
}

function Count({ label, value, dot }: { label: string; value: number; dot: string }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 whitespace-nowrap text-xs text-ink-2">
        <span className={`size-1.5 rounded-full ${dot}`} />
        {label}
      </dt>
      <dd className="mt-0.5 text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

const GROUP_NOTE: Record<Verdict, string> = {
  reuse: 'Qualified packages pinned at their current version. Only wiring is needed.',
  extend: 'A package covers most of the need; agents add configuration or a bounded extension.',
  new: 'Nothing in the registry fits. Built new, and assessed for packaging once the project closes.',
}

function Group({ verdict, rows, used, onToggle }: { verdict: Verdict; rows: Match[]; used: string[]; onToggle: (id: string) => void }) {
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-baseline gap-x-2">
        <h3 className="text-sm font-semibold">{VERDICT_LABEL[verdict]}</h3>
        <span className="text-xs text-ink-3">{GROUP_NOTE[verdict]}</span>
      </div>
      <ul className="divide-y divide-line rounded-md border border-line bg-surface">
        {rows.map((m) => (
          <Row key={m.id} match={m} on={used.includes(m.id)} onToggle={() => onToggle(m.id)} />
        ))}
      </ul>
    </section>
  )
}

function Row({ match: m, on, onToggle }: { match: Match; on: boolean; onToggle: () => void }) {
  const pkg = packageFor(m.packageId)
  const isNew = m.verdict === 'new'
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 px-3 py-3">
      {isNew ? (
        <span className="mt-1 size-3.5" />
      ) : (
        <input type="checkbox" checked={on} onChange={onToggle} aria-label={`Use ${pkg?.name ?? 'package'}`} className="mt-0.5 size-3.5 accent-[var(--color-accent)]" />
      )}
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-mono text-2xs text-ink-3">{m.ref}</span>
          <span className={`text-[13px] font-medium ${!isNew && !on ? 'text-ink-3' : 'text-ink'}`}>{m.need}</span>
        </div>
        {pkg && (
          <button
            type="button"
            onClick={() => navigate({ name: 'capability', capabilityId: pkg.id })}
            className="mt-1 inline-flex items-center gap-1 text-xs text-ink-2 hover:text-accent"
          >
            {pkg.name} <span className="font-mono text-2xs text-ink-3">v{pkg.version}</span>
            <span className="text-2xs text-ink-3">· {qualLabel(pkg.qualification)}</span>
            <ArrowUpRight size={11} />
          </button>
        )}
        <p className="mt-0.5 text-xs leading-relaxed text-ink-3">{!isNew && !on ? 'Built from scratch instead.' : m.note}</p>
      </div>
      <div className="text-right text-xs tabular-nums">
        {isNew ? (
          <>
            <div className="text-ink">{m.planHours} h</div>
            <div className="text-ink-3">{usd(m.planCost, 0)}</div>
          </>
        ) : on ? (
          <>
            <div className="text-ok">−{m.scratchHours - m.planHours} h</div>
            <div className="text-ok">−{usd(m.scratchCost - m.planCost, 0)}</div>
          </>
        ) : (
          <>
            <div className="text-ink">{m.scratchHours} h</div>
            <div className="text-ink-3">{usd(m.scratchCost, 0)}</div>
          </>
        )}
      </div>
    </li>
  )
}

const qualLabel = (q: string) =>
  ({ qualified: 'Qualified', conditional: 'Under qualification', pending: 'Under qualification', failed: 'Failed qualification' } as Record<string, string>)[q] ?? q

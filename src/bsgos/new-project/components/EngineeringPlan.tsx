import React from 'react'

import { Metric, SimulatedTag, StatusDot } from '../../shared/bsg/ui'
import { duration, usd } from '../../shared/bsg/format'

type Props = {
  name: string
  budget: number
  windowHours: number
  selected: string[]
  onToggle: (id: string) => void
}

/** The Product Manager's proposed plan, shown before anything executes. */
export function EngineeringPlan({ name, budget, windowHours, selected, onToggle }: Props) {
  const est = planEstimate(selected)
  const avoided = CAPABILITY_OPTIONS.filter((c) => selected.includes(c.id)).reduce((n, c) => n + c.hours, 0)
  const overBudget = est.cost > budget
  const overWindow = est.hours > windowHours

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h2 className="flex items-center gap-2 text-base font-semibold">
          Proposed engineering plan for {name} <SimulatedTag />
        </h2>
        <p className="mt-0.5 text-xs text-ink-2">Drafted by the Product Manager from the approved PRD and prototype. Adjust reused capabilities and the estimates update.</p>
      </header>

      <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-line py-4 md:grid-cols-4">
        <Metric label="Estimated duration" value={duration(est.hours * 60)} tone={overWindow ? 'warn' : undefined} hint={`Target ${windowHours} h`} />
        <Metric label="Estimated spend" value={usd(est.cost, 0)} tone={overBudget ? 'warn' : undefined} hint={`Budget ${usd(budget, 0)}`} simulated />
        <Metric label="Workstreams" value={WORKSTREAMS.length} hint={`${WORKSTREAMS.reduce((n, w) => n + w.assignments, 0)} assignments`} />
        <Metric label="Effort avoided by reuse" value={`${avoided} h`} tone={avoided ? 'ok' : undefined} hint={`${selected.length} capabilities`} />
      </div>

      <section>
        <PlanHeading title="Recommended architecture" />
        <dl className="grid gap-x-6 gap-y-3 text-[13px] sm:grid-cols-[160px_minmax(0,1fr)]">
          {ARCHITECTURE.map(([k, v]) => (
            <React.Fragment key={k}>
              <dt className="text-ink-2">{k}</dt>
              <dd className="text-ink">{v}</dd>
            </React.Fragment>
          ))}
        </dl>
      </section>

      <section>
        <PlanHeading title="Reusable capabilities identified" meta="Exact approved versions are pinned" />
        <ul className="divide-y divide-line rounded-md border border-line bg-surface">
          {CAPABILITY_OPTIONS.map((c) => {
            const on = selected.includes(c.id)
            return (
              <li key={c.id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5">
                  <input type="checkbox" checked={on} onChange={() => onToggle(c.id)} className="size-3.5 accent-[var(--color-accent)]" />
                  <span className="min-w-0 flex-1">
                    <span className="text-[13px] font-medium text-ink">{c.name}</span>{' '}
                    <span className="font-mono text-2xs text-ink-3">v{c.version}</span>
                    <span className="block truncate text-xs text-ink-2">{c.use}</span>
                  </span>
                  <span className={`shrink-0 text-xs tabular-nums ${on ? 'text-ok' : 'text-ink-3'}`}>−{c.hours} h</span>
                </label>
              </li>
            )
          })}
        </ul>
      </section>

      <section>
        <PlanHeading title="Workstreams and dependencies" meta="Database and AI start in parallel once architecture is approved" />
        <DependencyDiagram />
        <div className="mt-4 overflow-x-auto rounded-md border border-line bg-surface">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-line bg-subtle/60 text-2xs text-ink-2">
                <th className="h-8 px-3 text-left font-medium">Workstream</th>
                <th className="h-8 px-3 text-left font-medium">Agent</th>
                <th className="h-8 px-3 text-right font-medium">Assignments</th>
                <th className="hidden h-8 px-3 text-left font-medium md:table-cell">Waits on</th>
                <th className="h-8 px-3 text-right font-medium">Est. spend</th>
              </tr>
            </thead>
            <tbody>
              {WORKSTREAMS.map((w) => (
                <tr key={w.id} className="border-b border-line last:border-b-0">
                  <td className="h-9 px-3 font-medium">{w.name}</td>
                  <td className="px-3 text-ink-2">{w.agent}</td>
                  <td className="px-3 text-right tabular-nums text-ink-2">{w.assignments}</td>
                  <td className="hidden px-3 text-ink-2 md:table-cell">{w.after.length ? w.after.map((a) => NODE[a].label).join(', ') : 'Approved intake'}</td>
                  <td className="px-3 text-right tabular-nums">{usd(est.cost * w.share, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <PlanHeading title="Material risks" />
          <ul className="flex flex-col gap-3">
            {RISKS.map((r) => (
              <li key={r.title} className="flex gap-2.5">
                <StatusDot tone={r.tone} className="mt-1.5" />
                <div>
                  <div className="text-[13px] font-medium">{r.title}</div>
                  <div className="text-xs leading-relaxed text-ink-2">{r.mitigation}</div>
                </div>
              </li>
            ))}
            {overBudget && (
              <li className="flex gap-2.5">
                <StatusDot tone="warn" className="mt-1.5" />
                <div className="text-[13px] font-medium text-warn">Estimate exceeds the authorized budget by {usd(est.cost - budget, 0)}</div>
              </li>
            )}
          </ul>
        </section>
        <section>
          <PlanHeading title="Decisions you will be asked for" />
          <ol className="flex flex-col gap-3">
            {DECISIONS.map((d, i) => (
              <li key={d.title} className="flex gap-2.5">
                <span className="mt-0.5 w-4 shrink-0 text-xs tabular-nums text-ink-3">{i + 1}.</span>
                <div>
                  <div className="text-[13px] font-medium">{d.title}</div>
                  <div className="text-xs text-ink-2">{d.when}</div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}

function PlanHeading({ title, meta }: { title: string; meta?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-baseline gap-x-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {meta && <span className="text-xs text-ink-3">{meta}</span>}
    </div>
  )
}

/* ───────────── Dependency diagram ───────────── */

const W = 140
const H = 34

const NODE: Record<string, { label: string; x: number; y: number; agent: string }> = {
  arch: { label: 'Architecture', x: 10, y: 113, agent: 'Solution Architect' },
  db: { label: 'Database', x: 180, y: 40, agent: 'Database Eng.' },
  ai: { label: 'AI intelligence', x: 180, y: 186, agent: 'AI Intelligence Eng.' },
  be: { label: 'Backend services', x: 350, y: 40, agent: 'Backend Eng.' },
  fe: { label: 'Frontend', x: 350, y: 186, agent: 'Frontend Eng.' },
  int: { label: 'Integrations', x: 520, y: 40, agent: 'Integration Eng.' },
  sec: { label: 'Security', x: 520, y: 186, agent: 'Security Eng.' },
  qual: { label: 'Qualification', x: 690, y: 113, agent: 'Independent Qual. Eng.' },
}

const EDGES: [string, string][] = [
  ['arch', 'db'],
  ['arch', 'ai'],
  ['db', 'be'],
  ['ai', 'be'],
  ['be', 'fe'],
  ['be', 'int'],
  ['be', 'sec'],
  ['fe', 'sec'],
  ['int', 'qual'],
  ['sec', 'qual'],
]

function DependencyDiagram() {
  const path = (a: string, b: string) => {
    const A = NODE[a]
    const B = NODE[b]
    if (A.x === B.x) return `M ${A.x + W / 2} ${A.y + H} L ${B.x + W / 2} ${B.y}`
    const x1 = A.x + W
    const y1 = A.y + H / 2
    const x2 = B.x
    const y2 = B.y + H / 2
    const mx = (x1 + x2) / 2
    return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`
  }
  return (
    <div className="overflow-x-auto rounded-md border border-line bg-canvas p-3">
      <svg viewBox="0 0 840 260" className="h-auto w-full min-w-[640px]" role="img" aria-label="Workstream dependency diagram">
        <defs>
          <marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L8,4 L0,8 z" fill="var(--color-line-strong)" />
          </marker>
        </defs>
        {/* parallel band */}
        <rect x={170} y={14} width={160} height={232} rx={6} fill="var(--color-run-soft)" opacity={0.5} />
        <text x={250} y={30} textAnchor="middle" fontSize={10} fill="var(--color-run)">
          parallel
        </text>
        {EDGES.map(([a, b]) => (
          <path key={`${a}-${b}`} d={path(a, b)} fill="none" stroke="var(--color-line-strong)" strokeWidth={1.25} markerEnd="url(#arrow)" />
        ))}
        {Object.entries(NODE).map(([id, n]) => (
          <g key={id}>
            <rect
              x={n.x}
              y={n.y}
              width={W}
              height={H}
              rx={5}
              fill="var(--color-surface)"
              stroke={id === 'arch' ? 'var(--color-accent)' : 'var(--color-line-strong)'}
              strokeWidth={id === 'arch' ? 1.5 : 1}
            />
            <text x={n.x + 10} y={n.y + 14} fontSize={11} fontWeight={600} fill="var(--color-ink)">
              {n.label}
            </text>
            <text x={n.x + 10} y={n.y + 27} fontSize={9.5} fill="var(--color-ink-3)">
              {n.agent}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}

/* ───────────── Plan data ───────────── */

export const CAPABILITY_OPTIONS = [
  { id: 'auth', name: 'Authentication & Authorization', version: '3.2.0', use: 'Supabase auth, org roles, controller vs. clerk permissions', hours: 3, cost: 32 },
  { id: 'email', name: 'Email Ingestion', version: '1.6.0', use: 'Receives the ap@ mailbox, stores attachments, de-duplicates threads', hours: 4, cost: 41 },
  { id: 'extract', name: 'Structured Data Extraction', version: '2.1.0', use: 'Invoice line items, totals and tax from PDF attachments', hours: 4, cost: 46 },
  { id: 'entity', name: 'Entity Resolution', version: '1.4.1', use: 'Matches vendor names on invoices to the vendor master', hours: 2, cost: 22 },
  { id: 'approval', name: 'Human Approval Mechanisms', version: '1.2.0', use: 'Discrepancy approval queue with evidence', hours: 2, cost: 18 },
  { id: 'audit', name: 'Audit Logging', version: '2.0.3', use: 'Immutable record of every approval (AC-03)', hours: 1, cost: 11 },
]

const BASE = { hours: 46, cost: 520 }

export function planEstimate(selected: string[]) {
  const used = CAPABILITY_OPTIONS.filter((c) => selected.includes(c.id))
  return {
    hours: BASE.hours - used.reduce((n, c) => n + c.hours, 0),
    cost: BASE.cost - used.reduce((n, c) => n + c.cost, 0),
  }
}

const ARCHITECTURE: [string, string][] = [
  ['Frontend', 'Next.js app on Vercel; review queue and reconciliation views from the approved prototype'],
  ['Backend services', 'Supabase Edge Functions: ingestion, matching, approvals. Contracts versioned in /contracts'],
  ['Persistence', 'Supabase Postgres with row-level security; invoices, purchase_orders, matches, approvals'],
  ['AI intelligence', 'Extraction and fuzzy PO matching via OpenAI; deterministic tolerance rules kept in code'],
  ['Integrations', 'ap@ mailbox (IMAP), NetSuite PO export (CSV, nightly)'],
]

type Workstream = { id: string; name: string; agent: string; assignments: number; after: string[]; share: number }

const WORKSTREAMS: Workstream[] = [
  { id: 'arch', name: 'Architecture', agent: 'Solution Architect', assignments: 2, after: [], share: 0.1 },
  { id: 'db', name: 'Database and persistence', agent: 'Database Engineer', assignments: 3, after: ['arch'], share: 0.1 },
  { id: 'ai', name: 'AI intelligence', agent: 'AI Intelligence Engineer', assignments: 3, after: ['arch'], share: 0.18 },
  { id: 'be', name: 'Backend services', agent: 'Backend Engineer', assignments: 4, after: ['db', 'ai'], share: 0.2 },
  { id: 'fe', name: 'Frontend experience', agent: 'Frontend Engineer', assignments: 5, after: ['be'], share: 0.2 },
  { id: 'int', name: 'Integrations', agent: 'Integration Engineer', assignments: 2, after: ['be'], share: 0.08 },
  { id: 'sec', name: 'Security', agent: 'Security Engineer', assignments: 2, after: ['be', 'fe'], share: 0.06 },
  { id: 'qual', name: 'Independent evaluation', agent: 'Independent Qualification Engineer', assignments: 3, after: ['int', 'sec'], share: 0.08 },
]

const RISKS: { title: string; mitigation: string; tone: 'warn' | 'err' }[] = [
  { title: 'PO match accuracy may fall short of 95% on handwritten invoices', mitigation: 'Validation set includes 38 scanned invoices; AI quality suite gates release on AC-02.', tone: 'warn' },
  { title: 'NetSuite export format is undocumented', mitigation: 'Integration Engineer builds against the 3 sample exports; a schema change pauses only INT-02.', tone: 'warn' },
  { title: 'Invoices contain bank details (sensitive)', mitigation: 'Bank fields encrypted at rest and excluded from agent context by default.', tone: 'err' },
]

const DECISIONS = [
  { title: 'Architecture and service contracts', when: 'In about 1 hour, before engineering starts' },
  { title: 'Database migration 0001 to staging', when: 'After the Database workstream, ~6 h in' },
  { title: 'Production release', when: 'After all mandatory qualification suites pass' },
]

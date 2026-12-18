import React, { useMemo, useState } from 'react'
import { ArrowRight, Search, ShieldCheck } from 'lucide-react'

import {
  CATEGORY_LABEL,
  MANDATORY_LABEL,
  MODES,
  MODE_META,
  OUTCOME_META,
  SEVERITY_META,
  TYPE_LABEL,
  requestException,
  useEnforcementEvents,
  useExceptions,
  usePolicies,
  type EffectivePolicy,
  type PolicyException,
  type PolicyMode,
} from '../data/policies'
import { Button, Drawer, SimulatedTag, StatusBadge, StatusDot, Table, type Tone } from '../ui'
import { navigate } from '../router'
import { shortDateTime } from '../format'

type Props = {
  policies: EffectivePolicy[]
  projectId: string
  /** Set on an assignment screen to scope exceptions and events to it. */
  assignmentId?: string
  /** Who the rules apply to, e.g. "Backend · Backend Engineer". */
  scopeLabel: string
}

type Compliance = { label: string; tone: Tone; at?: string }

/** The rules governing a project or one assignment, with live compliance, overlays and exceptions. */
export function ApplicablePolicies({ policies, projectId, assignmentId, scopeLabel }: Props) {
  const exceptions = useExceptions()
  const events = useEnforcementEvents()
  const registry = usePolicies()
  const [mode, setMode] = useState<PolicyMode | 'all'>('all')
  const [q, setQ] = useState('')
  const [onlyActive, setOnlyActive] = useState(false)
  const [requestFor, setRequestFor] = useState<EffectivePolicy | null>(null)

  const inScope = (x: { projectId: string; assignmentId?: string }) => x.projectId === projectId && (!assignmentId || x.assignmentId === assignmentId)
  const scopedEvents = events.filter(inScope)
  const scopedExceptions = exceptions.filter((e) => inScope(e) && (e.status === 'approved' || e.status === 'pending'))

  const compliance = (p: EffectivePolicy): Compliance => {
    const ex = scopedExceptions.find((e) => e.policyId === p.id && e.status === 'approved')
    if (ex) return { label: `Exception ${ex.id}`, tone: 'run' }
    const pending = scopedExceptions.find((e) => e.policyId === p.id)
    if (pending) return { label: `Exception requested`, tone: 'warn' }
    const ev = scopedEvents.find((e) => e.policyId === p.id)
    if (!ev || ev.outcome === 'recorded') return { label: 'Compliant', tone: 'ok' }
    return { label: OUTCOME_META[ev.outcome].label, tone: OUTCOME_META[ev.outcome].tone, at: ev.at }
  }

  const sorted = useMemo(
    () =>
      [...policies].sort(
        (a, b) => MODE_META[b.mode].rank - MODE_META[a.mode].rank || ['critical', 'high', 'medium', 'low'].indexOf(a.severity) - ['critical', 'high', 'medium', 'low'].indexOf(b.severity),
      ),
    [policies],
  )
  const triggered = new Set([...scopedEvents.map((e) => e.policyId), ...scopedExceptions.map((e) => e.policyId)])
  const rows = sorted.filter(
    (p) =>
      (mode === 'all' || p.mode === mode) &&
      (!onlyActive || triggered.has(p.id) || p.overlay) &&
      (!q || `${p.id} ${p.name} ${CATEGORY_LABEL[p.category]} ${p.control}`.toLowerCase().includes(q.toLowerCase())),
  )
  const overlays = policies.filter((p) => p.overlay).length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start gap-3 rounded-lg border border-line bg-surface px-4 py-3">
        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-accent" />
        <p className="min-w-0 flex-1 text-[13px] text-ink-2">
          <span className="font-medium text-ink">{policies.length} rules govern {scopeLabel}.</span> Software controls enforce them at dispatch, context assembly, runtime, CI and release. Agents
          cannot override them; only the named authority can grant a time-boxed exception.
        </p>
        <Button size="sm" variant="ghost" iconRight={ArrowRight} onClick={() => navigate({ name: 'standards' })}>
          Policy registry
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(mode === m ? 'all' : m)}
            className={`-m-1.5 rounded-md p-1.5 text-left transition-colors duration-150 hover:bg-hover ${mode === m ? 'bg-hover' : ''}`}
          >
            <span className="flex items-center gap-1.5 text-xs text-ink-2">
              <StatusDot tone={MODE_META[m].tone} />
              {MODE_META[m].label}
            </span>
            <span className="mt-0.5 block text-xl font-semibold tabular-nums tracking-tight">{policies.filter((p) => p.mode === m).length}</span>
          </button>
        ))}
        <span className="hidden h-10 w-px bg-line sm:block" />
        <Fig label="Project overlay entries" value={overlays} />
        <Fig label="Exceptions in force / pending" value={`${scopedExceptions.filter((e) => e.status === 'approved').length} / ${scopedExceptions.filter((e) => e.status === 'pending').length}`} />
        <Fig label="Enforcement events" value={scopedEvents.length} />
        <span className="ml-auto self-center">
          <SimulatedTag />
        </span>
      </div>

      {scopedExceptions.length > 0 && <ExceptionList items={scopedExceptions} />}

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative flex-1 basis-56 sm:max-w-xs">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search rule, category or control"
            className="h-8 w-full rounded-md border border-line bg-surface pl-8 pr-2 text-[13px] outline-none placeholder:text-ink-3 focus:border-line-strong"
          />
        </label>
        <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-xs text-ink-2">
          <input type="checkbox" checked={onlyActive} onChange={(e) => setOnlyActive(e.target.checked)} className="accent-[var(--color-accent)]" />
          Triggered or overlaid here
        </label>
        {mode !== 'all' && (
          <button type="button" onClick={() => setMode('all')} className="text-xs text-ink-2 hover:text-ink">
            Clear {MODE_META[mode].label}
          </button>
        )}
        <span className="ml-auto text-xs text-ink-3">{rows.length} shown</span>
      </div>

      <Table
        rows={rows}
        rowKey={(p) => p.id}
        empty="No rules match."
        rowTone={(p) => {
          const c = compliance(p)
          return c.tone === 'err' ? 'err' : c.tone === 'warn' ? 'warn' : undefined
        }}
        columns={[
          {
            key: 'rule',
            header: 'Rule',
            width: 'min-w-[220px]',
            render: (p) => (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-2xs text-ink-3">
                  <span className="font-mono">{p.id}</span>
                  <span>v{p.version}</span>
                  {p.mandatory && <span className="text-accent-strong">· Mandatory {MANDATORY_LABEL[p.mandatory].toLowerCase()}</span>}
                </div>
                <div className="text-[13px] leading-snug">{p.name}</div>
              </div>
            ),
          },
          { key: 'cat', header: 'Category', className: 'hidden xl:table-cell', render: (p) => <span className="text-xs text-ink-2">{CATEGORY_LABEL[p.category]}</span> },
          {
            key: 'mode',
            header: 'Enforcement',
            render: (p) => (
              <div>
                <StatusBadge tone={MODE_META[p.mode].tone} label={MODE_META[p.mode].label} />
                {p.overlay && p.orgMode !== p.mode && <div className="mt-0.5 text-2xs text-ink-3">Org: {MODE_META[p.orgMode].label}</div>}
              </div>
            ),
          },
          {
            key: 'ctl',
            header: 'Enforced by',
            className: 'hidden lg:table-cell',
            render: (p) => (
              <div className="max-w-[200px]">
                <div className="truncate text-xs">{p.control}</div>
                <div className="text-2xs text-ink-3">{p.stage}</div>
              </div>
            ),
          },
          {
            key: 'th',
            header: 'Thresholds',
            className: 'hidden md:table-cell',
            render: (p) =>
              p.thresholds.length ? (
                <div className="space-y-0.5">
                  {p.thresholds.slice(0, 2).map((t) => (
                    <div key={t.key} className="whitespace-nowrap text-xs tabular-nums">
                      <span className={p.overlay?.thresholds?.[t.key] !== undefined ? 'font-medium text-accent-strong' : ''}>
                        {t.dir === 'max' ? '≤' : '≥'} {t.value} {t.unit}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-ink-3">—</span>
              ),
          },
          { key: 'auth', header: 'Exception authority', className: 'hidden xl:table-cell', render: (p) => <span className="text-xs text-ink-2">{p.exceptionAuthority}</span> },
          {
            key: 'status',
            header: 'Status here',
            render: (p) => {
              const c = compliance(p)
              return <StatusBadge tone={c.tone} label={c.label} />
            },
          },
        ]}
        renderExpanded={(p) => {
          const evs = scopedEvents.filter((e) => e.policyId === p.id).slice(0, 4)
          return (
            <div className="grid gap-5 lg:grid-cols-3">
              <div className="min-w-0 space-y-2 lg:col-span-1">
                <p className="text-[13px]">{p.description}</p>
                <Meta k="Severity" v={SEVERITY_META[p.severity].label} />
                <Meta k="Agent roles" v={p.roles.join(', ')} />
                <Meta k="Assignment types" v={p.types[0] === 'all' ? 'All' : (p.types as (keyof typeof TYPE_LABEL)[]).map((t) => TYPE_LABEL[t]).join(', ')} />
                {p.mandatory && <p className="text-xs text-ink-2">Mandatory {MANDATORY_LABEL[p.mandatory].toLowerCase()} rule: project overlays may tighten it, never weaken it.</p>}
              </div>
              <div className="min-w-0">
                <div className="mb-1 text-2xs font-medium text-ink-2">Thresholds</div>
                {p.thresholds.length === 0 ? (
                  <p className="text-xs text-ink-3">Binary rule, no thresholds.</p>
                ) : (
                  <ul className="space-y-0.5">
                    {p.thresholds.map((t) => {
                      const over = p.overlay?.thresholds?.[t.key]
                      const org = over !== undefined ? registry.find((x) => x.id === p.id)?.thresholds.find((x) => x.key === t.key) : undefined
                      return (
                        <li key={t.key} className="flex justify-between gap-3 text-xs">
                          <span className="text-ink-2">{t.label}</span>
                          <span className="tabular-nums">
                            {t.value} {t.unit}
                            {org && <span className="ml-1 text-2xs text-accent-strong">overlay · org {org.value}</span>}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                )}
                {p.overlay && (
                  <p className="mt-2 text-xs text-ink-2">
                    Overlay: {p.overlay.note} <span className="text-ink-3">— {p.overlay.by}, {p.overlay.at}</span>
                  </p>
                )}
                <div className="mb-1 mt-3 text-2xs font-medium text-ink-2">Version</div>
                <p className="text-xs text-ink-2">
                  v{p.history[0].version} · {p.history[0].date} — {p.history[0].change}
                </p>
              </div>
              <div className="min-w-0">
                <div className="mb-1 text-2xs font-medium text-ink-2">Enforcement here</div>
                {evs.length === 0 ? (
                  <p className="text-xs text-ink-3">Not triggered{assignmentId ? ' on this assignment' : ' on this project'}.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {evs.map((e) => (
                      <li key={e.id} className="text-xs">
                        <div className="flex items-center gap-1.5 text-2xs text-ink-3">
                          <StatusDot tone={OUTCOME_META[e.outcome].tone} className="!size-1.5 [&>span]:!size-1.5" />
                          {OUTCOME_META[e.outcome].label} · {shortDateTime(e.at)}
                          {e.assignmentId && !assignmentId && <span className="font-mono">· {e.assignmentId}</span>}
                        </div>
                        <div>{e.text}</div>
                      </li>
                    ))}
                  </ul>
                )}
                {p.exceptionAuthority !== 'None — non-waivable' && (
                  <Button size="sm" className="mt-3" onClick={() => setRequestFor(p)}>
                    Request exception
                  </Button>
                )}
              </div>
            </div>
          )
        }}
      />

      <ExceptionDrawer policy={requestFor} projectId={projectId} assignmentId={assignmentId} onClose={() => setRequestFor(null)} />
    </div>
  )
}

function ExceptionList({ items }: { items: PolicyException[] }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold">Exceptions affecting this scope</h3>
      <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
        {items.map((e) => (
          <li key={e.id} className="grid gap-x-4 gap-y-1 px-4 py-2.5 md:grid-cols-[150px_minmax(0,1fr)_170px]">
            <div className="flex items-center gap-2">
              <span className="font-mono text-2xs text-ink-3">{e.id}</span>
              <StatusBadge tone={e.status === 'approved' ? 'run' : 'warn'} label={e.status === 'approved' ? 'In force' : 'Pending'} />
            </div>
            <div className="min-w-0">
              <div className="text-[13px]">
                <span className="font-mono text-2xs text-ink-3">{e.policyId}</span> · {e.justification}
              </div>
              <div className="text-2xs text-ink-3">
                {e.assignmentId} · requested by {e.requestedBy} · {e.durationHours >= 48 ? `${Math.round(e.durationHours / 24)} days` : `${e.durationHours} h`}
              </div>
            </div>
            <div className="text-xs text-ink-2 md:text-right">
              Authority: {e.authority}
              <div className="text-2xs text-ink-3">{e.impact}</div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ExceptionDrawer({ policy, projectId, assignmentId, onClose }: { policy: EffectivePolicy | null; projectId: string; assignmentId?: string; onClose: () => void }) {
  const [why, setWhy] = useState('')
  const [hours, setHours] = useState(24)
  const [sent, setSent] = useState(false)
  const close = () => {
    setWhy('')
    setHours(24)
    setSent(false)
    onClose()
  }
  return (
    <Drawer
      open={!!policy}
      onClose={close}
      width="max-w-[480px]"
      title={`Request exception to ${policy?.id ?? ''}`}
      subtitle={policy?.name}
      footer={
        sent ? (
          <Button onClick={close}>Done</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!why.trim()}
              onClick={() => {
                if (!policy) return
                requestException({
                  policyId: policy.id,
                  projectId,
                  assignmentId: assignmentId ?? 'project-wide',
                  requestedBy: 'Operator',
                  justification: why.trim(),
                  durationHours: hours,
                  authority: policy.exceptionAuthority,
                })
                setSent(true)
              }}
            >
              Submit request
            </Button>
          </>
        )
      }
    >
      {policy &&
        (sent ? (
          <p className="text-[13px] text-ink-2">
            Request sent to <span className="font-medium text-ink">{policy.exceptionAuthority}</span>. The control keeps enforcing {policy.id} until it is approved, and every step is
            kept in the audit trail.
          </p>
        ) : (
          <div className="space-y-4">
            <dl className="divide-y divide-line rounded-md border border-line text-xs">
              {[
                ['Enforcement', MODE_META[policy.mode].label],
                ['Applies to', assignmentId ?? 'Whole project'],
                ['Approving authority', policy.exceptionAuthority],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-3 py-2">
                  <dt className="text-ink-3">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {policy.mandatory && (
              <p className="rounded-md bg-warn-soft px-3 py-2 text-xs text-warn">Mandatory {MANDATORY_LABEL[policy.mandatory].toLowerCase()} rule. Exceptions are reviewed by the named authority only.</p>
            )}
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-ink-2">Justification</span>
              <textarea
                value={why}
                rows={4}
                onChange={(e) => setWhy(e.target.value)}
                placeholder="Why the rule should not apply, and what limits the risk"
                className="w-full resize-y rounded-md border border-line bg-surface px-3 py-2 text-[13px] outline-none placeholder:text-ink-3 focus:border-line-strong"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-ink-2">Duration: {hours >= 48 ? `${Math.round(hours / 24)} days` : `${hours} hours`}</span>
              <input type="range" min={4} max={168} step={4} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="w-full accent-[var(--color-accent)]" />
            </label>
          </div>
        ))}
    </Drawer>
  )
}

function Fig({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-ink-2">{label}</div>
      <div className="mt-0.5 text-xl font-semibold tabular-nums tracking-tight">{value}</div>
    </div>
  )
}

function Meta({ k, v }: { k: string; v: string }) {
  return (
    <div className="text-xs">
      <span className="text-ink-3">{k}: </span>
      <span className="text-ink-2">{v}</span>
    </div>
  )
}

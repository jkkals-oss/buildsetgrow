import React, { useMemo, useState } from 'react'
import { Ban, Lock, Trash2 } from 'lucide-react'

import { Button } from '../../shared/bsg/ui/Button'
import { SectionHeading } from '../../shared/bsg/ui/PageHeader'
import { StatusBadge } from '../../shared/bsg/ui/Status'
import { ModeBadge, MandatoryLock } from '../../shared/bsg/ui/PolicyBadges'
import {
  MANDATORY_LABEL,
  MODES,
  MODE_META,
  PROJECT_LABEL,
  setOverlay,
  useOverlays,
  usePolicies,
  weakeningReason,
  type MandatoryClass,
  type OverlayEntry,
  type Policy,
  type PolicyMode,
} from '../../shared/bsg/data/policies'

const PROJECTS = ['synq', 'thepmnow', 'adaptihire', 'barrelhopper']

export function OverlaysTab() {
  const [scope, setScope] = useState<string>('synq')
  const policies = usePolicies()
  const overlays = useOverlays()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex h-8 items-center overflow-x-auto rounded-md border border-line bg-surface p-0.5">
          {['org', ...PROJECTS].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScope(s)}
              className={`flex h-full shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-3 text-xs transition-colors duration-150 ${scope === s ? 'bg-subtle font-medium text-ink' : 'text-ink-2 hover:text-ink'}`}
            >
              {s === 'org' ? 'Organisation default' : PROJECT_LABEL[s]}
              {s !== 'org' && <span className="tabular-nums text-ink-3">{Object.keys(overlays[s] ?? {}).length}</span>}
            </button>
          ))}
        </div>
        <p className="text-xs text-ink-2">Projects inherit the organisation profile and may add overlays. Mandatory policies can only be tightened.</p>
      </div>

      {scope === 'org' ? <OrgProfile policies={policies} onOpen={setScope} /> : <ProjectOverlay key={scope} projectId={scope} policies={policies} />}
    </div>
  )
}

function OrgProfile({ policies, onOpen }: { policies: Policy[]; onOpen: (p: string) => void }) {
  const overlays = useOverlays()
  const byMode = MODES.map((m) => ({ m, n: policies.filter((p) => p.mode === m).length }))
  const classes = (Object.keys(MANDATORY_LABEL) as MandatoryClass[]).map((c) => ({ c, ps: policies.filter((p) => p.mandatory === c) }))

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section>
        <SectionHeading title="Organisation profile v14" meta="Default for every project" />
        <div className="flex h-2.5 overflow-hidden rounded-full bg-subtle">
          {byMode.map(({ m, n }) => (
            <div
              key={m}
              title={`${MODE_META[m].label}: ${n}`}
              className={m === 'hard-block' ? 'bg-err' : m === 'approval' ? 'bg-warn' : m === 'warning' ? 'bg-review' : 'bg-idle'}
              style={{ width: `${(n / policies.length) * 100}%` }}
            />
          ))}
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
          {byMode.map(({ m, n }) => (
            <div key={m}>
              <dt className="text-xs text-ink-2">{MODE_META[m].label}</dt>
              <dd className="text-lg font-semibold tabular-nums">{n}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6">
          <div className="mb-2 text-2xs font-medium text-ink-3">Projects</div>
          <ul className="divide-y divide-line border-y border-line">
            {PROJECTS.map((p) => (
              <li key={p}>
                <button type="button" onClick={() => onOpen(p)} className="flex w-full items-center justify-between gap-3 py-2 text-left hover:text-accent-strong">
                  <span className="font-medium">{PROJECT_LABEL[p]}</span>
                  <span className="text-xs text-ink-2">{Object.keys(overlays[p] ?? {}).length} overlays</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <SectionHeading title="Mandatory floor" meta="Cannot be weakened by any project" />
        <div className="space-y-4">
          {classes.map(({ c, ps }) => (
            <div key={c}>
              <div className="mb-1 flex items-center gap-1.5 text-xs font-medium">
                <Lock size={12} className="text-ink-3" />
                {MANDATORY_LABEL[c]} <span className="font-normal text-ink-3">· {ps.length}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {ps.map((p) => (
                  <span key={p.id} title={p.name} className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-2xs text-ink-2">
                    {p.id}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function ProjectOverlay({ projectId, policies }: { projectId: string; policies: Policy[] }) {
  const overlays = useOverlays()
  const entries = Object.entries(overlays[projectId] ?? {})
  const [policyId, setPolicyId] = useState('BUD-001')
  const policy = policies.find((p) => p.id === policyId)!
  const existing = overlays[projectId]?.[policyId]
  const [mode, setMode] = useState<PolicyMode>(existing?.mode ?? policy.mode)
  const [values, setValues] = useState<Record<string, number>>(() => thresholdValues(policy, existing))
  const [note, setNote] = useState(existing?.note ?? '')
  const [result, setResult] = useState<string | null>(null)

  const pick = (id: string) => {
    const p = policies.find((x) => x.id === id)!
    const e = overlays[projectId]?.[id]
    setPolicyId(id)
    setMode(e?.mode ?? p.mode)
    setValues(thresholdValues(p, e))
    setNote(e?.note ?? '')
    setResult(null)
  }

  const changedThresholds = useMemo(
    () => Object.fromEntries(policy.thresholds.filter((t) => values[t.key] !== t.value).map((t) => [t.key, values[t.key]])),
    [policy, values],
  )
  const draft = { mode: mode !== policy.mode ? mode : undefined, thresholds: changedThresholds }
  const reason = weakeningReason(policy, draft)
  const relaxes = !reason && isLooser(policy, draft)
  const noChange = !draft.mode && Object.keys(changedThresholds).length === 0

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
      <section className="min-w-0">
        <SectionHeading title={`${PROJECT_LABEL[projectId]} overlay`} meta={`${entries.length} policies differ from the organisation default`} />
        <div className="overflow-x-auto rounded-lg border border-line bg-surface">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-line bg-subtle/60 text-left text-2xs font-medium text-ink-2">
                <th className="h-8 px-3">Policy</th>
                <th className="h-8 px-3">Organisation</th>
                <th className="h-8 px-3">{PROJECT_LABEL[projectId]}</th>
                <th className="h-8 px-3">Effect</th>
                <th className="h-8 w-10 px-3" />
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-ink-3">Uses the organisation default throughout.</td>
                </tr>
              )}
              {entries.map(([id, e]) => {
                const p = policies.find((x) => x.id === id)!
                const effect = effectOf(p, e)
                return (
                  <tr key={id} className="cursor-pointer border-b border-line align-top transition-colors duration-150 last:border-b-0 hover:bg-subtle/70" onClick={() => pick(id)}>
                    <td className="px-3 py-2.5">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-xs font-medium">{id}</span>
                        {p.mandatory && <MandatoryLock cls={p.mandatory} withLabel={false} />}
                      </div>
                      <div className="text-xs text-ink-2">{p.name}</div>
                      <div className="mt-1 max-w-sm text-2xs text-ink-3">{e.note}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <Setting mode={p.mode} policy={p} />
                    </td>
                    <td className="px-3 py-2.5">
                      <Setting mode={e.mode ?? p.mode} policy={p} values={e.thresholds} highlight />
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge tone={effect === 'Tightened' ? 'ok' : effect === 'Relaxed' ? 'warn' : 'idle'} label={effect} />
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        aria-label={`Remove overlay on ${id}`}
                        onClick={(ev) => {
                          ev.stopPropagation()
                          setOverlay(projectId, id, null)
                        }}
                        className="flex size-6 items-center justify-center rounded text-ink-3 hover:bg-hover hover:text-ink"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="h-fit rounded-lg border border-line bg-surface p-4">
        <h3 className="text-sm font-semibold">Set overlay</h3>
        <p className="mt-0.5 text-xs text-ink-2">Validated against the organisation floor before it is saved.</p>

        <label className="mt-4 block">
          <span className="text-xs text-ink-2">Policy</span>
          <select value={policyId} onChange={(e) => pick(e.target.value)} className="mt-1 h-8 w-full rounded-md border border-line bg-surface px-2 text-[13px]">
            {policies.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} · {p.name}
                {p.mandatory ? ' (mandatory)' : ''}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-2 flex items-center gap-2 text-2xs text-ink-3">
          Organisation: <ModeBadge mode={policy.mode} />
          {policy.mandatory && <MandatoryLock cls={policy.mandatory} />}
        </div>

        <div className="mt-4">
          <span className="text-xs text-ink-2">Mode for {PROJECT_LABEL[projectId]}</span>
          <div className="mt-1 grid grid-cols-2 gap-1.5">
            {MODES.map((m) => {
              const weaker = !!policy.mandatory && MODE_META[m].rank < MODE_META[policy.mode].rank
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`flex h-8 items-center justify-center gap-1 rounded-md border px-2 text-xs transition-colors duration-150 ${
                    mode === m ? 'border-accent bg-accent-soft/50 font-medium' : 'border-line text-ink-2 hover:border-line-strong'
                  } ${weaker ? 'text-ink-3' : ''}`}
                >
                  {weaker && <Lock size={11} />}
                  {MODE_META[m].label}
                </button>
              )
            })}
          </div>
        </div>

        {policy.thresholds.length > 0 && (
          <div className="mt-4 space-y-2">
            {policy.thresholds.map((t) => (
              <label key={t.key} className="flex items-center justify-between gap-3">
                <span className="text-xs">
                  {t.label}
                  <span className="block text-2xs text-ink-3">
                    Org {t.value} {t.unit}
                  </span>
                </span>
                <input
                  type="number"
                  step="any"
                  value={values[t.key]}
                  onChange={(e) => setValues({ ...values, [t.key]: Number(e.target.value) })}
                  className="h-8 w-24 rounded-md border border-line bg-surface px-2 text-right font-mono text-xs outline-none focus:border-line-strong"
                />
              </label>
            ))}
          </div>
        )}

        <label className="mt-4 block">
          <span className="text-xs text-ink-2">Reason</span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Why this project differs"
            className="mt-1 h-8 w-full rounded-md border border-line bg-surface px-2.5 text-[13px] outline-none focus:border-line-strong"
          />
        </label>

        {reason && (
          <p role="alert" className="mt-4 flex items-start gap-2 rounded-md bg-err-soft px-3 py-2 text-xs text-ink">
            <Ban size={13} className="mt-px shrink-0 text-err" />
            {reason}
          </p>
        )}
        {relaxes && (
          <p className="mt-4 rounded-md bg-warn-soft px-3 py-2 text-xs text-ink">
            Relaxes a non-mandatory policy for this project only. Recorded in the decision register.
          </p>
        )}
        {result && <p className="mt-3 text-xs text-ok">{result}</p>}

        <Button
          variant="primary"
          className="mt-4 w-full"
          disabled={!!reason || noChange || !note.trim()}
          onClick={() => {
            const entry: OverlayEntry = { mode: draft.mode, thresholds: changedThresholds, note: note.trim(), by: 'J. Morgan', at: '2025-06-12' }
            const r = setOverlay(projectId, policyId, entry)
            setResult(r.ok ? `Overlay on ${policyId} applied to ${PROJECT_LABEL[projectId]}.` : null)
          }}
        >
          Apply overlay
        </Button>
      </section>
    </div>
  )
}

function Setting({ mode, policy, values, highlight }: { mode: PolicyMode; policy: Policy; values?: Record<string, number>; highlight?: boolean }) {
  return (
    <div className="space-y-1">
      <ModeBadge mode={mode} />
      {policy.thresholds.map((t) => {
        const val = values?.[t.key] ?? t.value
        const changed = highlight && values?.[t.key] !== undefined && values[t.key] !== t.value
        return (
          <div key={t.key} className={`whitespace-nowrap text-2xs ${changed ? 'font-medium text-ink' : 'text-ink-3'}`}>
            {t.label}: {val} {t.unit}
          </div>
        )
      })}
    </div>
  )
}

function thresholdValues(p: Policy, e?: OverlayEntry) {
  return Object.fromEntries(p.thresholds.map((t) => [t.key, e?.thresholds?.[t.key] ?? t.value]))
}

function isLooser(p: Policy, d: { mode?: PolicyMode; thresholds?: Record<string, number> }) {
  if (d.mode && MODE_META[d.mode].rank < MODE_META[p.mode].rank) return true
  return p.thresholds.some((t) => {
    const n = d.thresholds?.[t.key]
    return n !== undefined && (t.dir === 'max' ? n > t.value : n < t.value)
  })
}

function effectOf(p: Policy, e: OverlayEntry): 'Tightened' | 'Relaxed' | 'Recorded' {
  if (isLooser(p, e)) return 'Relaxed'
  const tighterMode = e.mode && MODE_META[e.mode].rank > MODE_META[p.mode].rank
  const tighterT = p.thresholds.some((t) => {
    const n = e.thresholds?.[t.key]
    return n !== undefined && n !== t.value
  })
  return tighterMode || tighterT ? 'Tightened' : 'Recorded'
}

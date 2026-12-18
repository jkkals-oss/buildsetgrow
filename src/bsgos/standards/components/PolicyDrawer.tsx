import React, { useEffect, useState } from 'react'
import { Cog, History, Lock } from 'lucide-react'

import { Drawer } from '../../shared/bsg/ui/Drawer'
import { Button } from '../../shared/bsg/ui/Button'
import { SimulatedTag } from '../../shared/bsg/ui/Status'
import { ModeBadge, SeverityLabel } from '../../shared/bsg/ui/PolicyBadges'
import {
  CATEGORY_LABEL,
  MANDATORY_LABEL,
  MODES,
  MODE_META,
  PROJECT_LABEL,
  TYPE_LABEL,
  updatePolicy,
  useOverlays,
  usePolicies,
  type PolicyMode,
  type AssignmentType,
} from '../../shared/bsg/data/policies'

const AUTHORITIES = ['None — non-waivable', 'Operator', 'Solution Architect', 'Security Engineer', 'Product Manager agent']

export function PolicyDrawer({ policyId, onClose }: { policyId: string | null; onClose: () => void }) {
  const policies = usePolicies()
  const overlays = useOverlays()
  const p = policies.find((x) => x.id === policyId) ?? null

  const [mode, setMode] = useState<PolicyMode>('warning')
  const [values, setValues] = useState<Record<string, number>>({})
  const [authority, setAuthority] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!p) return
    setMode(p.mode)
    setValues(Object.fromEntries(p.thresholds.map((t) => [t.key, t.value])))
    setAuthority(p.exceptionAuthority)
    setNote('')
  }, [p?.id, p?.version])

  const dirty =
    !!p && (mode !== p.mode || authority !== p.exceptionAuthority || p.thresholds.some((t) => values[t.key] !== t.value))
  const weakensMandatory = !!p?.mandatory && MODE_META[mode].rank < MODE_META[p.mode].rank

  const projectOverlays = p
    ? Object.entries(overlays)
        .filter(([, o]) => o[p.id])
        .map(([proj, o]) => ({ proj, entry: o[p.id] }))
    : []

  return (
    <Drawer
      open={!!p}
      onClose={onClose}
      width="max-w-[620px]"
      title={
        p ? (
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-mono text-[13px] text-ink-2">{p.id}</span>
            {p.name}
          </span>
        ) : (
          ''
        )
      }
      subtitle={p ? `${CATEGORY_LABEL[p.category]} · organisation profile · v${p.version}` : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Close</Button>
          <Button
            variant="primary"
            disabled={!dirty || !note.trim()}
            onClick={() => {
              if (!p) return
              updatePolicy(
                p.id,
                { mode, exceptionAuthority: authority, thresholds: p.thresholds.map((t) => ({ ...t, value: values[t.key] ?? t.value })) },
                note.trim(),
              )
            }}
          >
            {p ? `Publish v${p.version + 1}` : 'Publish'}
          </Button>
        </>
      }
    >
      {p && (
        <div className="space-y-6">
          <div>
            <p className="text-ink">{p.description}</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <ModeBadge mode={p.mode} />
              <SeverityLabel severity={p.severity} />
              <span className="flex items-center gap-1.5 text-xs text-ink-3">
                Triggered {p.triggers30d}× in 30 days <SimulatedTag />
              </span>
            </div>
          </div>

          <section className="rounded-lg border border-line">
            <div className="flex items-center gap-2 border-b border-line bg-subtle/60 px-3 py-2 text-2xs font-medium text-ink-2">
              <Cog size={12} /> Enforcement mechanism
            </div>
            <dl className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-3 gap-y-2 px-3 py-3 text-[13px]">
              <dt className="text-xs text-ink-3">Control</dt>
              <dd className="font-medium">{p.control}</dd>
              <dt className="text-xs text-ink-3">Runs at</dt>
              <dd>{p.stage}</dd>
              <dt className="text-xs text-ink-3">On violation</dt>
              <dd className="text-ink-2">{MODE_META[p.mode].hint}</dd>
            </dl>
          </section>

          {p.mandatory && (
            <p className="flex items-start gap-2 rounded-md bg-subtle px-3 py-2.5 text-xs text-ink">
              <Lock size={13} className="mt-px shrink-0 text-ink-2" />
              Mandatory {MANDATORY_LABEL[p.mandatory].toLowerCase()} policy. Project overlays may tighten its mode and thresholds but can never weaken them.
            </p>
          )}

          <section className="grid gap-5 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 text-2xs font-medium text-ink-3">Applies to agent roles</div>
              <div className="flex flex-wrap gap-1">
                {p.roles.map((r) => (
                  <span key={r} className="rounded border border-line px-1.5 py-0.5 text-xs text-ink-2">{r}</span>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-2xs font-medium text-ink-3">Applies to assignment types</div>
              <div className="flex flex-wrap gap-1">
                {p.types[0] === 'all' ? (
                  <span className="rounded border border-line px-1.5 py-0.5 text-xs text-ink-2">All assignments</span>
                ) : (
                  (p.types as AssignmentType[]).map((t) => (
                    <span key={t} className="rounded border border-line px-1.5 py-0.5 text-xs text-ink-2">{TYPE_LABEL[t]}</span>
                  ))
                )}
              </div>
            </div>
          </section>

          <section className="space-y-4 border-t border-line pt-5">
            <h3 className="text-sm font-semibold">Organisation default</h3>
            <div>
              <div className="mb-1.5 text-xs text-ink-2">Enforcement mode</div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {MODES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`h-8 rounded-md border px-2 text-xs transition-colors duration-150 ${
                      mode === m ? 'border-accent bg-accent-soft/50 font-medium text-ink' : 'border-line text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    {MODE_META[m].label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-2xs text-ink-3">{MODE_META[mode].hint}</p>
            </div>

            {p.thresholds.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs text-ink-2">Thresholds</div>
                {p.thresholds.map((t) => (
                  <label key={t.key} className="flex items-center justify-between gap-4">
                    <span className="text-[13px]">
                      {t.label}
                      <span className="ml-1.5 text-2xs text-ink-3">{t.dir === 'max' ? 'maximum' : 'minimum'}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <input
                        type="number"
                        step="any"
                        value={values[t.key] ?? t.value}
                        onChange={(e) => setValues({ ...values, [t.key]: Number(e.target.value) })}
                        className="h-8 w-24 rounded-md border border-line bg-surface px-2 text-right font-mono text-xs outline-none focus:border-line-strong"
                      />
                      <span className="w-20 truncate text-xs text-ink-3">{t.unit}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}

            <label className="flex items-center justify-between gap-4">
              <span className="text-xs text-ink-2">Exception authority</span>
              <select
                value={authority}
                onChange={(e) => setAuthority(e.target.value)}
                className="h-8 w-60 rounded-md border border-line bg-surface px-2 text-[13px] outline-none focus:border-line-strong"
              >
                {AUTHORITIES.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>

            {dirty && (
              <div className="space-y-2">
                {weakensMandatory && (
                  <p className="rounded-md bg-warn-soft px-3 py-2 text-xs text-ink">
                    Lowering a mandatory policy changes every project's floor. It is recorded in the decision register as an operator decision.
                  </p>
                )}
                <label className="block">
                  <span className="text-xs font-medium">Reason for change</span>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Recorded in version history and the decision register"
                    className="mt-1.5 h-8 w-full rounded-md border border-line bg-surface px-2.5 text-[13px] outline-none focus:border-line-strong"
                  />
                </label>
                <p className="text-2xs text-ink-3">Applies to assignments dispatched after publishing. Running assignments keep the version they started under.</p>
              </div>
            )}
          </section>

          <section className="border-t border-line pt-5">
            <h3 className="mb-2 text-sm font-semibold">Project overlays</h3>
            {projectOverlays.length === 0 ? (
              <p className="text-xs text-ink-3">All projects use the organisation default.</p>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {projectOverlays.map(({ proj, entry }) => (
                  <li key={proj} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
                    <span className="w-24 shrink-0 font-medium">{PROJECT_LABEL[proj]}</span>
                    <span className="text-xs">
                      {entry.mode && entry.mode !== p.mode && `${MODE_META[entry.mode].label} `}
                      {Object.entries(entry.thresholds ?? {})
                        .map(([k, val]) => `${p.thresholds.find((t) => t.key === k)?.label ?? k}: ${val}`)
                        .join(' · ')}
                    </span>
                    <span className="min-w-0 flex-1 basis-full text-xs text-ink-3">{entry.note}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="border-t border-line pt-5">
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
              <History size={14} className="text-ink-3" /> Version history
            </h3>
            <ol className="divide-y divide-line border-y border-line">
              {p.history.map((h) => (
                <li key={h.version} className="flex gap-3 py-2">
                  <span className="w-6 shrink-0 font-mono text-xs text-ink-3">v{h.version}</span>
                  <span className="min-w-0 flex-1 text-ink-2">{h.change}</span>
                  <span className="shrink-0 text-2xs text-ink-3">{h.date} · {h.by}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </Drawer>
  )
}

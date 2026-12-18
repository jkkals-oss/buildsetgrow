import React, { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'

import { Button, SimulatedTag } from '../../shared/bsg/ui'
import { usd } from '../../shared/bsg/format'
import { submitChangeRequest, type ChangeRequest, type ClosedProject } from '../../shared/bsg/data/closed'

type Props = { project: ClosedProject; onCancel: () => void; onDone: () => void }

const TIME_CAPS = [8, 16, 24, 40]

/** Reopen a closed project through a change request bounded by scope, budget and time. */
export function ReopenForm({ project: p, onCancel, onDone }: Props) {
  const reduce = useReducedMotion()
  const packages = useMemo(() => {
    const seen = new Map<string, { id: string; name: string; built: boolean }>()
    p.produced.forEach((x) => x.state !== 'deprecated' && seen.set(x.packageId, { id: x.packageId, name: x.name, built: true }))
    p.consumed.forEach((x) => !seen.has(x.packageId) && seen.set(x.packageId, { id: x.packageId, name: x.name, built: false }))
    return [...seen.values()]
  }, [p])

  const [scope, setScope] = useState('')
  const [budget, setBudget] = useState(() => Math.max(20, Math.round((p.spentUsd * 0.2) / 10) * 10))
  const [hours, setHours] = useState(16)
  const [reqs, setReqs] = useState<string[]>(() => p.prd.requirements.filter((r) => !r.verified).map((r) => r.id))
  const [pkgs, setPkgs] = useState<string[]>(() => packages.map((x) => x.id))
  const [created, setCreated] = useState<ChangeRequest | null>(null)

  const valid = scope.trim().length >= 10 && reqs.length > 0 && budget > 0
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

  if (created) {
    return (
      <motion.div
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        className="flex flex-col gap-4"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-ok" />
          <div>
            <h3 className="text-[15px] font-semibold">
              {created.id} is active for {p.name}
            </h3>
            <p className="mt-1 text-[13px] text-ink-2">
              The build will plan against the selected requirements and packages, and stop for approval at either cap.
            </p>
          </div>
        </div>
        <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-1.5 border-y border-line py-3 text-[13px]">
          <dt className="text-ink-2">Scope</dt>
          <dd>{created.scope}</dd>
          <dt className="text-ink-2">Budget cap</dt>
          <dd className="tabular-nums">{usd(created.budgetCapUsd, 0)}</dd>
          <dt className="text-ink-2">Time cap</dt>
          <dd>{created.timeCapHours}h</dd>
          <dt className="text-ink-2">Requirements</dt>
          <dd className="font-mono text-xs leading-5">{created.requirementIds.join(', ')}</dd>
          <dt className="text-ink-2">Packages reused</dt>
          <dd>{created.packageIds.length}</dd>
        </dl>
        <p className="flex items-center gap-2 text-xs text-ink-3">
          <SimulatedTag /> Simulated. No engineering work or spend has started.
        </p>
        <div>
          <Button variant="secondary" onClick={onDone}>
            Back to project record
          </Button>
        </div>
      </motion.div>
    )
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid) return
        setCreated(submitChangeRequest({ projectId: p.id, scope: scope.trim(), budgetCapUsd: budget, timeCapHours: hours, requirementIds: reqs, packageIds: pkgs }))
      }}
    >
      <Field label="What should change" hint="Describe the outcome, not the implementation. Anything outside it is rejected during planning.">
        <textarea
          value={scope}
          onChange={(e) => setScope(e.target.value)}
          rows={3}
          placeholder={placeholderFor(p)}
          className="w-full resize-y rounded-md border border-line bg-surface px-3 py-2 text-[13px] text-ink placeholder:text-ink-3 outline-none transition-[border-color,box-shadow] duration-150 focus:border-accent focus:ring-2 focus:ring-accent-soft"
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Budget cap" hint={`${Math.round((budget / p.spentUsd) * 100)}% of the original build’s spend`}>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3">$</span>
            <input
              type="number"
              min={1}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="h-8 w-full rounded-md border border-line bg-surface pl-6 pr-3 text-[13px] tabular-nums outline-none transition-[border-color,box-shadow] duration-150 focus:border-accent focus:ring-2 focus:ring-accent-soft"
            />
          </div>
        </Field>
        <Field label="Time cap" hint="Wall-clock build time">
          <div role="radiogroup" className="flex rounded-md border border-line bg-subtle p-0.5">
            {TIME_CAPS.map((h) => (
              <button
                key={h}
                type="button"
                role="radio"
                aria-checked={hours === h}
                onClick={() => setHours(h)}
                className={`h-7 flex-1 rounded text-xs font-medium tabular-nums transition-colors duration-150 ${
                  hours === h ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(31,29,26,0.08)]' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {h}h
              </button>
            ))}
          </div>
        </Field>
      </div>

      <Field label="Affected requirements" hint="Only these may change. Deferred requirements are preselected.">
        <ul className="flex flex-col rounded-md border border-line">
          {p.prd.requirements.map((r) => (
            <li key={r.id} className="border-b border-line last:border-b-0">
              <label className="flex cursor-pointer items-start gap-2.5 px-3 py-2 transition-colors duration-150 hover:bg-subtle">
                <input type="checkbox" checked={reqs.includes(r.id)} onChange={() => setReqs((s) => toggle(s, r.id))} className="mt-0.5 accent-[var(--color-accent)]" />
                <span className="w-14 shrink-0 font-mono text-2xs leading-5 text-ink-3">{r.id}</span>
                <span className="min-w-0 flex-1 text-[13px]">{r.text}</span>
                {!r.verified && <span className="shrink-0 text-2xs text-warn">Deferred</span>}
              </label>
            </li>
          ))}
        </ul>
      </Field>

      <Field label="Packages to reuse" hint="Checked packages are reused as-is; the plan engineers new work only where they fall short.">
        <div className="flex flex-wrap gap-1.5">
          {packages.map((x) => {
            const on = pkgs.includes(x.id)
            return (
              <button
                key={x.id}
                type="button"
                aria-pressed={on}
                onClick={() => setPkgs((s) => toggle(s, x.id))}
                className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs transition-colors duration-150 ${
                  on ? 'border-accent/40 bg-accent-soft text-accent-strong' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink'
                }`}
              >
                {x.name}
                {x.built && <span className="text-2xs opacity-70">· built here</span>}
              </button>
            )
          })}
        </div>
      </Field>

      <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-ink-3">At either cap, work pauses and a decision lands in your inbox.</p>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={!valid}>
            Submit change request
          </Button>
        </div>
      </div>
    </form>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium">{label}</span>
      {children}
      {hint && <span className="text-2xs text-ink-3">{hint}</span>}
    </div>
  )
}

function placeholderFor(p: ClosedProject) {
  const deferred = p.prd.requirements.find((r) => !r.verified)
  return deferred ? `e.g. Deliver ${deferred.id}: ${deferred.text.toLowerCase()}` : `e.g. Add a weekly digest email to ${p.name}`
}

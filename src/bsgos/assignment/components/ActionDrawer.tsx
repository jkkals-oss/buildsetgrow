import React, { useEffect, useState } from 'react'

import { Button, Drawer } from '../../shared/bsg/ui'
import { WORKSTREAMS, type Assignment } from '../../shared/bsg/data/engineering'
import { usd } from '../../shared/bsg/format'
import {
  acceptAssignment,
  amendScope,
  approveBlocked,
  authorizeSpend,
  engStore,
  reassign,
  rejectAssignment,
  requestCorrection,
  togglePauseAssignment,
  unmetDeps,
} from '../../shared/bsg/engineering'

export type ActionMode = 'approve' | 'reject' | 'correct' | 'scope' | 'reassign' | 'spend' | 'pause'

type Props = {
  mode: ActionMode | null
  assignment: Assignment
  projectId: string
  scope: string[]
  paused: boolean
  downstream: string[]
  onClose: () => void
  onDone: (message: string) => void
}

const MODELS = ['gpt-4.1-mini', 'gpt-4.1', 'o4-mini', 'o3']

export function ActionDrawer({ mode, assignment: a, projectId, scope, paused, downstream, onClose, onDone }: Props) {
  const [note, setNote] = useState('')
  const [limit, setLimit] = useState(5)
  const [scopeText, setScopeText] = useState(scope.join('\n'))
  const [agent, setAgent] = useState(a.agent)
  const [model, setModel] = useState(a.model)
  const [amount, setAmount] = useState(10)

  useEffect(() => {
    if (!mode) return
    setNote('')
    setLimit(5)
    setScopeText(scope.join('\n'))
    setAgent(a.agent)
    setModel(a.model)
    setAmount(10)
  }, [mode]) // eslint-disable-line react-hooks/exhaustive-deps

  const list = engStore.get().assignments.filter((x) => x.projectId === projectId)
  const wouldRelease = downstream.filter((d) => {
    const x = list.find((y) => y.id === d)
    return x?.status === 'queued' && unmetDeps(x, list).join() === a.id
  })

  const configs: Record<ActionMode, { title: string; subtitle: string; confirm: string; variant: 'approve' | 'primary' | 'danger'; disabled?: boolean; run: () => string; body: React.ReactNode }> = {
    approve: {
      title: a.status === 'review' ? 'Accept deliverable' : 'Approve and resume',
      subtitle: `${a.id} · ${a.title}`,
      confirm: a.status === 'review' ? 'Accept deliverable' : 'Approve change',
      variant: 'approve',
      run: () => {
        if (a.status === 'review') {
          const r = acceptAssignment(projectId, a.id, note || undefined)
          return r.length ? `${a.id} accepted.` : `${a.id} accepted. No downstream work was waiting only on it.`
        }
        approveBlocked(projectId, a.id, note || undefined)
        return `Approval recorded. ${a.id} resumed execution.`
      },
      body: (
        <>
          {a.status === 'review' ? (
            <Consequence
              rows={[
                ['Branch', `${a.branch} merges to integration`],
                ['Released downstream', wouldRelease.length ? wouldRelease.join(', ') : 'None yet — others still pending'],
                ['Decision register', 'Recorded under your authority'],
              ]}
            />
          ) : (
            <Consequence
              rows={[
                ['Change', a.action ?? 'Pending change'],
                ['Effect', 'Execution resumes from the paused checkpoint'],
                ['Decision register', 'Recorded under your authority'],
              ]}
            />
          )}
          <Label text="Note for the record (optional)">
            <TextArea value={note} onChange={setNote} placeholder="e.g. Verified load test evidence." />
          </Label>
        </>
      ),
    },
    reject: {
      title: 'Reject',
      subtitle: `${a.id} · ${a.title}`,
      confirm: 'Reject deliverable',
      variant: 'danger',
      disabled: !note.trim(),
      run: () => {
        rejectAssignment(projectId, a.id, note.trim())
        return `${a.id} rejected. The Product Manager will re-plan it.`
      },
      body: (
        <>
          <p className="text-[13px] text-ink-2">The work is not merged. Downstream assignments stay queued until a re-planned assignment is accepted.</p>
          <Label text="Reason (required)">
            <TextArea value={note} onChange={setNote} placeholder="What is wrong, and what should happen instead?" />
          </Label>
        </>
      ),
    },
    correct: {
      title: 'Request correction',
      subtitle: `Attempt ${a.attempts + 1} of ${a.maxAttempts}`,
      confirm: 'Issue bounded correction',
      variant: 'primary',
      disabled: !note.trim() || a.attempts >= a.maxAttempts,
      run: () => {
        requestCorrection(projectId, a.id, note.trim(), limit)
        return `Correction issued to ${a.agent}, limited to ${usd(limit)}.`
      },
      body: (
        <>
          {a.attempts >= a.maxAttempts && <p className="rounded-md bg-err-soft px-3 py-2 text-xs text-err">Attempt limit reached. Reassign or amend scope instead.</p>}
          <Label text="Instruction">
            <TextArea value={note} onChange={setNote} placeholder="e.g. Verify the webhook signature against the raw body bytes, not the parsed JSON." />
          </Label>
          <Label text={`Expenditure limit for this correction: ${usd(limit)}`}>
            <input type="range" min={2} max={20} value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="w-full accent-[var(--color-accent)]" />
          </Label>
          <p className="text-xs text-ink-3">Only the files in this assignment’s authorized paths may change. Deterministic tests run before re-evaluation.</p>
        </>
      ),
    },
    scope: {
      title: 'Amend scope',
      subtitle: 'One scope line per row',
      confirm: 'Save amended scope',
      variant: 'primary',
      disabled: !note.trim(),
      run: () => {
        amendScope(projectId, a.id, scopeText.split('\n').map((s) => s.trim()).filter(Boolean), note.trim())
        return `Scope of ${a.id} amended and recorded.`
      },
      body: (
        <>
          <Label text="Scope">
            <TextArea value={scopeText} onChange={setScopeText} rows={6} />
          </Label>
          <Label text="Reason (required)">
            <TextArea value={note} onChange={setNote} placeholder="Why the scope changes" />
          </Label>
        </>
      ),
    },
    reassign: {
      title: 'Reassign',
      subtitle: `Currently ${a.agent} on ${a.model}`,
      confirm: 'Reassign',
      variant: 'primary',
      disabled: agent === a.agent && model === a.model,
      run: () => {
        reassign(projectId, a.id, agent, model)
        return `${a.id} reassigned to ${agent} on ${model}.`
      },
      body: (
        <>
          <Label text="Agent">
            <Select value={agent} onChange={setAgent} options={[...new Set([...WORKSTREAMS.map((w) => w.agent), 'backend-02', 'frontend-01', 'integrator-02'])]} />
          </Label>
          <Label text="Model">
            <Select value={model} onChange={setModel} options={MODELS} />
          </Label>
          <p className="text-xs text-ink-3">The new agent receives the structured handoff and context pack; it does not inherit the previous conversation.</p>
        </>
      ),
    },
    spend: {
      title: 'Authorize additional expenditure',
      subtitle: `${usd(a.costUsd)} spent of ${usd(a.budgetUsd)} authorized`,
      confirm: `Authorize +${usd(amount)}`,
      variant: 'primary',
      disabled: !note.trim(),
      run: () => {
        authorizeSpend(projectId, a.id, amount, note.trim())
        return `Budget for ${a.id} raised to ${usd(a.budgetUsd + amount)}.`
      },
      body: (
        <>
          <Label text={`Additional amount: ${usd(amount)}`}>
            <input type="range" min={5} max={50} step={5} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full accent-[var(--color-accent)]" />
          </Label>
          <Consequence rows={[['New assignment limit', usd(a.budgetUsd + amount)], ['Counts against', 'Project budget']]} />
          <Label text="Justification (required)">
            <TextArea value={note} onChange={setNote} placeholder="What the extra spend buys" />
          </Label>
        </>
      ),
    },
    pause: {
      title: paused ? 'Resume execution' : 'Pause execution',
      subtitle: `${a.id} · ${a.title}`,
      confirm: paused ? 'Resume' : 'Pause at next checkpoint',
      variant: 'primary',
      run: () => {
        togglePauseAssignment(projectId, a.id, !paused)
        return paused ? `${a.id} resumed.` : `${a.id} paused. Work in progress is kept on its branch.`
      },
      body: (
        <p className="text-[13px] text-ink-2">
          {paused
            ? 'The agent resumes from its last checkpoint with the same context pack.'
            : 'The agent stops at its next safe checkpoint. No further tokens are consumed until you resume.'}
        </p>
      ),
    },
  }

  const c = mode ? configs[mode] : null

  return (
    <Drawer
      open={!!c}
      onClose={onClose}
      title={c?.title}
      subtitle={c?.subtitle}
      width="max-w-[480px]"
      footer={
        c && (
          <>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant={c.variant} disabled={c.disabled} onClick={() => onDone(c.run())}>
              {c.confirm}
            </Button>
          </>
        )
      }
    >
      <div className="space-y-4">{c?.body}</div>
    </Drawer>
  )
}

function Label({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-ink-2">{text}</span>
      {children}
    </label>
  )
}

function TextArea({ value, onChange, placeholder, rows = 3 }: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  return (
    <textarea
      value={value}
      rows={rows}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full resize-y rounded-md border border-line bg-surface px-3 py-2 text-[13px] outline-none placeholder:text-ink-3 focus:border-line-strong"
    />
  )
}

function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-full rounded-md border border-line bg-surface px-2 font-mono text-xs outline-none focus:border-line-strong">
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  )
}

function Consequence({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="divide-y divide-line rounded-md border border-line">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 px-3 py-2 text-xs">
          <dt className="text-ink-3">{k}</dt>
          <dd className="text-right">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

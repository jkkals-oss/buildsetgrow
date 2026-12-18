import React, { useMemo, useState } from 'react'
import { Check, FilePlus2, X } from 'lucide-react'

import { Table } from '../../shared/bsg/ui/Table'
import { Drawer } from '../../shared/bsg/ui/Drawer'
import { Button } from '../../shared/bsg/ui/Button'
import { StatusBadge, type Tone } from '../../shared/bsg/ui/Status'
import { ModeBadge } from '../../shared/bsg/ui/PolicyBadges'
import { shortDateTime } from '../../shared/bsg/format'
import {
  PROJECT_LABEL,
  decideException,
  requestException,
  useExceptions,
  usePolicies,
  type ExceptionStatus,
  type PolicyException,
} from '../../shared/bsg/data/policies'

const STATUS: Record<ExceptionStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Pending', tone: 'warn' },
  approved: { label: 'Approved', tone: 'ok' },
  rejected: { label: 'Rejected', tone: 'err' },
  expired: { label: 'Expired', tone: 'idle' },
}

const ORDER: Record<ExceptionStatus, number> = { pending: 0, approved: 1, rejected: 2, expired: 3 }

export function ExceptionsTab({ requesting, onRequestDone }: { requesting: boolean; onRequestDone: () => void }) {
  const exceptions = useExceptions()
  const policies = usePolicies()
  const [open, setOpen] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | ExceptionStatus>('all')

  const rows = useMemo(
    () => [...exceptions].filter((e) => filter === 'all' || e.status === filter).sort((a, b) => ORDER[a.status] - ORDER[b.status]),
    [exceptions, filter],
  )
  const current = exceptions.find((e) => e.id === open) ?? null

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex h-8 items-center rounded-md border border-line bg-surface p-0.5">
          {(['all', 'pending', 'approved', 'rejected', 'expired'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`h-full rounded px-2.5 text-xs capitalize transition-colors duration-150 ${filter === s ? 'bg-subtle font-medium text-ink' : 'text-ink-2 hover:text-ink'}`}
            >
              {s}
              {s === 'pending' && <span className="ml-1 tabular-nums text-warn">{exceptions.filter((e) => e.status === 'pending').length}</span>}
            </button>
          ))}
        </div>
        <p className="text-xs text-ink-2">Exceptions are scoped to one assignment, expire automatically, and are applied by the control — not by the agent.</p>
      </div>

      <Table
        rows={rows}
        rowKey={(e) => e.id}
        selectedKey={open}
        onRowClick={(e) => setOpen(e.id)}
        rowTone={(e) => (e.status === 'pending' ? 'warn' : undefined)}
        columns={[
          {
            key: 'id',
            header: 'Request',
            render: (e) => (
              <div className="min-w-[240px] max-w-[460px] py-0.5">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-2xs text-ink-3">{e.id}</span>
                  <span className="font-mono text-xs font-medium">{e.policyId}</span>
                  <span className="truncate text-xs text-ink-2">{policies.find((p) => p.id === e.policyId)?.name}</span>
                </div>
                <div className="mt-0.5 line-clamp-1 text-xs text-ink-2">{e.justification}</div>
              </div>
            ),
          },
          {
            key: 'where',
            header: 'Project · assignment',
            className: 'hidden md:table-cell',
            render: (e) => (
              <span className="whitespace-nowrap text-xs">
                {PROJECT_LABEL[e.projectId]} <span className="font-mono text-ink-3">· {e.assignmentId}</span>
              </span>
            ),
          },
          { key: 'dur', header: 'Duration', align: 'right', className: 'hidden sm:table-cell', render: (e) => <span className="tabular-nums">{fmtDuration(e.durationHours)}</span> },
          { key: 'auth', header: 'Authority', className: 'hidden lg:table-cell', render: (e) => <span className="whitespace-nowrap text-xs text-ink-2">{e.authority}</span> },
          { key: 'st', header: 'Status', render: (e) => <StatusBadge tone={STATUS[e.status].tone} label={STATUS[e.status].label} /> },
          { key: 'at', header: 'Requested', align: 'right', className: 'hidden xl:table-cell', render: (e) => <span className="whitespace-nowrap text-xs text-ink-3">{shortDateTime(e.requestedAt)}</span> },
        ]}
      />

      <ExceptionDrawer ex={current} onClose={() => setOpen(null)} />
      <RequestDrawer open={requesting} onClose={onRequestDone} />
    </div>
  )
}

function ExceptionDrawer({ ex, onClose }: { ex: PolicyException | null; onClose: () => void }) {
  const policies = usePolicies()
  const [note, setNote] = useState('')
  const policy = ex ? policies.find((p) => p.id === ex.policyId) : undefined
  const pending = ex?.status === 'pending'

  return (
    <Drawer
      open={!!ex}
      onClose={onClose}
      title={ex ? `${ex.id} · exception to ${ex.policyId}` : ''}
      subtitle={ex ? `${PROJECT_LABEL[ex.projectId]} · ${ex.assignmentId} · requested by ${ex.requestedBy}` : undefined}
      footer={
        pending && ex ? (
          <>
            <Button
              variant="danger"
              icon={X}
              onClick={() => {
                decideException(ex.id, 'rejected', note.trim())
                setNote('')
              }}
            >
              Reject
            </Button>
            <Button
              variant="approve"
              icon={Check}
              onClick={() => {
                decideException(ex.id, 'approved', note.trim())
                setNote('')
              }}
            >
              Approve for {fmtDuration(ex.durationHours)}
            </Button>
          </>
        ) : undefined
      }
    >
      {ex && policy && (
        <div className="space-y-6">
          <section className="rounded-lg border border-line px-3 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{policy.name}</span>
              <ModeBadge mode={policy.mode} />
            </div>
            <p className="mt-1 text-xs text-ink-2">Enforced by {policy.control} at {policy.stage.toLowerCase()}.</p>
          </section>

          <dl className="grid grid-cols-[9rem_minmax(0,1fr)] gap-x-3 gap-y-2">
            <dt className="text-xs text-ink-3">Status</dt>
            <dd><StatusBadge tone={STATUS[ex.status].tone} label={STATUS[ex.status].label} /></dd>
            <dt className="text-xs text-ink-3">Duration</dt>
            <dd>{fmtDuration(ex.durationHours)}, then the policy applies again</dd>
            <dt className="text-xs text-ink-3">Approving authority</dt>
            <dd>{ex.authority}</dd>
            <dt className="text-xs text-ink-3">Impact</dt>
            <dd>{ex.impact}</dd>
          </dl>

          <section>
            <div className="mb-1 text-2xs font-medium text-ink-3">Justification</div>
            <p className="text-ink">{ex.justification}</p>
          </section>

          <section>
            <div className="mb-2 text-2xs font-medium text-ink-3">Audit trail</div>
            <ol className="border-l border-line">
              {ex.trail.map((t, i) => (
                <li key={i} className="relative pb-3 pl-4 last:pb-0">
                  <span className="absolute -left-[3.5px] top-1.5 size-1.5 rounded-full bg-line-strong" />
                  <div className="text-2xs text-ink-3">
                    {shortDateTime(t.at)} · <span className="text-ink-2">{t.actor}</span>
                  </div>
                  <div className="text-[13px]">{t.text}</div>
                </li>
              ))}
            </ol>
          </section>

          {pending && (
            <label className="block">
              <span className="text-xs font-medium">Decision note</span>
              {ex.authority !== 'Operator' && (
                <span className="mt-0.5 block text-2xs text-ink-3">Normally decided by {ex.authority}. As operator you can decide on its behalf; this is recorded.</span>
              )}
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Optional — added to the audit trail"
                className="mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2 text-[13px] outline-none focus:border-line-strong"
              />
            </label>
          )}
        </div>
      )}
    </Drawer>
  )
}

function RequestDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const policies = usePolicies()
  const waivable = policies.filter((p) => !p.exceptionAuthority.startsWith('None'))
  const [policyId, setPolicyId] = useState('CTX-001')
  const [projectId, setProjectId] = useState('synq')
  const [assignmentId, setAssignmentId] = useState('fe-04')
  const [hours, setHours] = useState(24)
  const [justification, setJustification] = useState('')
  const policy = policies.find((p) => p.id === policyId)!
  const ok = justification.trim().length >= 20 && assignmentId.trim()

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Request policy exception"
      subtitle="Routed to the policy’s exception authority. Non-waivable policies cannot be excepted."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            icon={FilePlus2}
            disabled={!ok}
            onClick={() => {
              requestException({
                policyId,
                projectId,
                assignmentId: assignmentId.trim(),
                requestedBy: 'J. Morgan',
                justification: justification.trim(),
                durationHours: hours,
                authority: policy.exceptionAuthority,
              })
              setJustification('')
              onClose()
            }}
          >
            Submit request
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Policy">
          <select value={policyId} onChange={(e) => setPolicyId(e.target.value)} className={INPUT}>
            {waivable.map((p) => (
              <option key={p.id} value={p.id}>{p.id} · {p.name}</option>
            ))}
          </select>
          <span className="mt-1 block text-2xs text-ink-3">
            {policies.length - waivable.length} non-waivable policies are not listed. Decided by {policy.exceptionAuthority}.
          </span>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Affected project">
            <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className={INPUT}>
              {Object.entries(PROJECT_LABEL).map(([id, l]) => (
                <option key={id} value={id}>{l}</option>
              ))}
            </select>
          </Field>
          <Field label="Affected assignment">
            <input value={assignmentId} onChange={(e) => setAssignmentId(e.target.value)} className={`${INPUT} font-mono text-xs`} />
          </Field>
        </div>
        <Field label="Duration">
          <div className="grid grid-cols-4 gap-1.5">
            {[4, 24, 72, 168].map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHours(h)}
                className={`h-8 rounded-md border text-xs transition-colors duration-150 ${hours === h ? 'border-accent bg-accent-soft/50 font-medium' : 'border-line text-ink-2 hover:border-line-strong'}`}
              >
                {fmtDuration(h)}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Justification">
          <textarea
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            rows={5}
            placeholder="What the policy prevents, why this case differs, and what happens if the exception is refused."
            className="w-full rounded-md border border-line bg-surface px-3 py-2 text-[13px] outline-none focus:border-line-strong"
          />
        </Field>
      </div>
    </Drawer>
  )
}

const INPUT = 'h-8 w-full rounded-md border border-line bg-surface px-2 text-[13px] outline-none focus:border-line-strong'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium">{label}</span>
      {children}
    </label>
  )
}

function fmtDuration(h: number) {
  return h >= 48 ? `${Math.round(h / 24)} days` : `${h} h`
}

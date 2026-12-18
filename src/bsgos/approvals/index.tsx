import React, { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Boxes, Check, CircleDollarSign, CornerUpLeft, FileText, Rocket, Search, ShieldCheck, X, type LucideIcon } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { Button, PageHeader, SimulatedTag, StatusBadge, Table, Tabs, type Column } from '../shared/bsg/ui'
import { navigate, type Route } from '../shared/bsg/router'
import { useApp } from '../shared/bsg/store'
import { decide, useApprovals } from '../shared/bsg/approvals'
import {
  AUTONOMOUS,
  CATEGORIES,
  CATEGORY_LABEL,
  type Approval,
  type ApprovalCategory,
  type AutoDecision,
  type HistoryEntry,
  type Option,
} from '../shared/bsg/data/approvals'
import { duration, minutesSince, shortDateTime } from '../shared/bsg/format'

type Props = Partial<typeof args> & { route?: Route }

export default function ApprovalInbox(props: Props) {
  const { tab: initialTab } = { ...args, ...props }
  const [tab, setTab] = useState(initialTab)
  useEffect(() => setTab(initialTab), [initialTab])

  const pending = useApprovals((s) => s.pending)
  const history = useApprovals((s) => s.history)
  const projects = useApp((s) => s.projects)
  const [projectId, setProjectId] = useState<string>(props.route?.projectId ?? 'all')
  const [category, setCategory] = useState<ApprovalCategory | 'all'>('all')
  const [read, setRead] = useState<string[]>([])
  const unread = NOTIFICATIONS.filter((n) => !read.includes(n.id)).length

  const nameOf = (id: string) => projects.find((p) => p.id === id)?.name ?? id

  return (
    <AppShell>
      <PageHeader
        title="Inbox"
        description="Decisions that need you, and what happened while you were away. Everything else runs autonomously under default policy."
        actions={
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="h-8 rounded-md border border-line bg-surface px-2 text-[13px] text-ink outline-none focus:border-line-strong"
          >
            <option value="all">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        }
      >
        <Tabs
          value={tab}
          onChange={(t) => setTab(t as typeof tab)}
          items={[
            { id: 'pending', label: 'Needs your decision', count: pending.length, tone: pending.length ? 'warn' : undefined },
            { id: 'notifications', label: 'Notifications', count: unread || undefined },
            { id: 'autonomous', label: 'Decided autonomously', count: AUTONOMOUS.length },
            { id: 'history', label: 'History', count: history.length },
          ]}
        />
      </PageHeader>

      {tab === 'pending' && (
        <PendingView
          pending={pending.filter((a) => projectId === 'all' || a.projectId === projectId)}
          category={category}
          setCategory={setCategory}
          nameOf={nameOf}
        />
      )}
      {tab === 'notifications' && (
        <NotificationsView
          rows={NOTIFICATIONS.filter((n) => projectId === 'all' || n.projectId === projectId)}
          read={read}
          onRead={(id) => setRead((r) => (r.includes(id) ? r : [...r, id]))}
          onReadAll={() => setRead(NOTIFICATIONS.map((n) => n.id))}
          nameOf={nameOf}
        />
      )}
      {tab === 'autonomous' && <AutonomousView rows={AUTONOMOUS.filter((a) => projectId === 'all' || a.projectId === projectId)} nameOf={nameOf} />}
      {tab === 'history' && <HistoryView rows={history.filter((a) => projectId === 'all' || a.projectId === projectId)} nameOf={nameOf} />}
    </AppShell>
  )
}

export const args = {
  tab: 'pending' as 'pending' | 'notifications' | 'autonomous' | 'history',
}

export const argTypes = {
  tab: { control: 'radio', options: ['pending', 'notifications', 'autonomous', 'history'] },
}

/* ───────────── Notifications ───────────── */

type NoticeKind = 'package' | 'release' | 'spend' | 'qualification'

type Notice = { id: string; kind: NoticeKind; projectId: string; title: string; detail: string; at: string; to: Route }

const NOTICE_ICON: Record<NoticeKind, { icon: LucideIcon; className: string }> = {
  package: { icon: Boxes, className: 'bg-accent-soft text-accent-strong' },
  release: { icon: Rocket, className: 'bg-ok-soft text-ok' },
  spend: { icon: CircleDollarSign, className: 'bg-warn-soft text-warn' },
  qualification: { icon: ShieldCheck, className: 'bg-review-soft text-review' },
}

/** Simulated system notifications: informational, no action required. */
const NOTIFICATIONS: Notice[] = [
  {
    id: 'N-311',
    kind: 'package',
    projectId: 'barrelhopper',
    title: 'Two new reusable packages submitted for qualification',
    detail: 'Inventory Forecaster and Distributor Order Sync were extracted from BarrelHopper, packaged with their tests and contracts, and queued as Candidates.',
    at: '2025-06-12T10:52:00Z',
    to: { name: 'capabilities' },
  },
  {
    id: 'N-310',
    kind: 'spend',
    projectId: 'adaptihire',
    title: 'AdaptiHire passed 85% of its budget',
    detail: 'Warning threshold reached. The build continues; it hard-stops at 100% unless you approve an increase.',
    at: '2025-06-12T09:40:00Z',
    to: { name: 'project', projectId: 'adaptihire' },
  },
  {
    id: 'N-309',
    kind: 'qualification',
    projectId: 'synq',
    title: 'Synq passed 7 of 8 qualification suites',
    detail: 'AI intelligence quality is re-running after a corrective assignment. No action needed unless it fails twice.',
    at: '2025-06-12T08:15:00Z',
    to: { name: 'qualification', projectId: 'synq' },
  },
  {
    id: 'N-308',
    kind: 'release',
    projectId: 'barrelhopper',
    title: 'BarrelHopper v1.0.0 released to production',
    detail: 'Released under your authorization. Project moved to Closed with its qualification evidence.',
    at: '2025-06-11T17:05:00Z',
    to: { name: 'closed' },
  },
  {
    id: 'N-307',
    kind: 'package',
    projectId: 'thepmnow',
    title: 'Entity Resolution reused with an extension',
    detail: 'ThePMNow’s plan pinned Entity Resolution 1.4.1 and added a contact-alias rule, avoiding about 6 hours of new engineering.',
    at: '2025-06-11T14:20:00Z',
    to: { name: 'capability', capabilityId: 'entity-res' },
  },
]

function NotificationsView({
  rows,
  read,
  onRead,
  onReadAll,
  nameOf,
}: {
  rows: Notice[]
  read: string[]
  onRead: (id: string) => void
  onReadAll: () => void
  nameOf: (id: string) => string
}) {
  return (
    <div className="px-4 py-5 sm:px-6">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <p className="text-xs text-ink-2">For awareness only. Nothing here is waiting on you.</p>
        <SimulatedTag />
        <button type="button" onClick={onReadAll} className="ml-auto text-xs text-ink-2 hover:text-ink">
          Mark all as read
        </button>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-lg border border-line bg-surface px-5 py-10 text-center text-ink-2">No notifications for this project.</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
          {rows.map((n) => {
            const { icon: Icon, className } = NOTICE_ICON[n.kind]
            const unread = !read.includes(n.id)
            return (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => {
                    onRead(n.id)
                    navigate(n.to)
                  }}
                  className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors duration-150 hover:bg-subtle/70"
                >
                  <span className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md ${className}`}>
                    <Icon size={14} strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 text-2xs text-ink-3">
                      <span className="font-medium text-ink-2">{nameOf(n.projectId)}</span>
                      <span>·</span>
                      <span className="tabular-nums">{age(n.at)} ago</span>
                    </span>
                    <span className={`mt-0.5 block leading-snug ${unread ? 'font-medium text-ink' : 'text-ink-2'}`}>{n.title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-ink-2">{n.detail}</span>
                  </span>
                  {unread && <span className="mt-2 size-2 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/* ───────────── Pending ───────────── */

function PendingView({
  pending,
  category,
  setCategory,
  nameOf,
}: {
  pending: Approval[]
  category: ApprovalCategory | 'all'
  setCategory: (c: ApprovalCategory | 'all') => void
  nameOf: (id: string) => string
}) {
  const list = pending.filter((a) => category === 'all' || a.category === category)
  const [selectedId, setSelectedId] = useState<string | null>(list[0]?.id ?? null)
  const [flash, setFlash] = useState<string | null>(null)
  const selected = list.find((a) => a.id === selectedId) ?? list[0]

  const counts = useMemo(() => {
    const c: Partial<Record<ApprovalCategory, number>> = {}
    pending.forEach((a) => (c[a.category] = (c[a.category] ?? 0) + 1))
    return c
  }, [pending])

  const onDecided = (msg: string) => {
    const idx = list.findIndex((a) => a.id === selected?.id)
    const next = list[idx + 1] ?? list[idx - 1]
    setSelectedId(next?.id ?? null)
    setFlash(msg)
    window.setTimeout(() => setFlash(null), 3200)
  }

  return (
    <div className="flex flex-col gap-4 px-4 py-5 sm:px-6">
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <Chip on={category === 'all'} onClick={() => setCategory('all')} label="All" count={pending.length} />
        {CATEGORIES.map((c) => (
          <Chip key={c} on={category === c} onClick={() => setCategory(c)} label={CATEGORY_LABEL[c]} count={counts[c] ?? 0} />
        ))}
      </div>

      {flash && (
        <div role="status" className="flex items-center gap-2 rounded-md border border-ok/25 bg-ok-soft px-3 py-2 text-xs text-ok">
          <Check size={14} /> {flash}
        </div>
      )}

      {list.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface px-5 py-10 text-center">
          <p className="font-medium">Nothing waiting for you here.</p>
          <p className="mt-1 text-xs text-ink-2">Agents continue autonomously. New decisions will appear as they arise.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <ul className="flex flex-col divide-y divide-line self-start overflow-hidden rounded-lg border border-line bg-surface">
            {list.map((a) => {
              const on = a.id === selected?.id
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(a.id)}
                    className={`flex w-full flex-col gap-1 px-3.5 py-3 text-left transition-colors duration-150 ${on ? 'bg-accent-soft/60' : 'hover:bg-subtle/70'}`}
                  >
                    <div className="flex items-center gap-2 text-2xs text-ink-3">
                      <span className="font-medium text-ink-2">{nameOf(a.projectId)}</span>
                      <span>·</span>
                      <span className="truncate">{CATEGORY_LABEL[a.category]}</span>
                      <span className="ml-auto shrink-0 tabular-nums">{age(a.requestedAt)}</span>
                    </div>
                    <span className={`leading-snug ${on ? 'font-medium text-ink' : 'text-ink'}`}>{a.title}</span>
                    {a.blocks && (
                      <span className="flex items-center gap-1 text-2xs text-warn">
                        <AlertTriangle size={11} /> Blocking work
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>

          {selected && <ApprovalDetail key={selected.id} approval={selected} projectName={nameOf(selected.projectId)} onDecided={onDecided} />}
        </div>
      )}
    </div>
  )
}

function ApprovalDetail({ approval: a, projectName, onDecided }: { approval: Approval; projectName: string; onDecided: (msg: string) => void }) {
  const options = [a.recommended, ...a.alternatives]
  const [choice, setChoice] = useState(a.recommended.id)
  const [note, setNote] = useState('')
  const chosen = options.find((o) => o.id === choice) ?? a.recommended
  const isRecommended = chosen.id === a.recommended.id

  const act = (outcome: 'approved' | 'rejected' | 'revision') => {
    decide(a.id, outcome, outcome === 'approved' ? chosen.label : '—', note.trim() || undefined)
    const verb = outcome === 'approved' ? 'approved' : outcome === 'rejected' ? 'rejected' : 'returned for revision'
    onDecided(`${a.id} ${verb}. Recorded in history; ${projectName}'s Product Manager has been notified.`)
  }

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-surface">
      <div className="flex flex-col gap-5 px-5 py-5">
        <header>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-3">
            <button type="button" onClick={() => navigate({ name: 'project', projectId: a.projectId })} className="font-medium text-ink-2 hover:text-accent">
              {projectName}
            </button>
            <span>·</span>
            <span>{CATEGORY_LABEL[a.category]}</span>
            <span>·</span>
            <span className="font-mono">{a.id}</span>
          </div>
          <h2 className="mt-1.5 text-lg font-semibold leading-snug tracking-tight">{a.title}</h2>
          <p className="mt-2 max-w-3xl text-[13px] leading-relaxed text-ink-2">{a.context}</p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-3">
            <span>
              Requested by <span className="text-ink-2">{a.requestedBy}</span> · {shortDateTime(a.requestedAt)}
            </span>
            {a.blocks && (
              <span className="flex items-center gap-1 text-warn">
                <AlertTriangle size={12} /> Waiting: {a.blocks}
              </span>
            )}
          </div>
        </header>

        <section>
          <h3 className="mb-2 text-xs font-semibold text-ink-2">Options</h3>
          <div role="radiogroup" className="flex flex-col divide-y divide-line rounded-md border border-line">
            {options.map((o) => (
              <OptionRow key={o.id} option={o} recommended={o.id === a.recommended.id} on={o.id === choice} onPick={() => setChoice(o.id)} />
            ))}
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="mb-1.5 text-xs font-semibold text-ink-2">If approved</h3>
            <p className="text-[13px] leading-relaxed text-ink">{a.ifApprove}</p>
          </div>
          <div>
            <h3 className="mb-1.5 text-xs font-semibold text-ink-2">If rejected</h3>
            <p className="text-[13px] leading-relaxed text-ink">{a.ifReject}</p>
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-xs font-semibold text-ink-2">Supporting evidence</h3>
          <ul className="flex flex-col gap-1.5">
            {a.evidence.map((e) => (
              <li key={e.ref} className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
                <FileText size={12} className="shrink-0 translate-y-0.5 text-ink-3" />
                <span className="text-ink">{e.label}</span>
                <span className="truncate font-mono text-2xs text-ink-3">{e.ref}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="mt-auto flex flex-col gap-3 border-t border-line bg-canvas px-5 py-4">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note for the Product Manager (required for revision)"
          className="h-8 w-full rounded-md border border-line bg-surface px-2.5 text-[13px] outline-none placeholder:text-ink-3 focus:border-line-strong"
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto text-xs text-ink-2">
            Impact: <ImpactText option={chosen} />
          </span>
          <Button variant="danger" icon={X} onClick={() => act('rejected')}>
            Reject
          </Button>
          <Button icon={CornerUpLeft} disabled={!note.trim()} onClick={() => act('revision')}>
            Request revision
          </Button>
          <Button variant="approve" icon={Check} onClick={() => act('approved')}>
            {isRecommended ? 'Approve recommendation' : 'Approve alternative'}
          </Button>
        </div>
      </footer>
    </article>
  )
}

function OptionRow({ option: o, recommended, on, onPick }: { option: Option; recommended: boolean; on: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onPick}
      className={`flex w-full gap-3 px-3.5 py-3 text-left transition-colors duration-150 ${on ? 'bg-subtle/70' : 'hover:bg-subtle/40'}`}
    >
      <span className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border ${on ? 'border-accent' : 'border-line-strong'}`}>
        {on && <span className="size-2 rounded-full bg-accent" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium text-ink">{o.label}</span>
          {recommended && <span className="text-2xs font-medium text-accent-strong">Recommended</span>}
        </span>
        <span className="mt-0.5 block text-xs leading-relaxed text-ink-2">{o.detail}</span>
      </span>
      <span className="hidden shrink-0 flex-col items-end gap-0.5 text-2xs tabular-nums sm:flex">
        <ImpactText option={o} />
      </span>
    </button>
  )
}

function ImpactText({ option: o }: { option: Option }) {
  const cost = o.costUsd === 0 ? 'no cost change' : `${o.costUsd > 0 ? '+' : '−'}$${Math.abs(o.costUsd)}`
  const time = o.hours === 0 ? 'no delay' : `${o.hours > 0 ? '+' : '−'}${Math.abs(o.hours)} h`
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={o.costUsd > 0 ? 'text-ink' : o.costUsd < 0 ? 'text-ok' : 'text-ink-3'}>{cost}</span>
      <span className="text-ink-3">·</span>
      <span className={o.hours > 0 ? 'text-warn' : o.hours < 0 ? 'text-ok' : 'text-ink-3'}>{time}</span>
      <SimulatedTag />
    </span>
  )
}

function Chip({ on, onClick, label, count }: { on: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 text-xs transition-colors duration-150 ${
        on ? 'border-ink bg-ink text-white' : count ? 'border-line bg-surface text-ink hover:border-line-strong' : 'border-line bg-surface text-ink-3 hover:border-line-strong'
      }`}
    >
      {label}
      <span className={`tabular-nums ${on ? 'text-white/70' : 'text-ink-3'}`}>{count}</span>
    </button>
  )
}

/* ───────────── Autonomous ───────────── */

function AutonomousView({ rows, nameOf }: { rows: AutoDecision[]; nameOf: (id: string) => string }) {
  const columns: Column<AutoDecision>[] = [
    { key: 'at', header: 'When', width: 'w-24', render: (r) => <span className="whitespace-nowrap tabular-nums text-ink-2">{age(r.at)} ago</span> },
    { key: 'project', header: 'Project', width: 'w-28', render: (r) => <span className="font-medium">{nameOf(r.projectId)}</span> },
    { key: 'summary', header: 'Decision', render: (r) => <span className="text-ink">{r.summary}</span> },
    { key: 'actor', header: 'Decided by', className: 'hidden lg:table-cell', render: (r) => <span className="whitespace-nowrap text-ink-2">{r.actor}</span> },
    { key: 'policy', header: 'Under policy', className: 'hidden md:table-cell', render: (r) => <span className="whitespace-nowrap font-mono text-2xs text-ink-2">{r.policy}</span> },
  ]
  return (
    <div className="px-4 py-5 sm:px-6">
      <p className="mb-3 max-w-2xl text-xs text-ink-2">
        Routine decisions taken within the engineering standards and approval policy. Shown for awareness; no action needed. Any of these can be challenged with the project's Product Manager.
      </p>
      <Table columns={columns} rows={rows} rowKey={(r) => r.id} onRowClick={(r) => navigate({ name: 'manager', projectId: r.projectId })} />
    </div>
  )
}

/* ───────────── History ───────────── */

function HistoryView({ rows, nameOf }: { rows: HistoryEntry[]; nameOf: (id: string) => string }) {
  const [q, setQ] = useState('')
  const term = q.trim().toLowerCase()
  const filtered = term
    ? rows.filter((r) => `${r.id} ${r.title} ${nameOf(r.projectId)} ${r.choice} ${r.note ?? ''}`.toLowerCase().includes(term))
    : rows
  const columns: Column<HistoryEntry>[] = [
    { key: 'id', header: 'ID', width: 'w-24', render: (r) => <span className="font-mono text-2xs text-ink-2">{r.id}</span> },
    { key: 'project', header: 'Project', width: 'w-28', render: (r) => <span className="font-medium">{nameOf(r.projectId)}</span> },
    {
      key: 'title',
      header: 'Decision',
      render: (r) => (
        <div className="min-w-0">
          <div className="text-ink">{r.title}</div>
          <div className="text-2xs text-ink-3">{CATEGORY_LABEL[r.category]}</div>
        </div>
      ),
    },
    {
      key: 'outcome',
      header: 'Outcome',
      render: (r) =>
        r.outcome === 'approved' ? (
          <StatusBadge tone="ok" label="Approved" />
        ) : r.outcome === 'rejected' ? (
          <StatusBadge tone="err" label="Rejected" />
        ) : (
          <StatusBadge tone="review" label="Revision requested" />
        ),
    },
    {
      key: 'choice',
      header: 'Chosen / note',
      className: 'hidden lg:table-cell',
      render: (r) => <span className="text-xs text-ink-2">{r.note ? `“${r.note}”` : r.choice}</span>,
    },
    { key: 'at', header: 'Decided', className: 'hidden md:table-cell', render: (r) => <span className="whitespace-nowrap tabular-nums text-ink-2">{shortDateTime(r.decidedAt)}</span> },
  ]
  return (
    <div className="px-4 py-5 sm:px-6">
      <label className="mb-3 flex h-8 w-full max-w-sm items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-ink-3 focus-within:border-line-strong">
        <Search size={14} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search decisions"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-3"
        />
      </label>
      <Table columns={columns} rows={filtered} rowKey={(r) => `${r.id}-${r.decidedAt}`} empty="No decisions match." />
    </div>
  )
}

const age = (iso: string) => {
  const m = minutesSince(iso)
  return m < 60 ? `${Math.round(m)}m` : duration(m).replace(/ \d+m$/, '')
}

import React, { useMemo, useState } from 'react'
import { ArrowUpRight, Search } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { PageHeader } from '../shared/bsg/ui/PageHeader'
import { Metric } from '../shared/bsg/ui/Metric'
import { Table, type Column } from '../shared/bsg/ui/Table'
import { StatusBadge, SimulatedTag } from '../shared/bsg/ui/Status'
import { Button } from '../shared/bsg/ui/Button'
import { navigate, type Route } from '../shared/bsg/router'
import {
  CATEGORIES,
  CAP_STATUS_META,
  PROJECT_NAME,
  QUALIFICATION_META,
  useCapabilities,
  type Capability,
} from '../shared/bsg/data/capabilities'

type Props = Partial<typeof args> & { route?: Route }

export default function CapabilityLibrary(props: Props) {
  const { category: initialCategory, status: initialStatus } = { ...args, ...props }
  const caps = useCapabilities()
  const [q, setQ] = useState('')
  const [category, setCategory] = useState<string>(initialCategory)
  const [status, setStatus] = useState<string>(initialStatus)

  const counts = useMemo(() => {
    const m: Record<string, number> = {}
    caps.forEach((c) => (m[c.category] = (m[c.category] ?? 0) + 1))
    return m
  }, [caps])

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return caps
      .filter((c) => category === 'All' || c.category === category)
      .filter((c) => status === 'all' || c.status === status)
      .filter(
        (c) =>
          !term ||
          `${c.name} ${c.description} ${c.category} ${c.integrations.join(' ')} ${c.repo}`.toLowerCase().includes(term),
      )
      .sort((a, b) => order(a) - order(b))
  }, [caps, q, category, status])

  const approved = caps.filter((c) => c.status === 'approved')
  const awaiting = caps.filter((c) => c.status === 'candidate')
  const refs = caps.reduce((n, c) => n + c.agentRefs.length, 0)
  const hoursAvoided = approved.reduce((n, c) => n + c.effortAvoidedHours * c.projects.length, 0)

  const columns: Column<Capability>[] = [
    {
      key: 'name',
      header: 'Capability',
      render: (c) => (
        <div className="min-w-[220px] max-w-[360px] py-0.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                navigate({ name: 'capability', capabilityId: c.id })
              }}
              className={`text-left font-medium hover:text-accent-strong hover:underline ${c.status === 'deprecated' ? 'text-ink-3 line-through decoration-ink-3/50' : ''}`}
            >
              {c.name}
            </button>
            <span className="font-mono text-2xs text-ink-3">v{c.version}</span>
          </div>
          <div className="mt-0.5 truncate text-xs text-ink-2">{c.description}</div>
        </div>
      ),
    },
    { key: 'cat', header: 'Category', className: 'hidden xl:table-cell', render: (c) => <span className="whitespace-nowrap text-xs text-ink-2">{c.category}</span> },
    {
      key: 'source',
      header: 'Source',
      className: 'hidden lg:table-cell',
      render: (c) => (
        <div className="font-mono text-2xs leading-4 text-ink-2">
          <div className="whitespace-nowrap">{c.repo.replace('buildsetgrow/', '')}</div>
          <div className="text-ink-3">@{c.commit.slice(0, 7)}</div>
        </div>
      ),
    },
    {
      key: 'qual',
      header: 'Qualification',
      render: (c) => <StatusBadge tone={QUALIFICATION_META[c.qualification].tone} label={QUALIFICATION_META[c.qualification].label} />,
    },
    {
      key: 'status',
      header: 'Reuse',
      className: 'hidden md:table-cell',
      render: (c) => <StatusBadge tone={CAP_STATUS_META[c.status].tone} label={CAP_STATUS_META[c.status].label} />,
    },
    { key: 'sec', header: 'Security', className: 'hidden lg:table-cell', render: (c) => <span className="text-xs text-ink-2">{c.security}</span> },
    {
      key: 'projects',
      header: 'In use by',
      className: 'hidden md:table-cell',
      render: (c) =>
        c.projects.length ? (
          <span className="whitespace-nowrap text-xs text-ink-2">{c.projects.map((p) => PROJECT_NAME[p]).join(', ')}</span>
        ) : (
          <span className="text-xs text-ink-3">—</span>
        ),
    },
    {
      key: 'effort',
      header: 'Effort avoided',
      align: 'right',
      render: (c) => <span className="tabular-nums">{c.effortAvoidedHours ? `${c.effortAvoidedHours}h` : '—'}</span>,
    },
  ]

  return (
    <AppShell>
      <PageHeader
        title="Capability Library"
        description="Qualified, versioned components agents reference by exact version instead of rebuilding. Agents only see capabilities approved for reuse."
        actions={<Button icon={ArrowUpRight} onClick={() => navigate({ name: 'standards' })}>Reuse standards</Button>}
      />

      <div className="px-4 py-5 sm:px-6">
        <div className="grid grid-cols-2 gap-x-8 gap-y-4 border-b border-line pb-5 md:grid-cols-4">
          <Metric size="lg" label="Implementation hours avoided" value={`${hoursAvoided.toLocaleString()}h`} hint="Across active projects, at reuse estimate" simulated />
          <Metric label="Approved for reuse" value={approved.length} hint={`of ${caps.length} registered`} />
          <Metric label="Pinned agent references" value={refs} hint="Exact versions in active assignments" />
          <Metric
            label="Awaiting operator decision"
            value={awaiting.length}
            tone={awaiting.length ? 'warn' : undefined}
            hint="Candidates not yet approved"
            onClick={() => setStatus('candidate')}
          />
        </div>

        <div className="mt-5 flex flex-col gap-6 lg:flex-row">
          <nav aria-label="Categories" className="hidden w-60 shrink-0 lg:block">
            <div className="mb-2 px-2 text-2xs font-medium text-ink-3">Categories</div>
            <CategoryButton label="All capabilities" count={caps.length} on={category === 'All'} onClick={() => setCategory('All')} />
            {CATEGORIES.map((c) => (
              <CategoryButton key={c} label={c} count={counts[c] ?? 0} on={category === c} onClick={() => setCategory(c)} />
            ))}
          </nav>

          <div className="min-w-0 flex-1">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <label className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-ink-3 focus-within:border-line-strong sm:max-w-sm">
                <Search size={14} className="shrink-0" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search name, integration, repository…"
                  className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-3"
                />
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-8 rounded-md border border-line bg-surface px-2 text-[13px] lg:hidden"
              >
                <option value="All">All categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <div className="flex h-8 items-center rounded-md border border-line bg-surface p-0.5">
                {(['all', 'approved', 'candidate', 'deprecated'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatus(s)}
                    className={`h-full rounded px-2.5 text-xs capitalize transition-colors duration-150 ${
                      status === s ? 'bg-subtle font-medium text-ink' : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <span className="ml-auto text-xs text-ink-3">
                {rows.length} {rows.length === 1 ? 'capability' : 'capabilities'}
              </span>
            </div>

            <Table
              columns={columns}
              rows={rows}
              rowKey={(c) => c.id}
              renderExpanded={(c) => <QuickLook c={c} />}
              rowTone={(c) => (c.qualification === 'failed' ? 'err' : undefined)}
              empty="No capability matches. A project agent would build this one — consider registering it after qualification."
            />
            <p className="mt-3 flex items-center gap-1.5 text-2xs text-ink-3">
              <SimulatedTag /> Repositories, commits, usage and effort estimates are demonstration data.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  )
}

export const args = {
  category: 'All',
  status: 'all',
}

export const argTypes = {
  category: { control: 'select', options: ['All', 'Authentication and authorization', 'Semantic search', 'Workflow orchestration', 'Reporting'] },
  status: { control: 'radio', options: ['all', 'approved', 'candidate', 'deprecated'] },
}

const order = (c: Capability) => (c.status === 'candidate' ? 0 : c.status === 'approved' ? 1 : 2)

function CategoryButton({ label, count, on, onClick }: { label: string; count: number; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-7 w-full items-center justify-between gap-2 rounded-md px-2 text-left text-xs transition-colors duration-150 ${
        on ? 'bg-surface font-medium text-ink shadow-[0_0_0_1px_var(--color-line)]' : 'text-ink-2 hover:bg-hover hover:text-ink'
      }`}
    >
      <span className="truncate">{label}</span>
      <span className={`tabular-nums ${count ? 'text-ink-3' : 'text-ink-3/50'}`}>{count}</span>
    </button>
  )
}

function QuickLook({ c }: { c: Capability }) {
  return (
    <div className="grid gap-x-8 gap-y-4 text-xs md:grid-cols-2 xl:grid-cols-4">
      <Field label="Public interface">
        <ul className="space-y-1 font-mono text-2xs text-ink">
          {c.publicInterface.slice(0, 3).map((s) => (
            <li key={s} className="break-words">{s}</li>
          ))}
        </ul>
      </Field>
      <Field label="Dependencies">
        <div className="text-ink-2">{c.requires.length ? c.requires.join(', ') : 'None'}</div>
        {c.packages.length > 0 && <div className="mt-1 font-mono text-2xs text-ink-3">{c.packages.join(' · ')}</div>}
      </Field>
      <Field label="Configuration">
        <div className="text-ink-2">
          {c.config.filter((x) => x.required).length} required, {c.config.filter((x) => !x.required).length} optional
        </div>
        <div className="mt-1 font-mono text-2xs text-ink-3">{c.config.map((x) => x.key).join(' · ')}</div>
      </Field>
      <Field label="Known limitations">
        <ul className="space-y-1 text-ink-2">
          {c.limitations.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </Field>
      <div className="flex flex-wrap items-center gap-3 md:col-span-2 xl:col-span-4">
        <span className="text-ink-3">Integrations: <span className="text-ink-2">{c.integrations.join(', ')}</span></span>
        <Button size="sm" variant="secondary" className="ml-auto" iconRight={ArrowUpRight} onClick={() => navigate({ name: 'capability', capabilityId: c.id })}>
          Open capability
        </Button>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="mb-1 text-2xs font-medium text-ink-3">{label}</div>
      {children}
    </div>
  )
}

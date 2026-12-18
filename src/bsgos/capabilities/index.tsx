import React, { useMemo, useState } from 'react'
import { ArrowUpRight, Check, Search } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { PageHeader, SectionHeading } from '../shared/bsg/ui/PageHeader'
import { Metric } from '../shared/bsg/ui/Metric'
import { Table, type Column } from '../shared/bsg/ui/Table'
import { StatusBadge, SimulatedTag } from '../shared/bsg/ui/Status'
import { Button } from '../shared/bsg/ui/Button'
import { navigate, type Route } from '../shared/bsg/router'
import {
  CATEGORIES,
  LIFECYCLES,
  LIFECYCLE_META,
  PIPELINE,
  PROJECT_NAME,
  projectRoute,
  useCapabilities,
  type Capability,
} from '../shared/bsg/data/capabilities'

type Props = Partial<typeof args> & { route?: Route }

export default function ReusablePackages(props: Props) {
  const { category: initialCategory, lifecycle: initialLifecycle } = { ...args, ...props }
  const caps = useCapabilities()
  const [q, setQ] = useState('')
  const [category, setCategory] = useState<string>(initialCategory)
  const [lifecycle, setLifecycle] = useState<string>(initialLifecycle)

  const counts = useMemo(() => {
    const m: Record<string, number> = {}
    caps.forEach((c) => (m[c.category] = (m[c.category] ?? 0) + 1))
    return m
  }, [caps])

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return caps
      .filter((c) => category === 'All' || c.category === category)
      .filter((c) => lifecycle === 'all' || c.lifecycle === lifecycle)
      .filter(
        (c) =>
          !term ||
          `${c.name} ${c.description} ${c.category} ${c.useCases.join(' ')} ${c.integrations.join(' ')} ${PROJECT_NAME[c.origin] ?? ''}`
            .toLowerCase()
            .includes(term),
      )
      .sort((a, b) => ORDER[a.lifecycle] - ORDER[b.lifecycle] || b.projects.length - a.projects.length)
  }, [caps, q, category, lifecycle])

  const qualified = caps.filter((c) => c.lifecycle === 'qualified')
  const reuses = qualified.reduce((n, c) => n + c.projects.length, 0)
  const hoursAvoided = qualified.reduce((n, c) => n + c.effortAvoidedHours * c.projects.length, 0)
  const spendAvoided = qualified.reduce((n, c) => n + c.spendAvoidedUsd * c.projects.length, 0)
  const detected = caps.filter((c) => c.detection)

  const columns: Column<Capability>[] = [
    {
      key: 'name',
      header: 'Package',
      render: (c) => (
        <div className="min-w-[220px] max-w-[380px] py-0.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                navigate({ name: 'capability', capabilityId: c.id })
              }}
              className={`text-left font-medium hover:text-accent-strong hover:underline ${c.lifecycle === 'deprecated' ? 'text-ink-3 line-through decoration-ink-3/50' : ''}`}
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
      key: 'origin',
      header: 'Origin',
      className: 'hidden lg:table-cell',
      render: (c) => <span className="whitespace-nowrap text-xs text-ink-2">{PROJECT_NAME[c.origin] ?? c.origin}</span>,
    },
    {
      key: 'life',
      header: 'Lifecycle',
      render: (c) => <StatusBadge tone={LIFECYCLE_META[c.lifecycle].tone} label={LIFECYCLE_META[c.lifecycle].label} />,
    },
    {
      key: 'consumers',
      header: 'Consumed by',
      className: 'hidden md:table-cell',
      render: (c) =>
        c.projects.length ? (
          <span className="whitespace-nowrap text-xs text-ink-2">
            {c.projects.length} {c.projects.length === 1 ? 'project' : 'projects'}
          </span>
        ) : (
          <span className="text-xs text-ink-3">Not yet</span>
        ),
    },
    {
      key: 'effort',
      header: 'Saves per build',
      align: 'right',
      render: (c) => <span className="whitespace-nowrap tabular-nums">{c.effortAvoidedHours ? `~${c.effortAvoidedHours}h` : '—'}</span>,
    },
  ]

  return (
    <AppShell>
      <PageHeader
        title="Reusable Packages"
        description="Versioned software and AI capabilities extracted from past builds. Every new project's PRD and prototype is matched against this registry before its engineering plan is drawn up."
        actions={
          <Button icon={ArrowUpRight} onClick={() => navigate({ name: 'standards' })}>
            Reuse policy
          </Button>
        }
      />

      <div className="px-4 py-5 sm:px-6">
        <section className="flex flex-col gap-5 border-b border-line pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-ink-2">
              What we have accumulated <SimulatedTag />
            </div>
            <div className="mt-1.5 text-[32px] font-semibold leading-9 tracking-tight tabular-nums">
              {hoursAvoided.toLocaleString()} engineering hours not rebuilt
            </div>
            <p className="mt-1.5 max-w-xl text-[13px] text-ink-2">
              {qualified.length} qualified packages reused {reuses} times. Each new build starts from these instead of generating the same code again.
            </p>
          </div>
          <div className="grid shrink-0 grid-cols-2 gap-x-10 gap-y-4 sm:grid-cols-3">
            <Metric label="Agent spend avoided" value={`$${spendAvoided.toLocaleString()}`} hint="Estimate, all consuming builds" simulated />
            <Metric label="Qualified packages" value={qualified.length} hint={`of ${caps.length} registered`} onClick={() => setLifecycle('qualified')} />
            <Metric
              label="In the pipeline"
              value={caps.filter((c) => c.lifecycle === 'candidate' || c.lifecycle === 'under-qualification').length}
              hint="Candidates and under qualification"
              onClick={() => setLifecycle('under-qualification')}
            />
          </div>
        </section>

        <AutoDetected items={detected} />

        <div className="mt-8 flex flex-col gap-6 lg:flex-row">
          <nav aria-label="Categories" className="hidden w-60 shrink-0 lg:block">
            <div className="mb-2 px-2 text-2xs font-medium text-ink-3">Categories</div>
            <CategoryButton label="All packages" count={caps.length} on={category === 'All'} onClick={() => setCategory('All')} />
            {CATEGORIES.map((c) => (
              <CategoryButton key={c} label={c} count={counts[c] ?? 0} on={category === c} onClick={() => setCategory(c)} />
            ))}
          </nav>

          <div className="min-w-0 flex-1">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <label className="flex h-8 min-w-0 flex-1 basis-56 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-ink-3 focus-within:border-line-strong sm:max-w-sm">
                <Search size={14} className="shrink-0" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search purpose, use case, project…"
                  className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-3"
                />
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Category"
                className="h-8 min-w-0 rounded-md border border-line bg-surface px-2 text-[13px] lg:hidden"
              >
                <option value="All">All categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <div className="flex h-8 max-w-full items-center overflow-x-auto rounded-md border border-line bg-surface p-0.5">
                {(['all', ...LIFECYCLES] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setLifecycle(s)}
                    className={`h-full whitespace-nowrap rounded px-2.5 text-xs transition-colors duration-150 ${
                      lifecycle === s ? 'bg-subtle font-medium text-ink' : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {s === 'all' ? 'All' : LIFECYCLE_META[s].label}
                  </button>
                ))}
              </div>
              <span className="ml-auto text-xs text-ink-3">
                {rows.length} {rows.length === 1 ? 'package' : 'packages'}
              </span>
            </div>

            <Table
              columns={columns}
              rows={rows}
              rowKey={(c) => c.id}
              renderExpanded={(c) => <QuickLook c={c} />}
              rowTone={(c) => (c.qualification === 'failed' ? 'err' : undefined)}
              empty="No package matches. A new project needing this would build it, and the system would propose it here once that project closes."
            />
            <p className="mt-3 flex items-center gap-1.5 text-2xs text-ink-3">
              <SimulatedTag /> Packages, repositories, qualification runs, reuse counts and savings are demonstration data.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  )
}

export const args = {
  category: 'All',
  lifecycle: 'all',
}

export const argTypes = {
  category: { control: 'select', options: ['All', 'Specialized AI agents', 'Agent networks', 'Intelligence engines', 'Security and governance', 'Frontend and backend foundations'] },
  lifecycle: { control: 'radio', options: ['all', 'candidate', 'under-qualification', 'qualified', 'deprecated'] },
}

const ORDER: Record<Capability['lifecycle'], number> = { qualified: 0, 'under-qualification': 1, candidate: 2, deprecated: 3 }

function AutoDetected({ items }: { items: Capability[] }) {
  return (
    <section className="mt-6">
      <SectionHeading
        title="Auto-detected from completed projects"
        meta={
          <span className="inline-flex items-center gap-1.5">
            Found, packaged and submitted for qualification without operator action <SimulatedTag />
          </span>
        }
      />
      <ol className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
        {items.map((c) => {
          const at = PIPELINE.findIndex((p) => p.stage === c.detection!.stage)
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => navigate({ name: 'capability', capabilityId: c.id })}
                className="grid w-full gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-subtle/70 md:grid-cols-[minmax(0,1fr)_minmax(0,420px)] md:items-center md:gap-8"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-medium">{c.name}</span>
                    <span className="text-xs text-ink-3">
                      from {PROJECT_NAME[c.origin]} · {c.detection!.detectedAt} · {c.detection!.artifacts.length} artifacts
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-ink-2">{c.detection!.signal}</p>
                </div>
                <Stepper at={at} />
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function Stepper({ at }: { at: number }) {
  return (
    <ol className="grid grid-cols-4 gap-1" aria-label={`Stage: ${PIPELINE[at].label}`}>
      {PIPELINE.map((p, i) => {
        const done = i < at || (i === at && p.stage === 'qualified')
        const current = i === at
        return (
          <li key={p.stage} className="min-w-0">
            <div className={`h-1 rounded-full ${done ? 'bg-ok' : current ? 'bg-review' : 'bg-line'}`} />
            <div className={`mt-1.5 flex items-center gap-1 truncate text-2xs ${current ? 'font-medium text-ink' : done ? 'text-ink-2' : 'text-ink-3'}`}>
              {done && <Check size={10} className="shrink-0 text-ok" />}
              <span className="truncate">{p.label}</span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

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
      <Field label="Purpose and use cases">
        <p className="text-ink-2">{c.description}</p>
        <ul className="mt-1.5 space-y-0.5 text-ink">
          {c.useCases.map((u) => (
            <li key={u}>{u}</li>
          ))}
        </ul>
      </Field>
      <Field label="Interfaces">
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
      <Field label="Consuming projects">
        {c.projects.length ? (
          <div className="flex flex-wrap gap-x-2 text-ink-2">
            {c.projects.map((p) => (
              <button key={p} type="button" className="hover:text-ink hover:underline" onClick={() => navigate(projectRoute(p))}>
                {PROJECT_NAME[p]}
              </button>
            ))}
          </div>
        ) : (
          <div className="text-ink-3">None yet</div>
        )}
      </Field>
      <div className="flex flex-wrap items-center gap-3 md:col-span-2 xl:col-span-4">
        <span className="text-ink-3">
          Origin: <span className="text-ink-2">{PROJECT_NAME[c.origin]}</span> · Owner: <span className="text-ink-2">{c.owner}</span>
        </span>
        <Button size="sm" variant="secondary" className="ml-auto" iconRight={ArrowUpRight} onClick={() => navigate({ name: 'capability', capabilityId: c.id })}>
          Open package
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

import React, { useMemo, useState } from 'react'
import { Search } from 'lucide-react'

import { Table } from '../../shared/bsg/ui/Table'
import { ModeBadge, MandatoryLock, SeverityLabel } from '../../shared/bsg/ui/PolicyBadges'
import {
  CATEGORY_GROUPS,
  CATEGORY_LABEL,
  MODES,
  MODE_META,
  usePolicies,
  type CategoryId,
  type PolicyMode,
} from '../../shared/bsg/data/policies'

import { PolicyDrawer } from './PolicyDrawer'

export function RegistryTab({ initialPolicy }: { initialPolicy: string | null }) {
  const policies = usePolicies()
  const [q, setQ] = useState('')
  const [category, setCategory] = useState<'all' | CategoryId>('all')
  const [mode, setMode] = useState<'all' | PolicyMode>('all')
  const [mandatoryOnly, setMandatoryOnly] = useState(false)
  const [open, setOpen] = useState<string | null>(initialPolicy)

  const counts = useMemo(() => {
    const m: Partial<Record<CategoryId, number>> = {}
    policies.forEach((p) => (m[p.category] = (m[p.category] ?? 0) + 1))
    return m
  }, [policies])

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return policies.filter(
      (p) =>
        (category === 'all' || p.category === category) &&
        (mode === 'all' || p.mode === mode) &&
        (!mandatoryOnly || p.mandatory) &&
        (!term || `${p.id} ${p.name} ${p.description} ${p.control} ${p.roles.join(' ')}`.toLowerCase().includes(term)),
    )
  }, [policies, q, category, mode, mandatoryOnly])

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <nav aria-label="Policy categories" className="hidden w-60 shrink-0 lg:block">
        <CatButton label="All categories" count={policies.length} on={category === 'all'} onClick={() => setCategory('all')} />
        {CATEGORY_GROUPS.map((g) => (
          <div key={g.label} className="mt-3">
            <div className="mb-1 px-2 text-2xs font-medium text-ink-3">{g.label}</div>
            {g.ids.map((id) => (
              <CatButton key={id} label={CATEGORY_LABEL[id]} count={counts[id] ?? 0} on={category === id} onClick={() => setCategory(id)} />
            ))}
          </div>
        ))}
      </nav>

      <div className="min-w-0 flex-1">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <label className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-ink-3 focus-within:border-line-strong sm:max-w-xs">
            <Search size={14} className="shrink-0" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search ID, name, control, role…"
              className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-3"
            />
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryId | 'all')}
            className="h-8 rounded-md border border-line bg-surface px-2 text-[13px] lg:hidden"
          >
            <option value="all">All categories</option>
            {Object.entries(CATEGORY_LABEL).map(([id, l]) => (
              <option key={id} value={id}>{l}</option>
            ))}
          </select>
          <div className="flex h-8 items-center overflow-x-auto rounded-md border border-line bg-surface p-0.5">
            {(['all', ...MODES] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`h-full shrink-0 whitespace-nowrap rounded px-2.5 text-xs transition-colors duration-150 ${mode === m ? 'bg-subtle font-medium text-ink' : 'text-ink-2 hover:text-ink'}`}
              >
                {m === 'all' ? 'All modes' : MODE_META[m].label}
              </button>
            ))}
          </div>
          <label className="flex h-8 items-center gap-2 text-xs text-ink-2">
            <input type="checkbox" checked={mandatoryOnly} onChange={(e) => setMandatoryOnly(e.target.checked)} className="accent-[var(--color-accent)]" />
            Mandatory only
          </label>
          <span className="ml-auto text-xs text-ink-3">{rows.length} policies</span>
        </div>

        <Table
          rows={rows}
          rowKey={(p) => p.id}
          selectedKey={open}
          onRowClick={(p) => setOpen(p.id)}
          empty="No policy matches these filters."
          columns={[
            {
              key: 'id',
              header: 'Rule',
              render: (p) => (
                <div className="min-w-[240px] max-w-[440px] py-0.5">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-mono text-xs font-medium">{p.id}</span>
                    <span className="font-medium">{p.name}</span>
                    {p.mandatory && <MandatoryLock cls={p.mandatory} />}
                  </div>
                  <div className="mt-0.5 line-clamp-1 text-xs text-ink-2">{p.description}</div>
                </div>
              ),
            },
            { key: 'mode', header: 'Mode', render: (p) => <ModeBadge mode={p.mode} /> },
            { key: 'sev', header: 'Severity', className: 'hidden md:table-cell', render: (p) => <SeverityLabel severity={p.severity} /> },
            {
              key: 'ctl',
              header: 'Enforced by',
              className: 'hidden lg:table-cell',
              render: (p) => (
                <div className="max-w-[240px]">
                  <div className="truncate text-xs">{p.control}</div>
                  <div className="text-2xs text-ink-3">{p.stage}</div>
                </div>
              ),
            },
            { key: 'exc', header: 'Exception authority', className: 'hidden 2xl:table-cell', render: (p) => <span className="whitespace-nowrap text-xs text-ink-2">{p.exceptionAuthority}</span> },
            { key: 'ver', header: 'Ver.', align: 'right', render: (p) => <span className="font-mono text-xs text-ink-2">v{p.version}</span> },
          ]}
        />
      </div>

      <PolicyDrawer policyId={open} onClose={() => setOpen(null)} />
    </div>
  )
}

function CatButton({ label, count, on, onClick }: { label: string; count: number; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-7 w-full items-center justify-between gap-2 rounded-md px-2 text-left text-xs transition-colors duration-150 ${
        on ? 'bg-surface font-medium text-ink shadow-[0_0_0_1px_var(--color-line)]' : 'text-ink-2 hover:bg-hover hover:text-ink'
      }`}
    >
      <span className="truncate">{label}</span>
      <span className="tabular-nums text-ink-3">{count}</span>
    </button>
  )
}

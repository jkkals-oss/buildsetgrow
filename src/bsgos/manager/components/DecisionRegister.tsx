import React, { useMemo, useState } from 'react'
import { Search } from 'lucide-react'

import type { Project } from '../../shared/bsg/data/projects'
import { StatusBadge, Table } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'
import { useApp } from '../../shared/bsg/store'
import { shortDateTime } from '../../shared/bsg/format'
import { useEng } from '../../shared/bsg/engineering'

export function DecisionRegister({ project }: { project: Project }) {
  const all = useEng((s) => s.decisions)
  const projects = useApp((s) => s.projects)
  const [q, setQ] = useState('')
  const [scope, setScope] = useState<'project' | 'all'>('project')
  const [authority, setAuthority] = useState<'all' | 'human' | 'autonomous'>('all')
  const [category, setCategory] = useState('All')

  const pool = scope === 'project' ? all.filter((d) => d.projectId === project.id) : all
  const categories = useMemo(() => ['All', ...new Set(pool.map((d) => d.category))], [pool])
  const rows = pool.filter(
    (d) =>
      (authority === 'all' || d.authority === authority) &&
      (category === 'All' || d.category === category) &&
      (!q || `${d.id} ${d.title} ${d.summary} ${d.by} ${d.refs.join(' ')}`.toLowerCase().includes(q.toLowerCase())),
  )
  const name = (id: string) => projects.find((p) => p.id === id)?.name ?? id

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="relative flex-1 basis-64 sm:max-w-sm">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by decision, assignment id or who decided"
            className="h-8 w-full rounded-md border border-line bg-surface pl-8 pr-2 text-[13px] outline-none placeholder:text-ink-3 focus:border-line-strong"
          />
        </label>
        <Segmented<'project' | 'all'> value={scope} onChange={setScope} options={[['project', project.name], ['all', 'All projects']]} />
        <Segmented<'all' | 'human' | 'autonomous'> value={authority} onChange={setAuthority} options={[['all', 'Any authority'], ['human', 'Human'], ['autonomous', 'Autonomous']]} />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-8 rounded-md border border-line bg-surface px-2 text-xs outline-none focus:border-line-strong"
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span className="ml-auto text-xs text-ink-3">{rows.length} decisions</span>
      </div>
      <Table
        rows={rows}
        rowKey={(d) => d.id}
        empty="No decisions match these filters."
        renderExpanded={(d) => (
          <div className="grid gap-3 text-xs sm:grid-cols-3">
            <div>
              <div className="text-2xs text-ink-3">Rationale and evidence</div>
              <div className="mt-0.5 text-[13px]">{d.summary}</div>
            </div>
            <div>
              <div className="text-2xs text-ink-3">Affects</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {d.refs.length ? (
                  d.refs.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => navigate({ name: 'assignment', projectId: d.projectId, assignmentId: r })}
                      className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-2xs hover:border-line-strong"
                    >
                      {r}
                    </button>
                  ))
                ) : (
                  <span className="text-ink-3">Project-wide</span>
                )}
              </div>
            </div>
            <div>
              <div className="text-2xs text-ink-3">Status</div>
              <div className="mt-0.5">In force</div>
            </div>
          </div>
        )}
        columns={[
          { key: 'id', header: 'ID', render: (d) => <span className="font-mono text-2xs text-ink-3">{d.id}</span> },
          ...(scope === 'all' ? [{ key: 'p', header: 'Project', render: (d: (typeof rows)[number]) => <span className="text-xs">{name(d.projectId)}</span> }] : []),
          { key: 't', header: 'Decision', width: 'min-w-[260px]', render: (d) => <span className="font-medium">{d.title}</span> },
          { key: 'c', header: 'Category', render: (d) => <span className="text-xs text-ink-2">{d.category}</span> },
          { key: 'a', header: 'Authority', render: (d) => <StatusBadge tone={d.authority === 'human' ? 'accent' : 'idle'} label={d.authority === 'human' ? 'Human' : 'Autonomous'} /> },
          { key: 'b', header: 'Decided by', className: 'hidden md:table-cell', render: (d) => <span className="text-xs">{d.by}</span> },
          { key: 'w', header: 'When', className: 'hidden md:table-cell', render: (d) => <span className="whitespace-nowrap text-xs text-ink-3">{shortDateTime(d.at)}</span> },
        ]}
      />
    </div>
  )
}

function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="flex rounded-md border border-line bg-surface p-0.5">
      {options.map(([k, label]) => (
        <button
          key={k}
          type="button"
          onClick={() => onChange(k)}
          className={`h-6 whitespace-nowrap rounded px-2.5 text-xs transition-colors duration-150 ${value === k ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

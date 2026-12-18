import React from 'react'
import { ArrowRight } from 'lucide-react'

import { MATCH_META, type PackageMatch, type PlannedPackage, type ProjectContext } from '../../shared/bsg/data/commandCenter'
import { StatusBadge, Table, type Column } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'

export function PackagesSection({ ctx }: { ctx: ProjectContext }) {
  const rows = [...ctx.packages].sort((a, b) => ORDER.indexOf(a.match) - ORDER.indexOf(b.match))

  const columns: Column<PlannedPackage>[] = [
    {
      key: 'pkg',
      header: 'Package',
      width: 'min-w-[220px]',
      render: (p) => (
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="font-medium">{p.name}</span>
            {p.version && <span className="font-mono text-2xs text-ink-3">v{p.version}</span>}
          </div>
          {p.note && <div className="max-w-[340px] text-2xs text-ink-3">{p.note}</div>}
        </div>
      ),
    },
    { key: 'need', header: 'PRD need', className: 'hidden md:table-cell', render: (p) => <span className="text-xs text-ink-2">{p.need}</span> },
    {
      key: 'match',
      header: 'Match',
      render: (p) => (
        <span className="flex flex-wrap items-center gap-1.5">
          <StatusBadge tone={MATCH_META[p.match].tone} label={MATCH_META[p.match].short} />
          {p.candidate && <span className="whitespace-nowrap text-2xs text-ink-3">Package candidate</span>}
        </span>
      ),
    },
    {
      key: 'asg',
      header: 'Assignment',
      className: 'hidden lg:table-cell',
      render: (p) => <span className="font-mono text-2xs uppercase text-ink-2">{p.assignment ?? '—'}</span>,
    },
    {
      key: 'h',
      header: 'Hours',
      align: 'right',
      render: (p) => (
        <span className={`whitespace-nowrap tabular-nums ${p.match === 'new' ? 'text-ink' : 'text-ok'}`}>
          {p.match === 'new' ? p.hours : `−${p.hours}`}
        </span>
      ),
    },
    {
      key: 'go',
      header: '',
      width: 'w-6',
      align: 'right',
      render: (p) => (p.capabilityId ? <ArrowRight size={13} className="text-ink-3" /> : null),
    },
  ]

  if (!rows.length) return <p className="text-xs text-ink-3">The registry cross-reference has not run for this project yet.</p>

  return (
    <div>
      <p className="mb-3 text-xs text-ink-2">
        What already exists in the registry, what needed configuration or extension, and what is new engineering. Hours are estimates: avoided for reuse, required for new work.
      </p>
      <Table
        columns={columns}
        rows={rows}
        rowKey={(p) => p.name}
        onRowClick={(p) => p.capabilityId && navigate({ name: 'capability', capabilityId: p.capabilityId })}
      />
      <p className="mt-2 text-2xs text-ink-3">New engineering marked as a package candidate is packaged and submitted for qualification automatically when the project closes.</p>
    </div>
  )
}

const ORDER: PackageMatch[] = ['reuse', 'extend', 'new']

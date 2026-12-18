import React, { useMemo, useState } from 'react'
import { ExternalLink, RotateCcw, Search } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { Button, Drawer, Metric, PageHeader, ProgressBar, SimulatedTag, StatusBadge, Table, budgetTone, type Column } from '../shared/bsg/ui'
import type { Route } from '../shared/bsg/router'
import { usd } from '../shared/bsg/format'
import { CLOSED_PROJECTS, getClosedProject, useChangeRequests, type ClosedProject } from '../shared/bsg/data/closed'

import { ProjectRecord } from './components/ProjectRecord'
import { ReopenForm } from './components/ReopenForm'
import { longDate } from './components/format'

type Props = Partial<typeof args> & { route?: Route }

/** What has been built: the archive of completed projects, each one a drawer away. */
export default function Closed(props: Props) {
  const { state, openProject, drawerView, route } = { ...args, ...props }
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    route?.name === 'closed-project' && route.projectId ? route.projectId : openProject === 'none' ? null : openProject,
  )
  const [view, setView] = useState<'record' | 'reopen'>(drawerView === 'reopen' ? 'reopen' : 'record')
  const requests = useChangeRequests()

  const all = state === 'empty' ? [] : CLOSED_PROJECTS
  const rows = useMemo(() => filterProjects(all, query), [all, query])
  const selected = getClosedProject(selectedId)
  const totals = useMemo(() => summarise(all), [all])
  const activeCr = (id: string) => requests.filter((r) => r.projectId === id)

  const open = (p: ClosedProject) => {
    setSelectedId(p.id)
    setView('record')
  }
  const close = () => setSelectedId(null)

  const columns: Column<ClosedProject>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (p) => (
        <div className="flex min-w-0 items-center gap-2">
          <div className="min-w-0">
            <div className="truncate font-medium text-ink">{p.name}</div>
            <div className="truncate text-2xs text-ink-3">{p.domain}</div>
          </div>
          {activeCr(p.id).length > 0 && <StatusBadge tone="run" label={`${activeCr(p.id)[activeCr(p.id).length - 1].id} active`} />}
        </div>
      ),
    },
    { key: 'release', header: 'Release', width: 'w-20', render: (p) => <span className="font-mono text-xs text-ink-2">{p.release.version}</span> },
    { key: 'closed', header: 'Closed', width: 'w-28', className: 'hidden md:table-cell', render: (p) => <span className="whitespace-nowrap text-ink-2">{longDate(p.closedAt)}</span> },
    { key: 'duration', header: 'Build time', align: 'right', width: 'w-24', className: 'hidden sm:table-cell', render: (p) => <span className="tabular-nums">{Math.round(p.durationHours)}h</span> },
    {
      key: 'spend',
      header: (
        <span className="inline-flex items-center gap-1.5">
          Actual vs budget <SimulatedTag />
        </span>
      ),
      width: 'w-48',
      render: (p) => (
        <div className="flex flex-col gap-1">
          <span className="whitespace-nowrap tabular-nums">
            {usd(p.spentUsd, 2)} <span className="text-ink-3">of {usd(p.budgetUsd, 0)}</span>
          </span>
          <ProgressBar value={p.spentUsd / p.budgetUsd} tone={budgetTone(p.spentUsd, p.budgetUsd)} size="xs" className="max-w-36" />
        </div>
      ),
    },
    {
      key: 'packages',
      header: 'Packages',
      width: 'w-40',
      className: 'hidden lg:table-cell',
      render: (p) => (
        <span className="whitespace-nowrap tabular-nums text-ink-2">
          {p.consumed.length} reused · <span className="font-medium text-ok">{p.produced.length} new</span>
        </span>
      ),
    },
  ]

  return (
    <AppShell>
      <PageHeader
        title="Closed projects"
        description="Everything shipped, with its release evidence and the packages it left behind for the next build."
        actions={
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-3">
            <SimulatedTag /> Simulated records
          </span>
        }
      />

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
        {all.length > 0 && (
          <section className="grid grid-cols-2 gap-x-8 gap-y-5 border-b border-line pb-6 md:grid-cols-4">
            <Metric
              size="lg"
              label="Packages produced"
              value={totals.produced}
              hint={`${totals.qualified} qualified · ${totals.producedOther} in progress or retired`}
              tone="ok"
            />
            <Metric label="Projects shipped" value={all.length} hint={`Since ${longDate(totals.firstStart)}`} />
            <Metric label="Actual engineering spend" value={usd(totals.spent, 0)} hint={`Per build down ${totals.spendDrop}% since the first`} simulated />
            <Metric label="Build time" value={`${totals.firstHours}h → ${totals.lastHours}h`} hint="First build to latest" simulated />
          </section>
        )}

        <section className="flex flex-col gap-3">
          <label className="relative block w-full sm:max-w-sm">
            <span className="sr-only">Search closed projects</span>
            <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by product, release, repository or package"
              className="h-8 w-full rounded-md border border-line bg-surface pl-8 pr-3 text-[13px] text-ink placeholder:text-ink-3 outline-none transition-[border-color,box-shadow] duration-150 focus:border-accent focus:ring-2 focus:ring-accent-soft"
            />
          </label>

          <Table
            columns={columns}
            rows={rows}
            rowKey={(p) => p.id}
            onRowClick={open}
            selectedKey={selectedId}
            empty={all.length === 0 ? 'No completed projects yet. Projects appear here once their release is approved.' : `No closed project matches “${query}”.`}
          />
        </section>
      </div>

      <Drawer
        open={!!selected}
        onClose={close}
        width="max-w-[680px]"
        title={
          selected && (
            <span className="flex flex-wrap items-center gap-2">
              {view === 'reopen' ? `Reopen ${selected.name}` : selected.name}
              <span className="font-mono text-xs font-normal text-ink-3">{selected.release.version}</span>
            </span>
          )
        }
        subtitle={
          selected &&
          (view === 'reopen'
            ? 'A change request reopens the project within fixed scope, budget and time limits.'
            : `${selected.domain} · closed ${longDate(selected.closedAt)}`)
        }
        footer={
          selected &&
          view === 'record' && (
            <>
              <Button variant="ghost" icon={ExternalLink} onClick={() => undefined} title="Simulated deployment">
                Open live app
              </Button>
              <Button variant="primary" icon={RotateCcw} onClick={() => setView('reopen')}>
                Reopen with change request
              </Button>
            </>
          )
        }
      >
        {selected &&
          (view === 'reopen' ? (
            <ReopenForm project={selected} onCancel={() => setView('record')} onDone={() => setView('record')} />
          ) : (
            <ProjectRecord project={selected} changeRequests={activeCr(selected.id)} />
          ))}
      </Drawer>
    </AppShell>
  )
}

export const args = {
  state: 'default',
  openProject: 'none',
  drawerView: 'record',
}

export const argTypes = {
  state: { control: 'select', options: ['default', 'empty'] },
  openProject: { control: 'select', options: ['none', 'barrelhopper', 'quotecraft', 'fieldnote', 'claimpilot', 'ledgerloop', 'shiftwise'] },
  drawerView: { control: 'radio', options: ['record', 'reopen'] },
}

function filterProjects(list: ClosedProject[], q: string) {
  const needle = q.trim().toLowerCase()
  if (!needle) return list
  return list.filter((p) =>
    [p.name, p.domain, p.release.version, p.repo.slug, ...p.consumed.map((c) => c.name), ...p.produced.map((c) => c.name)]
      .join(' ')
      .toLowerCase()
      .includes(needle),
  )
}

function summarise(list: ClosedProject[]) {
  const chronological = [...list].sort((a, b) => a.closedAt.localeCompare(b.closedAt))
  const first = chronological[0]
  const last = chronological[chronological.length - 1]
  const produced = list.flatMap((p) => p.produced)
  const qualified = produced.filter((p) => p.state === 'qualified').length
  return {
    produced: produced.length,
    qualified,
    producedOther: produced.length - qualified,
    spent: list.reduce((s, p) => s + p.spentUsd, 0),
    spendDrop: first && last ? Math.round((1 - last.spentUsd / first.spentUsd) * 100) : 0,
    firstHours: first ? Math.round(first.durationHours) : 0,
    lastHours: last ? Math.round(last.durationHours) : 0,
    firstStart: first?.startedAt ?? '2025-01-01T00:00:00Z',
  }
}

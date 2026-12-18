import React, { useMemo, useState } from 'react'
import { ArrowRight, Check, ChevronRight, CircleSlash, GitBranch, GitCommit, ShieldCheck } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { PageHeader, SectionHeading } from '../shared/bsg/ui/PageHeader'
import { Button } from '../shared/bsg/ui/Button'
import { Drawer } from '../shared/bsg/ui/Drawer'
import { Table } from '../shared/bsg/ui/Table'
import { StatusBadge, SimulatedTag } from '../shared/bsg/ui/Status'
import { navigate, type Route } from '../shared/bsg/router'
import { useStore } from '../shared/bsg/store'
import {
  LIFECYCLE_META,
  PIPELINE,
  PROJECT_NAME,
  QUALIFICATION_META,
  capabilityStore,
  projectRoute,
  updateCapability,
  useCapabilities,
  type Capability,
} from '../shared/bsg/data/capabilities'

type Props = Partial<typeof args> & { route?: Route }

export default function PackageDetail(props: Props) {
  const { capabilityId: argId } = { ...args, ...props }
  const id = props.route?.capabilityId ?? argId
  const caps = useCapabilities()
  const cap = caps.find((c) => c.id === id) ?? caps[0]
  const allLog = useStore(capabilityStore, (s) => s.log)
  const log = allLog.filter((l) => l.capabilityId === cap.id)
  const [drawer, setDrawer] = useState<null | 'promote' | 'deprecate'>(null)

  const requiredBy = useMemo(() => caps.filter((c) => c.requires.includes(cap.id)), [caps, cap.id])
  const requires = cap.requires.map((r) => caps.find((c) => c.id === r)).filter(Boolean) as Capability[]
  const successor = cap.successorId ? caps.find((c) => c.id === cap.successorId) : undefined
  const promote = PROMOTE[cap.lifecycle]
  const blocked = cap.qualification === 'failed' && cap.lifecycle === 'under-qualification'

  return (
    <AppShell>
      <PageHeader
        crumbs={[{ label: 'Reusable Packages', to: { name: 'capabilities' } }, { label: cap.category }]}
        title={
          <span className="flex flex-wrap items-baseline gap-x-2.5">
            {cap.name}
            <span className="font-mono text-sm font-normal text-ink-3">v{cap.version}</span>
          </span>
        }
        description={cap.description}
        actions={
          <>
            {cap.lifecycle !== 'deprecated' && (
              <Button variant="danger" icon={CircleSlash} onClick={() => setDrawer('deprecate')}>
                Deprecate
              </Button>
            )}
            {promote && (
              <Button variant="approve" icon={Check} disabled={blocked} onClick={() => setDrawer('promote')}>
                {promote.action}
              </Button>
            )}
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pb-4">
          <StatusBadge tone={LIFECYCLE_META[cap.lifecycle].tone} label={LIFECYCLE_META[cap.lifecycle].label} />
          <span className="text-xs text-ink-3">
            Extracted from{' '}
            <button type="button" className="text-ink-2 hover:text-ink hover:underline" onClick={() => navigate(projectRoute(cap.origin))}>
              {PROJECT_NAME[cap.origin] ?? cap.origin}
            </button>
          </span>
          {successor && (
            <button
              type="button"
              onClick={() => navigate({ name: 'capability', capabilityId: successor.id })}
              className="inline-flex items-center gap-1 text-xs text-ink-2 hover:text-ink"
            >
              Superseded by <span className="font-medium text-ink">{successor.name}</span> <ArrowRight size={12} />
            </button>
          )}
          {log[0] && <span className="text-xs text-ink-3">· {log[0].action} {log[0].at.toLowerCase()}</span>}
        </div>
      </PageHeader>

      <div className="flex flex-col gap-8 px-4 py-6 sm:px-6 xl:flex-row">
        <div className="min-w-0 flex-1 space-y-9">
          {cap.detection && <Pipeline cap={cap} />}
          <Purpose cap={cap} />
          <Interfaces cap={cap} />
          <Consumers cap={cap} />
          <EvidenceSection cap={cap} />
          <Dependencies cap={cap} requires={requires} requiredBy={requiredBy} />
          <Versions cap={cap} />
          <div className="border-t border-line">
            <Disclosure title="Configuration" meta={`${cap.config.length} keys`}>
              <Configuration cap={cap} />
            </Disclosure>
            <Disclosure title="Usage" meta="Import at the pinned version">
              <pre className="overflow-x-auto rounded-lg bg-ink px-4 py-3 font-mono text-xs leading-6 text-[#f2efea]">{cap.usage}</pre>
            </Disclosure>
            {cap.architecture.length > 0 && (
              <Disclosure title="Architecture" meta="Components in request order">
                <ol className="space-y-1.5">
                  {cap.architecture.map((a, i) => (
                    <li key={a.name} className="flex gap-3">
                      <span className="w-4 shrink-0 text-right font-mono text-xs text-ink-3">{i + 1}</span>
                      <span>
                        <span className="font-medium">{a.name}</span> <span className="text-ink-2">— {a.role}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </Disclosure>
            )}
          </div>
        </div>
        <Facts cap={cap} />
      </div>

      <PromoteDrawer open={drawer === 'promote'} cap={cap} onClose={() => setDrawer(null)} />
      <DeprecateDrawer open={drawer === 'deprecate'} cap={cap} caps={caps} onClose={() => setDrawer(null)} />
    </AppShell>
  )
}

export const args = {
  capabilityId: 'auth-rbac',
}

export const argTypes = {
  capabilityId: { control: 'select', options: ['auth-rbac', 'taste-profile', 'menu-ingest', 'entity-res', 'reporting', 'auth-legacy'] },
}

const PROMOTE: Record<Capability['lifecycle'], { action: string; to: Capability['lifecycle'] } | null> = {
  candidate: { action: 'Submit for qualification', to: 'under-qualification' },
  'under-qualification': { action: 'Promote to qualified', to: 'qualified' },
  qualified: null,
  deprecated: null,
}

// ── Sections ──────────────────────────────────────────────────────────────────

function Pipeline({ cap }: { cap: Capability }) {
  const d = cap.detection!
  const at = PIPELINE.findIndex((p) => p.stage === d.stage)
  return (
    <section>
      <SectionHeading
        title="How this package was found"
        meta={
          <span className="inline-flex items-center gap-1.5">
            Detected {d.detectedAt} after {PROJECT_NAME[cap.origin]} closed <SimulatedTag />
          </span>
        }
      />
      <ol className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4">
        {PIPELINE.map((p, i) => {
          const done = i < at || (i === at && p.stage === 'qualified')
          const current = i === at
          return (
            <li key={p.stage} className="min-w-0">
              <div className={`h-1 rounded-full ${done ? 'bg-ok' : current ? 'bg-review' : 'bg-line'}`} />
              <div className={`mt-2 flex items-center gap-1 text-xs ${current ? 'font-medium text-ink' : done ? 'text-ink-2' : 'text-ink-3'}`}>
                {done && <Check size={12} className="text-ok" />}
                {p.label}
              </div>
              <div className="mt-0.5 text-2xs text-ink-3">{STAGE_NOTE[p.stage]}</div>
            </li>
          )
        })}
      </ol>
      <div className="mt-4 grid gap-4 text-xs md:grid-cols-2">
        <div>
          <div className="mb-1 text-2xs font-medium text-ink-3">Detector signal</div>
          <p className="text-ink-2">{d.signal}</p>
        </div>
        <div>
          <div className="mb-1 text-2xs font-medium text-ink-3">Packaged artifacts</div>
          <ul className="space-y-0.5 font-mono text-2xs text-ink">
            {d.artifacts.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

const STAGE_NOTE: Record<string, string> = {
  detected: 'Reusable boundary found in the closed codebase',
  packaged: 'Source, contracts, tests and docs extracted',
  'under-qualification': 'Independent suites run on the package alone',
  qualified: 'Offered to every new project plan',
}

function Purpose({ cap }: { cap: Capability }) {
  return (
    <section>
      <SectionHeading title="Purpose and use cases" />
      <p className="max-w-2xl text-ink-2">{cap.description}</p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {cap.useCases.map((u) => (
          <li key={u} className="rounded border border-line bg-surface px-2 py-0.5 text-xs">
            {u}
          </li>
        ))}
      </ul>
      {cap.limitations.length > 0 && (
        <div className="mt-4 max-w-2xl">
          <div className="mb-1 text-2xs font-medium text-ink-3">Known limitations</div>
          <ul className="space-y-1 text-xs text-ink-2">
            {cap.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function Interfaces({ cap }: { cap: Capability }) {
  return (
    <section>
      <SectionHeading title="Interfaces" meta="Stable contract consuming projects code against" />
      <pre className="overflow-x-auto rounded-lg border border-line bg-surface px-4 py-3 font-mono text-xs leading-6 text-ink">
        {cap.publicInterface.join('\n')}
      </pre>
    </section>
  )
}

function Consumers({ cap }: { cap: Capability }) {
  const rows = cap.projects.map((p) => {
    const ref = cap.agentRefs.find((r) => r.projectId === p)
    return { projectId: p, version: ref?.version ?? cap.version, assignment: ref?.assignment }
  })
  return (
    <section>
      <SectionHeading title="Consuming projects" meta={`${rows.length} pinned`} />
      <Table
        rows={rows}
        rowKey={(r) => r.projectId}
        onRowClick={(r) => navigate(projectRoute(r.projectId))}
        empty={cap.lifecycle === 'qualified' ? 'Qualified but not consumed yet. New plans will be offered it.' : 'Not offered to projects until qualified.'}
        columns={[
          { key: 'p', header: 'Project', render: (r) => <span className="font-medium">{PROJECT_NAME[r.projectId] ?? r.projectId}</span> },
          { key: 'a', header: 'Pinned in', className: 'hidden md:table-cell', render: (r) => <span className="text-ink-2">{r.assignment ?? 'Project manifest'}</span> },
          {
            key: 'v',
            header: 'Version',
            align: 'right',
            render: (r) => (
              <span className={`font-mono text-xs ${r.version === cap.version ? 'text-ink' : 'text-warn'}`}>
                @{r.version}
                {r.version !== cap.version && <span className="ml-1.5 font-sans text-2xs">behind</span>}
              </span>
            ),
          },
        ]}
      />
    </section>
  )
}

function EvidenceSection({ cap }: { cap: Capability }) {
  return (
    <section>
      <SectionHeading
        title="Qualification evidence"
        meta={
          <span className="inline-flex items-center gap-1.5">
            Independent runs against the package alone <SimulatedTag />
          </span>
        }
      />
      <Table
        rows={cap.evidence}
        rowKey={(e) => `${e.run}-${e.version}`}
        rowTone={(e) => (e.passed < e.total - 3 ? 'err' : undefined)}
        empty="No qualification run yet. Submitting for qualification queues the package's suites."
        columns={[
          { key: 'r', header: 'Run', render: (e) => <span className="font-mono text-xs">{e.run}</span> },
          { key: 's', header: 'Suite', render: (e) => <span className="whitespace-nowrap">{e.suite}</span> },
          { key: 'v', header: 'Version', className: 'hidden sm:table-cell', render: (e) => <span className="font-mono text-xs text-ink-2">v{e.version}</span> },
          { key: 'd', header: 'Date', className: 'hidden md:table-cell', render: (e) => <span className="text-xs text-ink-2">{e.date}</span> },
          {
            key: 'p',
            header: 'Result',
            align: 'right',
            render: (e) => (
              <span className={`whitespace-nowrap tabular-nums ${e.passed === e.total ? 'text-ok' : e.passed >= e.total - 3 ? 'text-warn' : 'text-err'}`}>
                {e.passed}/{e.total} passed
              </span>
            ),
          },
        ]}
      />
    </section>
  )
}

function Dependencies({ cap, requires, requiredBy }: { cap: Capability; requires: Capability[]; requiredBy: Capability[] }) {
  const Node = ({ c }: { c: Capability }) => (
    <li>
      <button
        type="button"
        onClick={() => navigate({ name: 'capability', capabilityId: c.id })}
        className="flex w-full items-center justify-between gap-2 py-1.5 text-left hover:text-accent-strong"
      >
        <span className="min-w-0 truncate text-[13px]">{c.name}</span>
        <span className="shrink-0 font-mono text-2xs text-ink-3">v{c.version}</span>
      </button>
    </li>
  )
  return (
    <section>
      <SectionHeading title="Dependencies" />
      <div className="grid gap-6 md:grid-cols-3">
        <div className="min-w-0">
          <div className="mb-1 text-2xs font-medium text-ink-3">Requires</div>
          {requires.length ? <ul className="divide-y divide-line border-y border-line">{requires.map((c) => <Node key={c.id} c={c} />)}</ul> : <div className="text-xs text-ink-3">No other packages</div>}
        </div>
        <div className="min-w-0">
          <div className="mb-1 text-2xs font-medium text-ink-3">Required by</div>
          {requiredBy.length ? <ul className="divide-y divide-line border-y border-line">{requiredBy.map((c) => <Node key={c.id} c={c} />)}</ul> : <div className="text-xs text-ink-3">No other packages</div>}
        </div>
        <div className="min-w-0">
          <div className="mb-1 text-2xs font-medium text-ink-3">Third-party and services</div>
          <div className="font-mono text-xs text-ink-2">{cap.packages.length ? cap.packages.join(' · ') : 'None'}</div>
          <div className="mt-1 text-xs text-ink-2">{cap.integrations.join(', ')}</div>
        </div>
      </div>
    </section>
  )
}

function Versions({ cap }: { cap: Capability }) {
  return (
    <section>
      <SectionHeading title="Versions" meta={`${cap.versions.length} released`} />
      <ol className="max-w-3xl border-l border-line">
        {cap.versions.map((v, i) => (
          <li key={v.version} className="relative pb-4 pl-5 last:pb-0">
            <span className={`absolute -left-[5px] top-1.5 size-2.5 rounded-full border-2 border-canvas ${i === 0 ? 'bg-accent' : 'bg-line-strong'}`} />
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-[13px] font-medium">v{v.version}</span>
              <span className="font-mono text-2xs text-ink-3">{v.commit.slice(0, 7)}</span>
              <span className="text-xs text-ink-3">{v.date}</span>
              <StatusBadge tone={QUALIFICATION_META[v.qualification].tone} label={QUALIFICATION_META[v.qualification].label} />
            </div>
            <p className="mt-1 text-ink-2">{v.note}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Configuration({ cap }: { cap: Capability }) {
  if (!cap.config.length) return <p className="text-xs text-ink-3">No configuration. Works with project defaults.</p>
  return (
    <Table
      rows={cap.config}
      rowKey={(c) => c.key}
      columns={[
        { key: 'k', header: 'Key', render: (c) => <span className="font-mono text-xs font-medium">{c.key}</span> },
        { key: 'r', header: 'Required', render: (c) => (c.required ? <span className="text-xs font-medium">Required</span> : <span className="text-xs text-ink-3">Optional</span>) },
        { key: 'd', header: 'Default', className: 'hidden sm:table-cell', render: (c) => <span className="font-mono text-2xs text-ink-2">{c.default ?? '—'}</span> },
        { key: 'x', header: 'Description', render: (c) => <span className="text-ink-2">{c.description}</span> },
      ]}
    />
  )
}

function Disclosure({ title, meta, children }: { title: string; meta?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-line">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2 py-3 text-left">
        <ChevronRight size={14} className={`text-ink-3 transition-transform duration-150 ease-out ${open ? 'rotate-90' : ''}`} />
        <span className="text-sm font-semibold">{title}</span>
        {meta && <span className="text-xs text-ink-3">{meta}</span>}
      </button>
      {open && <div className="pb-4 pl-6">{children}</div>}
    </div>
  )
}

function Facts({ cap }: { cap: Capability }) {
  const row = (label: string, value: React.ReactNode) => (
    <div className="flex items-baseline justify-between gap-4 border-b border-line py-2 last:border-b-0">
      <dt className="shrink-0 text-xs text-ink-3">{label}</dt>
      <dd className="min-w-0 text-right text-[13px]">{value}</dd>
    </div>
  )
  const reuses = cap.projects.length
  return (
    <aside className="w-full shrink-0 space-y-4 xl:w-72">
      <div className="rounded-lg border border-line bg-surface px-4 py-3">
        <div className="flex items-center gap-1.5 text-xs text-ink-2">
          Saved per build that reuses it <SimulatedTag />
        </div>
        <div className="mt-1 text-[28px] font-semibold leading-8 tracking-tight tabular-nums">~{cap.effortAvoidedHours}h</div>
        <div className="mt-0.5 text-xs text-ink-2">≈ ${cap.spendAvoidedUsd} agent spend</div>
        {reuses > 0 && (
          <div className="mt-3 border-t border-line pt-2 text-xs text-ink-2">
            {cap.effortAvoidedHours * reuses}h · ${cap.spendAvoidedUsd * reuses} across {reuses} {reuses === 1 ? 'build' : 'builds'} so far
          </div>
        )}
      </div>
      <dl className="rounded-lg border border-line bg-surface px-4 py-1">
        {row(
          'Origin',
          <button type="button" className="hover:underline" onClick={() => navigate(projectRoute(cap.origin))}>
            {PROJECT_NAME[cap.origin] ?? cap.origin}
          </button>,
        )}
        {row('Source', <span className="flex items-center justify-end gap-1 font-mono text-xs"><GitBranch size={12} className="text-ink-3" />{cap.repo.replace('buildsetgrow/', '')}</span>)}
        {row('Commit', <span className="flex items-center justify-end gap-1 font-mono text-xs"><GitCommit size={12} className="text-ink-3" />{cap.commit}</span>)}
        {row('Security', cap.security)}
        {row('Owner', cap.owner)}
      </dl>
    </aside>
  )
}

// ── Actions ───────────────────────────────────────────────────────────────────

function PromoteDrawer({ open, cap, onClose }: { open: boolean; cap: Capability; onClose: () => void }) {
  const [ack, setAck] = useState(false)
  const step = PROMOTE[cap.lifecycle]
  if (!step) return null
  const toQualified = step.to === 'qualified'
  const conditional = cap.qualification === 'conditional'
  const confirm = () => {
    updateCapability(
      cap.id,
      toQualified
        ? { lifecycle: 'qualified', status: 'approved', detection: cap.detection && { ...cap.detection, stage: 'qualified' } }
        : { lifecycle: 'under-qualification', qualification: 'pending', detection: cap.detection && { ...cap.detection, stage: 'under-qualification' } },
      toQualified ? `Promoted v${cap.version} to qualified` : `Submitted v${cap.version} for qualification`,
    )
    onClose()
  }
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={toQualified ? `Promote ${cap.name} v${cap.version} to qualified` : `Submit ${cap.name} v${cap.version} for qualification`}
      subtitle={
        toQualified
          ? 'Qualified packages are offered to every new project when its PRD and prototype are cross-referenced against the registry.'
          : 'The Independent Qualification Engineer runs contract, security and regression suites on the package alone.'
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="approve" icon={toQualified ? ShieldCheck : Check} disabled={toQualified && conditional && !ack} onClick={confirm}>
            {step.action}
          </Button>
        </>
      }
    >
      <dl className="space-y-3">
        <Line label="Latest qualification" value={<StatusBadge tone={QUALIFICATION_META[cap.qualification].tone} label={QUALIFICATION_META[cap.qualification].label} />} />
        <Line label="Commit" value={<span className="font-mono text-xs">{cap.commit}</span>} />
        <Line label="Security classification" value={cap.security} />
        <Line label="Saved per reusing build" value={`~${cap.effortAvoidedHours}h (estimate)`} />
      </dl>
      {cap.limitations.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <div className="mb-2 text-2xs font-medium text-ink-3">Limitations attached to every project that pins it</div>
          <ul className="space-y-1.5 text-ink-2">
            {cap.limitations.map((l) => <li key={l}>{l}</li>)}
          </ul>
        </div>
      )}
      {toQualified && conditional && (
        <label className="mt-5 flex items-start gap-2 rounded-md bg-warn-soft px-3 py-2.5 text-xs text-ink">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 accent-[var(--color-accent)]" />
          This version passed with conditions. I accept reuse with the limitations above.
        </label>
      )}
    </Drawer>
  )
}

function DeprecateDrawer({ open, cap, caps, onClose }: { open: boolean; cap: Capability; caps: Capability[]; onClose: () => void }) {
  const [reason, setReason] = useState('')
  const alternatives = caps.filter((c) => c.id !== cap.id && c.category === cap.category && c.lifecycle === 'qualified')
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Deprecate ${cap.name}`}
      subtitle="New project plans will no longer be offered this package. Existing pins keep working."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            variant="danger"
            icon={CircleSlash}
            disabled={!reason.trim()}
            onClick={() => {
              updateCapability(cap.id, { lifecycle: 'deprecated', status: 'deprecated' }, 'Deprecated')
              onClose()
            }}
          >
            Deprecate
          </Button>
        </>
      }
    >
      <div className="rounded-md border border-line px-3 py-2.5">
        <div className="text-2xs font-medium text-ink-3">Impact</div>
        <p className="mt-1 text-ink-2">
          {cap.projects.length} project{cap.projects.length === 1 ? '' : 's'} pin this package. A migration assignment is raised for each
          once a replacement is qualified.
        </p>
      </div>
      {alternatives.length > 0 && (
        <p className="mt-3 text-xs text-ink-2">Qualified alternatives in this category: {alternatives.map((a) => a.name).join(', ')}.</p>
      )}
      <label className="mt-5 block">
        <span className="text-xs font-medium">Reason (recorded in the decision register)</span>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={4}
          placeholder="e.g. Superseded by a version with SSO support."
          className="mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2 text-[13px] outline-none focus:border-line-strong"
        />
      </label>
    </Drawer>
  )
}

function Line({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

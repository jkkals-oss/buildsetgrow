import React, { useMemo, useState } from 'react'
import { ArrowRight, Check, CircleSlash, Copy, GitBranch, GitCommit, Replace } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { PageHeader, SectionHeading } from '../shared/bsg/ui/PageHeader'
import { Tabs } from '../shared/bsg/ui/Tabs'
import { Button } from '../shared/bsg/ui/Button'
import { Drawer } from '../shared/bsg/ui/Drawer'
import { Table } from '../shared/bsg/ui/Table'
import { StatusBadge, SimulatedTag } from '../shared/bsg/ui/Status'
import { navigate, type Route } from '../shared/bsg/router'
import { useStore } from '../shared/bsg/store'
import {
  CAP_STATUS_META,
  PROJECT_NAME,
  QUALIFICATION_META,
  capabilityStore,
  updateCapability,
  useCapabilities,
  type Capability,
} from '../shared/bsg/data/capabilities'

type Props = Partial<typeof args> & { route?: Route }

export default function CapabilityDetail(props: Props) {
  const { capabilityId: argId, tab: initialTab } = { ...args, ...props }
  const id = props.route?.capabilityId ?? argId
  const caps = useCapabilities()
  const cap = caps.find((c) => c.id === id) ?? caps[0]
  const allLog = useStore(capabilityStore, (s) => s.log)
  const log = allLog.filter((l) => l.capabilityId === cap.id)
  const [tab, setTab] = useState(initialTab)
  const [drawer, setDrawer] = useState<null | 'approve' | 'deprecate' | 'successor'>(null)

  const requiredBy = useMemo(() => caps.filter((c) => c.requires.includes(cap.id)), [caps, cap.id])
  const requires = cap.requires.map((r) => caps.find((c) => c.id === r)).filter(Boolean) as Capability[]
  const successor = cap.successorId ? caps.find((c) => c.id === cap.successorId) : undefined
  const canApprove = cap.status !== 'approved' && (cap.qualification === 'qualified' || cap.qualification === 'conditional')

  return (
    <AppShell>
      <PageHeader
        crumbs={[{ label: 'Capability Library', to: { name: 'capabilities' } }, { label: cap.category }]}
        title={
          <span className="flex flex-wrap items-baseline gap-x-2.5">
            {cap.name}
            <span className="font-mono text-sm font-normal text-ink-3">v{cap.version}</span>
          </span>
        }
        description={cap.description}
        actions={
          <>
            {cap.status !== 'deprecated' && (
              <Button icon={Replace} onClick={() => setDrawer('successor')}>
                Register successor
              </Button>
            )}
            {cap.status !== 'deprecated' && (
              <Button variant="danger" icon={CircleSlash} onClick={() => setDrawer('deprecate')}>
                Deprecate
              </Button>
            )}
            {cap.status !== 'approved' && cap.status !== 'deprecated' && (
              <Button
                variant="approve"
                icon={Check}
                disabled={!canApprove}
                title={canApprove ? undefined : 'Only qualified or conditionally qualified versions can be approved'}
                onClick={() => setDrawer('approve')}
              >
                Approve for reuse
              </Button>
            )}
          </>
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <StatusBadge tone={CAP_STATUS_META[cap.status].tone} label={CAP_STATUS_META[cap.status].label} />
          <StatusBadge tone={QUALIFICATION_META[cap.qualification].tone} label={QUALIFICATION_META[cap.qualification].label} />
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
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { id: 'overview', label: 'Overview' },
            { id: 'architecture', label: 'Architecture' },
            { id: 'usage', label: 'Usage' },
            { id: 'configuration', label: 'Configuration', count: cap.config.length },
            { id: 'dependencies', label: 'Dependencies', count: requires.length + requiredBy.length },
            { id: 'versions', label: 'Version history', count: cap.versions.length },
          ]}
        />
      </PageHeader>

      <div className="flex flex-col gap-8 px-4 py-6 sm:px-6 xl:flex-row">
        <div className="min-w-0 flex-1">
          {tab === 'overview' && <Overview cap={cap} />}
          {tab === 'architecture' && <Architecture cap={cap} />}
          {tab === 'usage' && <Usage cap={cap} />}
          {tab === 'configuration' && <Configuration cap={cap} />}
          {tab === 'dependencies' && <Dependencies cap={cap} requires={requires} requiredBy={requiredBy} />}
          {tab === 'versions' && <Versions cap={cap} />}
        </div>
        <Facts cap={cap} />
      </div>

      <ApproveDrawer open={drawer === 'approve'} cap={cap} onClose={() => setDrawer(null)} />
      <DeprecateDrawer open={drawer === 'deprecate'} cap={cap} caps={caps} onClose={() => setDrawer(null)} />
      <SuccessorDrawer open={drawer === 'successor'} cap={cap} caps={caps} onClose={() => setDrawer(null)} />
    </AppShell>
  )
}

export const args = {
  capabilityId: 'auth-rbac',
  tab: 'overview',
}

export const argTypes = {
  capabilityId: { control: 'select', options: ['auth-rbac', 'entity-res', 'reporting', 'workflow', 'auth-legacy'] },
  tab: { control: 'select', options: ['overview', 'architecture', 'usage', 'configuration', 'dependencies', 'versions'] },
}

// ── Tabs ──────────────────────────────────────────────────────────────────────

function Overview({ cap }: { cap: Capability }) {
  return (
    <div className="space-y-8">
      <section>
        <SectionHeading title="Public interface" meta="Stable contract agents code against" />
        <pre className="overflow-x-auto rounded-lg border border-line bg-surface px-4 py-3 font-mono text-xs leading-6 text-ink">
          {cap.publicInterface.join('\n')}
        </pre>
      </section>

      <section>
        <SectionHeading
          title="Pinned by agents"
          meta={`${cap.agentRefs.length} active assignment${cap.agentRefs.length === 1 ? '' : 's'}`}
        />
        <p className="mb-3 max-w-2xl text-xs text-ink-2">
          Agents discover this capability during planning and pin an exact approved version and commit. They import it rather than
          regenerating it, and an upgrade happens only through a new assignment.
        </p>
        <Table
          rows={cap.agentRefs}
          rowKey={(r) => `${r.projectId}-${r.assignment}`}
          empty="No active assignment references this capability."
          columns={[
            {
              key: 'p',
              header: 'Project',
              render: (r) => (
                <button type="button" className="font-medium hover:underline" onClick={() => navigate({ name: 'project', projectId: r.projectId })}>
                  {PROJECT_NAME[r.projectId]}
                </button>
              ),
            },
            { key: 'a', header: 'Assignment', render: (r) => <span className="whitespace-nowrap">{r.assignment}</span> },
            { key: 'g', header: 'Agent', className: 'hidden md:table-cell', render: (r) => <span className="text-ink-2">{r.agent}</span> },
            {
              key: 'v',
              header: 'Pinned version',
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

      <section>
        <SectionHeading title="Known limitations" />
        <ul className="max-w-2xl divide-y divide-line border-y border-line">
          {cap.limitations.map((l) => (
            <li key={l} className="py-2 text-ink-2">{l}</li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function Architecture({ cap }: { cap: Capability }) {
  return (
    <div className="space-y-6">
      <SectionHeading title="Request path" meta="Components in the order a call passes through them" />
      <ol className="flex flex-col gap-2 md:flex-row md:items-stretch">
        {cap.architecture.map((a, i) => (
          <li key={a.name} className="flex min-w-0 flex-1 items-center gap-2">
            <div className="h-full min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-3">
              <div className="font-mono text-2xs text-ink-3">{i + 1}</div>
              <div className="mt-1 font-medium">{a.name}</div>
              <div className="mt-1 text-xs text-ink-2">{a.role}</div>
            </div>
            {i < cap.architecture.length - 1 && <ArrowRight size={14} className="hidden shrink-0 text-ink-3 md:block" />}
          </li>
        ))}
      </ol>
      <div className="grid gap-6 border-t border-line pt-5 md:grid-cols-2">
        <div>
          <div className="mb-1 text-2xs font-medium text-ink-3">Integrations</div>
          <div className="text-ink-2">{cap.integrations.join(', ')}</div>
        </div>
        <div>
          <div className="mb-1 text-2xs font-medium text-ink-3">Third-party packages</div>
          <div className="font-mono text-xs text-ink-2">{cap.packages.length ? cap.packages.join(' · ') : 'None'}</div>
        </div>
      </div>
    </div>
  )
}

function Usage({ cap }: { cap: Capability }) {
  const [copied, setCopied] = useState(false)
  const required = cap.config.filter((c) => c.required)
  return (
    <div className="max-w-3xl space-y-6">
      <section>
        <SectionHeading
          title="Import at the pinned version"
          actions={
            <Button
              size="sm"
              variant="ghost"
              icon={copied ? Check : Copy}
              onClick={() => {
                navigator.clipboard?.writeText(cap.usage).catch(() => {})
                setCopied(true)
                setTimeout(() => setCopied(false), 1400)
              }}
            >
              {copied ? 'Copied' : 'Copy'}
            </Button>
          }
        />
        <pre className="overflow-x-auto rounded-lg bg-ink px-4 py-3 font-mono text-xs leading-6 text-[#f2efea]">{cap.usage}</pre>
      </section>
      <section>
        <SectionHeading title="Instructions for agents" />
        <ol className="space-y-2.5">
          {[
            `Reference ${cap.repo}@${cap.commit.slice(0, 7)} in the assignment manifest; do not vendor or copy the source.`,
            required.length
              ? `Provide ${required.map((r) => r.key).join(', ')} through the project environment, never in code.`
              : 'No required configuration.',
            cap.requires.length ? `Confirm the project already uses ${cap.requires.join(', ')}; add them first if not.` : 'No capability prerequisites.',
            'Call only the public interface. Changes to internals go to the capability owner as a new version.',
            'Record the pinned version in the handoff so qualification evaluates the same commit.',
          ].map((t, i) => (
            <li key={i} className="flex gap-3">
              <span className="w-4 shrink-0 text-right font-mono text-xs text-ink-3">{i + 1}</span>
              <span className="text-ink-2">{t}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

function Configuration({ cap }: { cap: Capability }) {
  return (
    <Table
      rows={cap.config}
      rowKey={(c) => c.key}
      columns={[
        { key: 'k', header: 'Key', render: (c) => <span className="font-mono text-xs font-medium">{c.key}</span> },
        { key: 't', header: 'Type', className: 'hidden md:table-cell', render: (c) => <span className="font-mono text-2xs text-ink-2">{c.type}</span> },
        { key: 'r', header: 'Required', render: (c) => (c.required ? <span className="text-xs font-medium">Required</span> : <span className="text-xs text-ink-3">Optional</span>) },
        { key: 'd', header: 'Default', className: 'hidden sm:table-cell', render: (c) => <span className="font-mono text-2xs text-ink-2">{c.default ?? '—'}</span> },
        { key: 'x', header: 'Description', render: (c) => <span className="text-ink-2">{c.description}</span> },
      ]}
    />
  )
}

function Dependencies({ cap, requires, requiredBy }: { cap: Capability; requires: Capability[]; requiredBy: Capability[] }) {
  const Node = ({ c }: { c: Capability }) => (
    <button
      type="button"
      onClick={() => navigate({ name: 'capability', capabilityId: c.id })}
      className="flex w-full items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2 text-left transition-colors duration-150 hover:border-line-strong"
    >
      <span className="min-w-0 truncate text-[13px]">{c.name}</span>
      <span className="shrink-0 font-mono text-2xs text-ink-3">v{c.version}</span>
    </button>
  )
  return (
    <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
      <div className="space-y-2">
        <div className="text-2xs font-medium text-ink-3">Requires</div>
        {requires.length ? requires.map((c) => <Node key={c.id} c={c} />) : <div className="text-xs text-ink-3">No upstream capabilities</div>}
      </div>
      <ArrowRight size={16} className="hidden text-ink-3 md:block" />
      <div className="rounded-lg border border-accent/40 bg-accent-soft/50 px-3 py-3">
        <div className="font-medium">{cap.name}</div>
        <div className="mt-0.5 font-mono text-2xs text-ink-2">v{cap.version} · {cap.commit.slice(0, 7)}</div>
      </div>
      <ArrowRight size={16} className="hidden text-ink-3 md:block" />
      <div className="space-y-2">
        <div className="text-2xs font-medium text-ink-3">Required by</div>
        {requiredBy.length ? requiredBy.map((c) => <Node key={c.id} c={c} />) : <div className="text-xs text-ink-3">No downstream capabilities</div>}
      </div>
    </div>
  )
}

function Versions({ cap }: { cap: Capability }) {
  return (
    <ol className="max-w-3xl border-l border-line">
      {cap.versions.map((v, i) => (
        <li key={v.version} className="relative pb-5 pl-5 last:pb-0">
          <span className={`absolute -left-[5px] top-1.5 size-2.5 rounded-full border-2 border-canvas ${i === 0 ? 'bg-accent' : 'bg-line-strong'}`} />
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-mono text-[13px] font-medium">v{v.version}</span>
            <span className="font-mono text-2xs text-ink-3">{v.commit.slice(0, 7)}</span>
            <span className="text-xs text-ink-3">{v.date}</span>
            <StatusBadge tone={QUALIFICATION_META[v.qualification].tone} label={QUALIFICATION_META[v.qualification].label} />
            {v.version === cap.version && <span className="text-2xs font-medium text-accent-strong">Current</span>}
          </div>
          <p className="mt-1 text-ink-2">{v.note}</p>
        </li>
      ))}
    </ol>
  )
}

function Facts({ cap }: { cap: Capability }) {
  const row = (label: string, value: React.ReactNode) => (
    <div className="flex items-baseline justify-between gap-4 border-b border-line py-2 last:border-b-0">
      <dt className="shrink-0 text-xs text-ink-3">{label}</dt>
      <dd className="min-w-0 text-right text-[13px]">{value}</dd>
    </div>
  )
  return (
    <aside className="w-full shrink-0 xl:w-72">
      <dl className="rounded-lg border border-line bg-surface px-4 py-1">
        {row(
          'Effort avoided',
          <span className="flex items-center justify-end gap-1.5 font-semibold tabular-nums">
            {cap.effortAvoidedHours}h <span className="font-normal text-ink-3">per project</span> <SimulatedTag />
          </span>,
        )}
        {row('Source', <span className="flex items-center justify-end gap-1 font-mono text-xs"><GitBranch size={12} className="text-ink-3" />{cap.repo.replace('buildsetgrow/', '')}</span>)}
        {row('Commit', <span className="flex items-center justify-end gap-1 font-mono text-xs"><GitCommit size={12} className="text-ink-3" />{cap.commit}</span>)}
        {row('Security', cap.security)}
        {row('Owner', cap.owner)}
        {row('Integrations', <span className="text-ink-2">{cap.integrations.join(', ')}</span>)}
        {row(
          'In use by',
          cap.projects.length ? (
            <span className="flex flex-wrap justify-end gap-x-2">
              {cap.projects.map((p) => (
                <button key={p} type="button" className="hover:underline" onClick={() => navigate({ name: 'project', projectId: p })}>
                  {PROJECT_NAME[p]}
                </button>
              ))}
            </span>
          ) : (
            <span className="text-ink-3">No projects</span>
          ),
        )}
      </dl>
    </aside>
  )
}

// ── Actions ───────────────────────────────────────────────────────────────────

function ApproveDrawer({ open, cap, onClose }: { open: boolean; cap: Capability; onClose: () => void }) {
  const [ack, setAck] = useState(false)
  const conditional = cap.qualification === 'conditional'
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Approve ${cap.name} v${cap.version} for reuse`}
      subtitle="Approved capabilities become discoverable to every project's planning agents."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            variant="approve"
            icon={Check}
            disabled={conditional && !ack}
            onClick={() => {
              updateCapability(cap.id, { status: 'approved' }, `Approved v${cap.version} for reuse`)
              onClose()
            }}
          >
            Approve v{cap.version}
          </Button>
        </>
      }
    >
      <dl className="space-y-3">
        <Line label="Qualification" value={<StatusBadge tone={QUALIFICATION_META[cap.qualification].tone} label={QUALIFICATION_META[cap.qualification].label} />} />
        <Line label="Commit" value={<span className="font-mono text-xs">{cap.commit}</span>} />
        <Line label="Security classification" value={cap.security} />
        <Line label="Effort avoided per project" value={`${cap.effortAvoidedHours}h (estimate)`} />
      </dl>
      <div className="mt-5 border-t border-line pt-4">
        <div className="mb-2 text-2xs font-medium text-ink-3">Limitations agents will be told about</div>
        <ul className="space-y-1.5 text-ink-2">
          {cap.limitations.map((l) => <li key={l}>{l}</li>)}
        </ul>
      </div>
      {conditional && (
        <label className="mt-5 flex items-start gap-2 rounded-md bg-warn-soft px-3 py-2.5 text-xs text-ink">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 accent-[var(--color-accent)]" />
          This version is conditionally qualified. I accept reuse with the limitations above attached to every assignment that pins it.
        </label>
      )}
    </Drawer>
  )
}

function DeprecateDrawer({ open, cap, caps, onClose }: { open: boolean; cap: Capability; caps: Capability[]; onClose: () => void }) {
  const [reason, setReason] = useState('')
  const alternatives = caps.filter((c) => c.id !== cap.id && c.category === cap.category && c.status === 'approved')
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Deprecate ${cap.name}`}
      subtitle="New assignments will no longer be offered this capability. Existing pins keep working."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            variant="danger"
            icon={CircleSlash}
            disabled={!reason.trim()}
            onClick={() => {
              updateCapability(cap.id, { status: 'deprecated' }, 'Deprecated')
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
          {cap.projects.length} project{cap.projects.length === 1 ? '' : 's'} and {cap.agentRefs.length} active assignment
          {cap.agentRefs.length === 1 ? '' : 's'} pin this capability. The Product Manager agent will raise a migration assignment
          for each when a successor is registered.
        </p>
      </div>
      {alternatives.length > 0 && (
        <p className="mt-3 text-xs text-ink-2">
          Approved alternatives in this category: {alternatives.map((a) => a.name).join(', ')}.
        </p>
      )}
      <label className="mt-5 block">
        <span className="text-xs font-medium">Reason (recorded in the decision register)</span>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={4}
          placeholder="e.g. Superseded by a version with SSO support; maintenance cost no longer justified."
          className="mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2 text-[13px] outline-none focus:border-line-strong"
        />
      </label>
    </Drawer>
  )
}

function SuccessorDrawer({ open, cap, caps, onClose }: { open: boolean; cap: Capability; caps: Capability[]; onClose: () => void }) {
  const [mode, setMode] = useState<'version' | 'capability'>('version')
  const [version, setVersion] = useState(nextMinor(cap.version))
  const [commit, setCommit] = useState('3c8e0f1a77')
  const [note, setNote] = useState('')
  const [migrate, setMigrate] = useState(true)
  const qualified = caps.filter((c) => c.id !== cap.id && c.qualification === 'qualified' && c.status === 'approved')
  const [target, setTarget] = useState(qualified.find((c) => c.category === cap.category)?.id ?? qualified[0]?.id ?? '')

  const submit = () => {
    if (mode === 'version') {
      updateCapability(
        cap.id,
        {
          version,
          commit,
          qualification: 'qualified',
          versions: [{ version, commit, date: '2025-06-12', note: note || 'Qualified successor registered by operator.', qualification: 'qualified' }, ...cap.versions],
          agentRefs: migrate ? cap.agentRefs.map((r) => ({ ...r, version })) : cap.agentRefs,
        },
        `Registered v${version} as qualified successor`,
      )
    } else {
      updateCapability(cap.id, { status: 'deprecated', successorId: target }, 'Superseded')
    }
    onClose()
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Register qualified successor"
      subtitle={`Replaces ${cap.name} v${cap.version}. Only versions with a passing qualification run can be registered.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon={Replace} disabled={mode === 'version' ? !/^\d+\.\d+\.\d+$/.test(version) || commit.length < 7 : !target} onClick={submit}>
            Register successor
          </Button>
        </>
      }
    >
      <div className="flex rounded-md border border-line p-0.5">
        {(['version', 'capability'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`h-7 flex-1 rounded text-xs transition-colors duration-150 ${mode === m ? 'bg-subtle font-medium' : 'text-ink-2 hover:text-ink'}`}
          >
            {m === 'version' ? 'New version of this capability' : 'A different capability'}
          </button>
        ))}
      </div>

      {mode === 'version' ? (
        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Version" value={version} onChange={setVersion} mono />
            <Input label="Qualified commit" value={commit} onChange={setCommit} mono />
          </div>
          <div className="flex items-center justify-between rounded-md bg-ok-soft px-3 py-2 text-xs">
            <span className="text-ink">Qualification run Q-231 · 142/142 assertions passed</span>
            <SimulatedTag />
          </div>
          <Input label="Release note" value={note} onChange={setNote} placeholder="What changed and why" />
          <label className="flex items-start gap-2 text-xs">
            <input type="checkbox" checked={migrate} onChange={(e) => setMigrate(e.target.checked)} className="mt-0.5 accent-[var(--color-accent)]" />
            <span>
              Repin {cap.agentRefs.length} active assignment{cap.agentRefs.length === 1 ? '' : 's'} to v{version}
              <span className="block text-ink-3">Each repin runs the assignment's deterministic tests before it is accepted.</span>
            </span>
          </label>
        </div>
      ) : (
        <div className="mt-5 space-y-2">
          <div className="text-xs font-medium">Successor</div>
          {qualified.map((c) => (
            <label
              key={c.id}
              className={`flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 transition-colors duration-150 ${target === c.id ? 'border-accent bg-accent-soft/40' : 'border-line hover:border-line-strong'}`}
            >
              <input type="radio" name="succ" checked={target === c.id} onChange={() => setTarget(c.id)} className="accent-[var(--color-accent)]" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{c.name}</span>
                <span className="block truncate text-2xs text-ink-3">{c.category}</span>
              </span>
              <span className="font-mono text-2xs text-ink-3">v{c.version}</span>
            </label>
          ))}
          <p className="pt-2 text-xs text-ink-3">This capability will be marked deprecated and point to the successor.</p>
        </div>
      )}
    </Drawer>
  )
}

function Input({ label, value, onChange, mono, placeholder }: { label: string; value: string; onChange: (v: string) => void; mono?: boolean; placeholder?: string }) {
  return (
    <label className="block">
      <span className="text-xs font-medium">{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`mt-1.5 h-8 w-full rounded-md border border-line bg-surface px-2.5 text-[13px] outline-none focus:border-line-strong ${mono ? 'font-mono text-xs' : ''}`}
      />
    </label>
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

function nextMinor(v: string) {
  const [a, b] = v.split('.').map(Number)
  return `${a}.${(b ?? 0) + 1}.0`
}

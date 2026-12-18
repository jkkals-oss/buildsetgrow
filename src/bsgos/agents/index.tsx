import React, { useEffect, useState } from 'react'
import { Plus, ShieldAlert, X } from 'lucide-react'

import { SettingsLayout, DefaultPolicyNote } from '../shared/bsg/ui/SettingsLayout'
import { PageHeader, SectionHeading } from '../shared/bsg/ui/PageHeader'
import { Tabs } from '../shared/bsg/ui/Tabs'
import { Metric } from '../shared/bsg/ui/Metric'
import { Button } from '../shared/bsg/ui/Button'
import { StatusBadge, StatusDot, SimulatedTag } from '../shared/bsg/ui/Status'
import { pct, usd } from '../shared/bsg/format'
import { navigate, type Route } from '../shared/bsg/router'
import { PROJECT_NAME } from '../shared/bsg/data/capabilities'
import { MODELS } from '../shared/bsg/data/standards'
import { usePolicies } from '../shared/bsg/data/policies'
import { ModeBadge } from '../shared/bsg/ui/PolicyBadges'
import {
  AUTHORITY_LABEL,
  PERMISSION_LABEL,
  saveAgentConfig,
  useAgents,
  type Agent,
  type AgentConfig,
  type Authority,
} from '../shared/bsg/data/agents'

type Props = Partial<typeof args> & { route?: Route }

export default function AgentManagement(props: Props) {
  const { agentId, tab: initialTab } = { ...args, ...props }
  const agents = useAgents()
  const [selected, setSelected] = useState(agentId)
  const [tab, setTab] = useState(initialTab)
  const agent = agents.find((a) => a.id === selected) ?? agents[0]

  const active = agents.reduce((n, a) => n + a.active.filter((x) => x.status !== 'accepted').length, 0)
  const accepted = agents.reduce((n, a) => n + a.accepted30d, 0)
  const spend = agents.reduce((n, a) => n + a.accepted30d * a.avgCostPerAccepted, 0)
  const correction = agents.reduce((n, a) => n + a.correctionRate * a.accepted30d, 0) / accepted
  const needsAttention = agents.filter((a) => a.active.some((x) => x.status === 'failed' || x.status === 'blocked')).length

  return (
    <SettingsLayout section="agents">
      <PageHeader
        title="Agent configuration"
        description="Specialised agents, what each is allowed to do, and how well it does it. Authority and escalation changes apply to the next assignment each agent starts."
      >
        <div className="mb-4">
          <DefaultPolicyNote>The Product Manager assigns, retries and escalates work across these agents on its own. Edit an agent only to change its standing authority.</DefaultPolicyNote>
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-4 pb-5 md:grid-cols-4">
          <Metric size="lg" label="Accepted assignments · 30 days" value={accepted} hint={`${usd(spend / accepted)} average per accepted`} simulated />
          <Metric label="Open assignments" value={active} hint={`Across ${agents.length} agents`} />
          <Metric label="Correction rate" value={pct(correction)} hint="Accepted after at least one correction" />
          <Metric label="Agents with failed or blocked work" value={needsAttention} tone={needsAttention ? 'warn' : undefined} hint="Escalated to the Product Manager" />
        </div>
      </PageHeader>

      <div className="grid gap-6 px-4 py-6 sm:px-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Directory agents={agents} selected={agent.id} onSelect={setSelected} />
        <section className="min-w-0 rounded-lg border border-line bg-surface xl:sticky xl:top-6 xl:self-start">
          <div className="px-5 pt-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-semibold">{agent.role}</h2>
                <p className="mt-0.5 text-xs text-ink-2">{agent.summary}</p>
              </div>
              <span className="shrink-0 rounded-md border border-line px-2 py-1 text-2xs text-ink-2">{AUTHORITY_LABEL[agent.config.authority].label}</span>
            </div>
            <Tabs
              className="mt-3"
              value={tab}
              onChange={setTab}
              items={[
                { id: 'profile', label: 'Profile' },
                { id: 'assignments', label: 'Assignments', count: agent.active.length },
                { id: 'performance', label: 'Performance' },
                { id: 'configure', label: 'Authority & escalation' },
              ]}
            />
          </div>
          <div className="px-5 py-5">
            {tab === 'profile' && <Profile agent={agent} />}
            {tab === 'assignments' && <Assignments agent={agent} />}
            {tab === 'performance' && <Performance agent={agent} />}
            {tab === 'configure' && <Configure key={agent.id} agent={agent} />}
          </div>
        </section>
      </div>
    </SettingsLayout>
  )
}

export const args = {
  agentId: 'pm',
  tab: 'profile',
}

export const argTypes = {
  agentId: { control: 'select', options: ['pm', 'architect', 'frontend', 'backend', 'ai', 'security', 'qualification', 'release'] },
  tab: { control: 'radio', options: ['profile', 'assignments', 'performance', 'configure'] },
}

// ── Directory ─────────────────────────────────────────────────────────────────

function Directory({ agents, selected, onSelect }: { agents: Agent[]; selected: string; onSelect: (id: string) => void }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-line bg-surface">
      <div className="grid grid-cols-[minmax(0,1fr)_4rem_4.5rem] gap-3 border-b border-line bg-subtle/60 px-3 py-2 text-2xs font-medium text-ink-2 sm:grid-cols-[minmax(0,1fr)_7rem_4rem_4.5rem_4.5rem]">
        <span>Agent</span>
        <span className="hidden sm:block">Model</span>
        <span className="text-right">Open</span>
        <span className="hidden text-right sm:block">$/accepted</span>
        <span className="text-right">Correction</span>
      </div>
      {agents.map((a) => {
        const on = a.id === selected
        const open = a.active.filter((x) => x.status !== 'accepted')
        const trouble = a.active.some((x) => x.status === 'failed' || x.status === 'blocked')
        return (
          <button
            key={a.id}
            type="button"
            onClick={() => onSelect(a.id)}
            className={`grid w-full grid-cols-[minmax(0,1fr)_4rem_4.5rem] items-center gap-3 border-b border-line px-3 py-2.5 text-left transition-colors duration-150 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_7rem_4rem_4.5rem_4.5rem] ${
              on ? 'bg-accent-soft/50' : 'hover:bg-subtle/70'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <StatusDot tone={trouble ? 'warn' : open.length ? 'run' : 'idle'} />
              <span className={`truncate ${on ? 'font-semibold' : 'font-medium'}`}>{a.role}</span>
            </span>
            <span className="hidden truncate font-mono text-2xs text-ink-2 sm:block">{a.config.primaryModel}</span>
            <span className="text-right tabular-nums">{open.length}</span>
            <span className="hidden text-right tabular-nums text-ink-2 sm:block">{usd(a.avgCostPerAccepted)}</span>
            <span className={`text-right tabular-nums ${a.correctionRate > 0.2 ? 'text-warn' : 'text-ink-2'}`}>{pct(a.correctionRate)}</span>
          </button>
        )
      })}
    </div>
  )
}

// ── Profile tabs ──────────────────────────────────────────────────────────────

function Profile({ agent }: { agent: Agent }) {
  const all = usePolicies()
  const rules = all.filter((p) => p.roles.includes(agent.role))
  const orgWide = all.filter((p) => p.roles.includes('All agents')).length
  const granted = Object.entries(agent.config.permissions).filter(([, v]) => v)
  return (
    <div className="space-y-6">
      <section>
        <SectionHeading title="Responsibilities" />
        <ul className="space-y-1.5">
          {agent.responsibilities.map((r) => (
            <li key={r} className="flex gap-2 text-ink-2">
              <span className="mt-2 size-1 shrink-0 rounded-full bg-ink-3" />
              {r}
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-x-8 gap-y-5 border-t border-line pt-5 sm:grid-cols-2">
        <div>
          <div className="mb-1.5 text-2xs font-medium text-ink-3">Model configuration</div>
          <dl className="space-y-1">
            <Pair k="Preferred" v={<span className="font-mono text-xs">{agent.config.primaryModel}</span>} />
            <Pair k="Fallback" v={<span className="font-mono text-xs">{agent.config.fallbackModel}</span>} />
            <Pair k="Budget / assignment" v={usd(agent.config.maxSpendPerAssignment)} />
            <Pair k="Max attempts" v={agent.config.maxAttempts} />
          </dl>
        </div>
        <div>
          <div className="mb-1.5 text-2xs font-medium text-ink-3">Available tools</div>
          <div className="flex flex-wrap gap-1.5">
            {agent.tools.map((t) => (
              <span key={t} className="rounded border border-line px-1.5 py-0.5 text-xs text-ink-2">{t}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line pt-5">
        <div className="mb-1.5 text-2xs font-medium text-ink-3">Execution permissions</div>
        <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {granted.map(([k]) => (
            <li key={k} className={`text-[13px] ${k.includes('Production') ? 'font-medium text-err' : ''}`}>{PERMISSION_LABEL[k]}</li>
          ))}
        </ul>
        <div className="mt-3 text-2xs font-medium text-ink-3">Restrictions</div>
        <ul className="mt-1 space-y-0.5 text-ink-2">
          {agent.config.restrictions.map((r) => <li key={r}>{r}</li>)}
        </ul>
      </section>

      <section className="border-t border-line pt-5">
        <SectionHeading
          title="Role-specific policies"
          meta={`${rules.length} · plus ${orgWide} that apply to all agents`}
          actions={<Button size="sm" variant="ghost" onClick={() => navigate({ name: 'standards', tab: 'registry' })}>Policy registry</Button>}
        />
        <ul className="divide-y divide-line">
          {rules.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => navigate({ name: 'standards', tab: `policy:${r.id}` })}
                className="flex w-full items-center gap-3 py-1.5 text-left hover:text-accent-strong"
              >
                <span className="w-16 shrink-0 font-mono text-2xs text-ink-3">{r.id}</span>
                <span className="min-w-0 flex-1 truncate">{r.name}</span>
                <ModeBadge mode={r.mode} />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function Assignments({ agent }: { agent: Agent }) {
  if (!agent.active.length) return <p className="text-ink-3">No open assignments.</p>
  return (
    <ul className="divide-y divide-line">
      {agent.active.map((x) => (
        <li key={`${x.projectId}-${x.id}`}>
          <button
            type="button"
            onClick={() => navigate({ name: 'assignment', projectId: x.projectId, assignmentId: x.id.toLowerCase() })}
            className="-mx-2 flex w-[calc(100%+1rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-md px-2 py-2.5 text-left transition-colors duration-150 hover:bg-subtle"
          >
            <span className="w-14 shrink-0 font-mono text-xs text-ink-3">{x.id}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{x.title}</span>
              <span className="block text-2xs text-ink-3">{PROJECT_NAME[x.projectId]}</span>
            </span>
            <StatusBadge status={x.status} />
          </button>
        </li>
      ))}
    </ul>
  )
}

function Performance({ agent }: { agent: Agent }) {
  const max = Math.max(...agent.trend, 1)
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
        <Metric label="Accepted · 30 days" value={agent.accepted30d} />
        <Metric label="Avg cost per accepted" value={usd(agent.avgCostPerAccepted)} simulated />
        <Metric label="Avg duration" value={`${agent.avgDurationMin}m`} />
        <Metric label="Failure rate" value={pct(agent.failureRate)} tone={agent.failureRate > 0.1 ? 'err' : undefined} hint="Rejected after max attempts" />
        <Metric label="Correction rate" value={pct(agent.correctionRate)} tone={agent.correctionRate > 0.2 ? 'warn' : undefined} hint="Needed one or more corrections" />
      </div>
      <section className="border-t border-line pt-5">
        <SectionHeading title="Accepted per week" meta="Last 4 weeks" />
        <div className="flex h-24 items-end gap-3">
          {agent.trend.map((v, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="text-2xs tabular-nums text-ink-2">{v}</span>
              <div className="w-full rounded-sm bg-run/70" style={{ height: `${(v / max) * 64}px` }} />
              <span className="text-2xs text-ink-3">W{i + 1}</span>
            </div>
          ))}
        </div>
      </section>
      <p className="flex items-center gap-1.5 text-2xs text-ink-3"><SimulatedTag /> Performance history is demonstration data.</p>
    </div>
  )
}

// ── Configuration ─────────────────────────────────────────────────────────────

function Configure({ agent }: { agent: Agent }) {
  const [c, setC] = useState<AgentConfig>(agent.config)
  const [newRestriction, setNewRestriction] = useState('')
  const [saved, setSaved] = useState(false)
  useEffect(() => setC(agent.config), [agent.config])
  const dirty = JSON.stringify(c) !== JSON.stringify(agent.config)
  const prod = c.permissions.deployProduction || c.permissions.migrateProduction

  return (
    <div className="space-y-6">
      <section>
        <SectionHeading title="Authority" />
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(AUTHORITY_LABEL) as Authority[]).map((k) => (
            <label
              key={k}
              className={`flex cursor-pointer gap-2.5 rounded-md border px-3 py-2 transition-colors duration-150 ${c.authority === k ? 'border-accent bg-accent-soft/40' : 'border-line hover:border-line-strong'}`}
            >
              <input type="radio" checked={c.authority === k} onChange={() => setC({ ...c, authority: k })} className="mt-0.5 accent-[var(--color-accent)]" />
              <span>
                <span className="block font-medium">{AUTHORITY_LABEL[k].label}</span>
                <span className="block text-2xs text-ink-3">{AUTHORITY_LABEL[k].hint}</span>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
        <Field label="Preferred model">
          <select value={c.primaryModel} onChange={(e) => setC({ ...c, primaryModel: e.target.value })} className={INPUT}>
            {MODELS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="Fallback model">
          <select value={c.fallbackModel} onChange={(e) => setC({ ...c, fallbackModel: e.target.value })} className={INPUT}>
            {MODELS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="Spend limit per assignment (USD)">
          <input type="number" min={1} value={c.maxSpendPerAssignment} onChange={(e) => setC({ ...c, maxSpendPerAssignment: Number(e.target.value) })} className={INPUT} />
        </Field>
        <Field label="Maximum attempts">
          <select value={c.maxAttempts} onChange={(e) => setC({ ...c, maxAttempts: Number(e.target.value) })} className={INPUT}>
            {[1, 2, 3].map((n) => <option key={n} value={n}>{n} {n === 3 ? '(standard maximum)' : ''}</option>)}
          </select>
        </Field>
      </section>

      <section className="border-t border-line pt-5">
        <SectionHeading title="Execution permissions" />
        <div className="grid gap-x-6 sm:grid-cols-2">
          {Object.keys(PERMISSION_LABEL).map((k) => (
            <Toggle key={k} label={PERMISSION_LABEL[k]} on={!!c.permissions[k]} danger={k.includes('Production')} onChange={(v) => setC({ ...c, permissions: { ...c.permissions, [k]: v } })} />
          ))}
        </div>
        {prod && (
          <p className="mt-3 flex items-start gap-2 rounded-md bg-warn-soft px-3 py-2 text-xs text-ink">
            <ShieldAlert size={14} className="mt-px shrink-0 text-warn" />
            Production permissions still require a recorded human release authorisation (R-029). This only allows the agent to carry it out.
          </p>
        )}
      </section>

      <section className="border-t border-line pt-5">
        <SectionHeading title="Restrictions" />
        <ul className="space-y-1">
          {c.restrictions.map((r) => (
            <li key={r} className="flex items-center justify-between gap-2 rounded-md px-2 py-1 hover:bg-subtle">
              <span className="text-ink-2">{r}</span>
              <button type="button" aria-label={`Remove ${r}`} onClick={() => setC({ ...c, restrictions: c.restrictions.filter((x) => x !== r) })} className="text-ink-3 hover:text-ink">
                <X size={13} />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!newRestriction.trim()) return
            setC({ ...c, restrictions: [...c.restrictions, newRestriction.trim()] })
            setNewRestriction('')
          }}
        >
          <input value={newRestriction} onChange={(e) => setNewRestriction(e.target.value)} placeholder="e.g. No changes under /billing" className={`${INPUT} flex-1`} />
          <Button type="submit" size="md" icon={Plus} disabled={!newRestriction.trim()}>Add</Button>
        </form>
      </section>

      <section className="border-t border-line pt-5">
        <SectionHeading title="Escalation rules" />
        <ul className="divide-y divide-line">
          {c.escalations.map((e) => (
            <li key={e.id} className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block">{e.when}</span>
                <span className="block text-2xs text-ink-3">Escalates to {e.to}</span>
              </span>
              <Switch on={e.on} onChange={(v) => setC({ ...c, escalations: c.escalations.map((x) => (x.id === e.id ? { ...x, on: v } : x)) })} />
            </li>
          ))}
        </ul>
      </section>

      <div className="sticky bottom-0 -mx-5 -mb-5 flex items-center justify-end gap-2 border-t border-line bg-canvas px-5 py-3">
        {saved && !dirty && <span className="mr-auto text-xs text-ok">Saved · applies to the next assignment</span>}
        <Button variant="ghost" disabled={!dirty} onClick={() => setC(agent.config)}>Discard</Button>
        <Button
          variant="primary"
          disabled={!dirty}
          onClick={() => {
            saveAgentConfig(agent.id, c)
            setSaved(true)
          }}
        >
          Save configuration
        </Button>
      </div>
    </div>
  )
}

const INPUT = 'h-8 w-full rounded-md border border-line bg-surface px-2 text-[13px] outline-none focus:border-line-strong'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs text-ink-2">{label}</span>
      {children}
    </label>
  )
}

function Pair({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-xs text-ink-3">{k}</dt>
      <dd>{v}</dd>
    </div>
  )
}

function Toggle({ label, on, danger, onChange }: { label: string; on: boolean; danger?: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className={`text-[13px] ${danger ? 'text-err' : ''}`}>{label}</span>
      <Switch on={on} onChange={onChange} />
    </div>
  )
}

function Switch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`relative h-4.5 w-8 shrink-0 rounded-full transition-colors duration-150 ${on ? 'bg-accent' : 'bg-line-strong'}`}
    >
      <span className={`absolute top-0.5 size-3.5 rounded-full bg-white shadow-sm transition-transform duration-150 ease-out ${on ? 'translate-x-4' : 'translate-x-0.5'}`} />
    </button>
  )
}

import React, { useState } from 'react'
import { AlertTriangle, ChevronDown, Lock, PlugZap, RefreshCw, Unplug } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'

import { SettingsLayout, DefaultPolicyNote } from '../shared/bsg/ui/SettingsLayout'
import { Button, PageHeader, SimulatedTag, StatusBadge, type Tone } from '../shared/bsg/ui'
import { type Route } from '../shared/bsg/router'
import { createStore, useStore } from '../shared/bsg/store'

type Props = Partial<typeof args> & { route?: Route }

export default function Integrations(props: Props) {
  const { expanded } = { ...args, ...props }
  const list = useStore(integrationStore, (s) => s.list)
  const [open, setOpen] = useState<string | null>(expanded || null)
  const attention = list.filter((i) => i.status !== 'connected').length

  return (
    <SettingsLayout section="integrations">
      <PageHeader
        title="Integrations"
        description="The external systems agents work through. Every connection, scope and error on this page is simulated in this prototype."
        actions={
          <Button icon={RefreshCw} onClick={() => list.forEach((i) => i.status !== 'disconnected' && testConnection(i.id))}>
            Test all
          </Button>
        }
      />

      <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-4 py-6 sm:px-6">
        <DefaultPolicyNote>New projects get a repository, database and deploy target created from these connections automatically.</DefaultPolicyNote>
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-dashed border-line-strong bg-surface px-3 py-2 text-xs text-ink-2">
          <SimulatedTag />
          No live credentials are stored. Connect, test and disconnect change local state only.
          {attention > 0 && <span className="ml-auto text-warn">{attention} need attention</span>}
        </div>

        {list.map((i) => (
          <IntegrationPanel key={i.id} item={i} open={open === i.id} onToggle={() => setOpen(open === i.id ? null : i.id)} />
        ))}
      </div>
    </SettingsLayout>
  )
}

export const args = {
  expanded: 'supabase',
}

export const argTypes = {
  expanded: { control: 'select', options: ['', 'openai', 'github', 'supabase', 'vercel', 'magic-patterns'] },
}

/* ───────────────────────── Panel ───────────────────────── */

const STATUS: Record<Status, { label: string; tone: Tone }> = {
  connected: { label: 'Connected', tone: 'ok' },
  degraded: { label: 'Degraded', tone: 'warn' },
  expiring: { label: 'Token expiring', tone: 'warn' },
  disconnected: { label: 'Not connected', tone: 'idle' },
  testing: { label: 'Testing…', tone: 'run' },
  connecting: { label: 'Connecting…', tone: 'run' },
}

function IntegrationPanel({ item: i, open, onToggle }: { item: Integration; open: boolean; onToggle: () => void }) {
  const busy = i.status === 'testing' || i.status === 'connecting'
  const off = i.status === 'disconnected'
  return (
    <section className="overflow-hidden rounded-lg border border-line bg-surface">
      {/* Summary */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-line bg-subtle font-mono text-xs font-medium text-ink-2">{i.mark}</span>
        <div className="min-w-0 flex-1 basis-56">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold">{i.name}</h2>
            <StatusBadge tone={STATUS[i.status].tone} label={STATUS[i.status].label} />
          </div>
          <p className="mt-0.5 text-xs text-ink-2">{i.role}</p>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs sm:flex sm:gap-x-8">
          <div>
            <dt className="text-2xs text-ink-3">Account</dt>
            <dd className={`font-mono text-xs ${off ? 'text-ink-3' : ''}`}>{off ? '—' : i.account}</dd>
          </div>
          <div>
            <dt className="text-2xs text-ink-3">Last successful</dt>
            <dd className="tabular-nums">{off ? '—' : i.lastSuccess}</dd>
          </div>
        </dl>
        <div className="flex items-center gap-2">
          {off ? (
            <Button variant="primary" size="sm" icon={PlugZap} onClick={() => connect(i.id)}>
              Connect
            </Button>
          ) : (
            <>
              {i.status === 'expiring' && (
                <Button size="sm" variant="primary" icon={PlugZap} onClick={() => connect(i.id)}>
                  Renew
                </Button>
              )}
              <Button size="sm" icon={RefreshCw} disabled={busy} onClick={() => testConnection(i.id)}>
                Test
              </Button>
              <Button size="sm" variant="ghost" icon={Unplug} disabled={busy} onClick={() => disconnect(i.id)}>
                Disconnect
              </Button>
            </>
          )}
          <button
            type="button"
            aria-label={open ? 'Hide details' : 'Show details'}
            onClick={onToggle}
            className="flex size-7 items-center justify-center rounded-md text-ink-3 transition-colors duration-150 hover:bg-hover hover:text-ink"
          >
            <ChevronDown size={15} className={`transition-transform duration-200 ease-out ${open ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {i.errors.length > 0 && !off && !open && (
        <button type="button" onClick={onToggle} className="flex w-full items-center gap-2 border-t border-line bg-warn-soft/60 px-4 py-2 text-left text-xs text-warn">
          <AlertTriangle size={13} />
          <span className="truncate">{i.errors[0].message}</span>
          <span className="ml-auto shrink-0 tabular-nums text-ink-3">{i.errors[0].at}</span>
        </button>
      )}

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="overflow-hidden"
          >
            <div className="grid gap-6 border-t border-line px-4 py-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1.2fr]">
              <div>
                <h3 className="mb-2 text-xs font-medium text-ink-2">Available capabilities</h3>
                <ul className="flex flex-col gap-1.5">
                  {i.capabilities.map((c) => (
                    <li key={c} className="text-[13px] leading-5">
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-medium text-ink-2">Permission scope</h3>
                <ul className="flex flex-col gap-1.5">
                  {i.scopes.map((s) => (
                    <li key={s.name} className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="font-mono text-xs">{s.name}</span>
                      <span className={`shrink-0 text-xs ${s.level === 'none' ? 'text-ink-3' : s.level === 'gated' ? 'text-warn' : 'text-ink-2'}`}>
                        {s.level === 'gated' ? (
                          <span className="inline-flex items-center gap-1">
                            <Lock size={11} /> Human-gated
                          </span>
                        ) : (
                          SCOPE_LABEL[s.level]
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                <h3 className="mb-2 mt-5 text-xs font-medium text-ink-2">Recent errors</h3>
                {i.errors.length === 0 ? (
                  <p className="text-xs text-ink-3">None in the last 7 days.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {i.errors.map((e, k) => (
                      <li key={k} className="text-xs">
                        <div className="flex justify-between gap-2">
                          <span className={e.resolved ? 'text-ink-2' : 'text-err'}>{e.message}</span>
                          <span className="shrink-0 tabular-nums text-ink-3">{e.at}</span>
                        </div>
                        {e.resolved && <span className="text-2xs text-ok">{e.resolved}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="md:col-span-2 xl:col-span-1 xl:border-l xl:border-line xl:pl-6">
                <h3 className="mb-3 text-xs font-medium text-ink-2">Configuration</h3>
                <div className="flex flex-col gap-3">
                  {i.config.map((c) => (
                    <ConfigRow key={c.id} integrationId={i.id} c={c} disabled={off} />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

function ConfigRow({ integrationId, c, disabled }: { integrationId: string; c: Config; disabled: boolean }) {
  const set = (value: string | boolean) => setConfig(integrationId, c.id, value)
  return (
    <div className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 ${disabled ? 'opacity-45' : ''}`}>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-[13px]">
          {c.label}
          {c.locked && <Lock size={11} className="text-ink-3" />}
        </div>
        {c.hint && <div className="text-2xs text-ink-3">{c.hint}</div>}
      </div>
      {c.kind === 'toggle' ? (
        <button
          type="button"
          role="switch"
          aria-checked={!!c.value}
          disabled={disabled || c.locked}
          onClick={() => set(!c.value)}
          className={`relative h-4 w-7 shrink-0 rounded-full transition-colors duration-150 disabled:cursor-not-allowed ${c.value ? 'bg-accent' : 'bg-line-strong'}`}
        >
          <span className={`absolute top-0.5 size-3 rounded-full bg-white transition-transform duration-150 ease-out ${c.value ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
        </button>
      ) : c.kind === 'select' ? (
        <select
          value={String(c.value)}
          disabled={disabled || c.locked}
          onChange={(e) => set(e.target.value)}
          className="h-7 max-w-[13rem] rounded-md border border-line bg-surface px-1.5 text-xs focus:border-accent focus:outline-none"
        >
          {c.options!.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input
          value={String(c.value)}
          disabled={disabled || c.locked}
          onChange={(e) => set(e.target.value)}
          className="h-7 w-44 rounded-md border border-line bg-surface px-2 font-mono text-xs focus:border-accent focus:outline-none"
        />
      )}
    </div>
  )
}

/* ───────────────────────── State (simulated) ───────────────────────── */

type Status = 'connected' | 'degraded' | 'expiring' | 'disconnected' | 'testing' | 'connecting'
type Scope = { name: string; level: 'read' | 'write' | 'gated' | 'none' }
type Config = { id: string; label: string; hint?: string; kind: 'toggle' | 'select' | 'text'; value: string | boolean; options?: string[]; locked?: boolean }
type Integration = {
  id: string
  name: string
  mark: string
  role: string
  status: Status
  /** Status to return to after a test, so a degraded integration stays honest. */
  settled: Status
  account: string
  lastSuccess: string
  capabilities: string[]
  scopes: Scope[]
  errors: { message: string; at: string; resolved?: string }[]
  config: Config[]
}

const SCOPE_LABEL: Record<Scope['level'], string> = { read: 'Read', write: 'Read & write', gated: 'Human-gated', none: 'No access' }

const integrationStore = createStore<{ list: Integration[] }>({
  list: [
    {
      id: 'openai',
      name: 'OpenAI',
      mark: 'AI',
      role: 'Reasoning and engineering intelligence for every agent.',
      status: 'connected',
      settled: 'connected',
      account: 'org-buildsetgrow / bsg-engineering-os',
      lastSuccess: 'Jun 12, 11:29',
      capabilities: ['Responses API with tool calls', 'Prompt caching on shared contracts', 'Batch API for qualification suites', 'Embeddings for semantic source retrieval'],
      scopes: [
        { name: 'model.request', level: 'write' },
        { name: 'files', level: 'write' },
        { name: 'fine_tuning', level: 'none' },
        { name: 'billing', level: 'read' },
      ],
      errors: [{ message: '429 rate limit on gpt-4.1 (Synq · fe-07)', at: 'Jun 12, 09:14', resolved: 'Retried after 4s backoff · succeeded' }],
      config: [
        { id: 'routing', label: 'Model routing policy', hint: 'Defined in Engineering Standards', kind: 'select', value: 'Complexity-tiered', options: ['Complexity-tiered', 'Economy first', 'Strong only'] },
        { id: 'cache', label: 'Prompt caching', kind: 'toggle', value: true },
        { id: 'cap', label: 'Key-level monthly cap', hint: 'Mirrors the organization hard stop', kind: 'text', value: '$4,000', locked: true },
      ],
    },
    {
      id: 'github',
      name: 'GitHub',
      mark: 'GH',
      role: 'Source control, isolated agent branches and pull requests.',
      status: 'connected',
      settled: 'connected',
      account: 'buildsetgrow (GitHub App)',
      lastSuccess: 'Jun 12, 11:28',
      capabilities: ['Create repositories from template', 'Isolated branch per assignment', 'Commit targeted diffs and open pull requests', 'Read check runs for qualification evidence'],
      scopes: [
        { name: 'contents', level: 'write' },
        { name: 'pull_requests', level: 'write' },
        { name: 'checks', level: 'read' },
        { name: 'main branch merge', level: 'gated' },
        { name: 'administration', level: 'none' },
      ],
      errors: [],
      config: [
        { id: 'prefix', label: 'Agent branch prefix', kind: 'text', value: 'agent/' },
        { id: 'repos', label: 'Repository access', kind: 'select', value: 'Selected (6 repos)', options: ['Selected (6 repos)', 'All repositories'] },
        { id: 'protect', label: 'Require operator approval to merge to main', kind: 'toggle', value: true, locked: true },
      ],
    },
    {
      id: 'supabase',
      name: 'Supabase',
      mark: 'SB',
      role: 'Databases, backend services and persistent application state.',
      status: 'degraded',
      settled: 'degraded',
      account: 'BuildSetGrow · 4 projects',
      lastSuccess: 'Jun 12, 10:41',
      capabilities: ['Create projects and database branches', 'Apply migrations to dev and staging', 'Deploy edge functions', 'Read schema for the canonical reference'],
      scopes: [
        { name: 'management_api', level: 'write' },
        { name: 'migrations: dev, staging', level: 'write' },
        { name: 'migrations: production', level: 'gated' },
        { name: 'auth.users data', level: 'none' },
      ],
      errors: [
        { message: 'Migration dry-run timed out on thepmnow-staging (0014_audit_index)', at: 'Jun 12, 10:52' },
        { message: 'Branch create failed: quota of 5 database branches reached', at: 'Jun 11, 22:07', resolved: 'Stale branch synq-be-02 removed automatically' },
      ],
      config: [
        { id: 'branching', label: 'Database branch per workstream', kind: 'toggle', value: true },
        { id: 'region', label: 'Default region', kind: 'select', value: 'us-east-1', options: ['us-east-1', 'us-west-2', 'eu-central-1'] },
        { id: 'prod', label: 'Production migrations need release authorization', kind: 'toggle', value: true, locked: true },
      ],
    },
    {
      id: 'vercel',
      name: 'Vercel',
      mark: 'VC',
      role: 'Preview environments and production deployment.',
      status: 'connected',
      settled: 'connected',
      account: 'team_buildsetgrow',
      lastSuccess: 'Jun 12, 11:22',
      capabilities: ['Preview deployment per pull request', 'Promote to staging', 'Production deployment after authorization', 'Sync environment variables from Supabase'],
      scopes: [
        { name: 'deployments: preview', level: 'write' },
        { name: 'deployments: staging', level: 'write' },
        { name: 'deployments: production', level: 'gated' },
        { name: 'domains', level: 'read' },
      ],
      errors: [],
      config: [
        { id: 'autopreview', label: 'Deploy previews on every agent PR', kind: 'toggle', value: true },
        { id: 'protect', label: 'Password-protect previews', kind: 'toggle', value: false },
        { id: 'prod', label: 'Production requires human release authorization', kind: 'toggle', value: true, locked: true },
      ],
    },
    {
      id: 'magic-patterns',
      name: 'Magic Patterns',
      mark: 'MP',
      role: 'Approved design prototypes, imported through supported mechanisms.',
      status: 'expiring',
      settled: 'connected',
      account: 'BuildSetGrow Design workspace',
      lastSuccess: 'Jun 12, 07:05',
      capabilities: ['Import approved prototypes by version', 'Read component source and design tokens', 'Pin design version to a project'],
      scopes: [
        { name: 'designs', level: 'read' },
        { name: 'components', level: 'read' },
        { name: 'designs: write', level: 'none' },
      ],
      errors: [{ message: 'Access token expires in 3 days — reconnect to renew', at: 'Jun 12, 07:05' }],
      config: [
        { id: 'approved', label: 'Import only designs marked approved', kind: 'toggle', value: true },
        { id: 'pin', label: 'Pin design version at intake', kind: 'toggle', value: true },
      ],
    },
  ],
})

const patch = (id: string, p: Partial<Integration> | ((i: Integration) => Partial<Integration>)) =>
  integrationStore.set((s) => ({ list: s.list.map((i) => (i.id === id ? { ...i, ...(typeof p === 'function' ? p(i) : p) } : i)) }))

function testConnection(id: string) {
  patch(id, { status: 'testing' })
  setTimeout(() => patch(id, (i) => ({ status: i.settled === 'connected' && i.errors.some((e) => !e.resolved && e.message.includes('expires')) ? 'expiring' : i.settled, lastSuccess: 'Just now' })), 900)
}

function connect(id: string) {
  patch(id, { status: 'connecting' })
  setTimeout(
    () => patch(id, (i) => ({ status: 'connected', settled: 'connected', lastSuccess: 'Just now', errors: i.errors.filter((e) => e.resolved) })),
    1100,
  )
}

function disconnect(id: string) {
  patch(id, { status: 'disconnected', settled: 'disconnected' })
}

function setConfig(id: string, configId: string, value: string | boolean) {
  patch(id, (i) => ({ config: i.config.map((c) => (c.id === configId ? { ...c, value } : c)) }))
}

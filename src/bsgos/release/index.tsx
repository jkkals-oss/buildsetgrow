import React, { useState } from 'react'
import { ArrowRight, Check, CircleSlash, ExternalLink, GitCommit, Lock, Rocket, RotateCcw, ShieldCheck, Undo2 } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { Button, Drawer, PageHeader, ProgressBar, SectionHeading, SimulatedTag, StatusBadge } from '../shared/bsg/ui'
import { navigate, type Route } from '../shared/bsg/router'
import { useApp } from '../shared/bsg/store'
import { shortDateTime, shortSha } from '../shared/bsg/format'
import {
  deploy,
  fixConfig,
  productionGates,
  rollback,
  signSecurity,
  stagingBlocker,
  useQual,
  type DeployTarget,
  type Deployment,
  type Gate,
  type ProjectQual,
} from '../shared/bsg/qualification/store'

type Props = Partial<typeof args> & { route?: Route }

export default function Release(props: Props) {
  const merged = { ...args, ...props }
  const pid = props.route?.projectId ?? merged.projectId
  const project = useApp((s) => s.projects.find((p) => p.id === pid))
  const q = useQual(pid)
  const [authOpen, setAuthOpen] = useState(false)

  const gates = productionGates(q)
  const gatesOpen = gates.filter((g) => !g.ok)
  const stagingReason = stagingBlocker(q)
  const mandatory = q.suites.filter((s) => s.mandatory)
  const accepted = mandatory.filter((s) => s.status === 'accepted').length
  const security = q.suites.find((s) => s.id === 'security')!
  const authz = q.suites.find((s) => s.id === 'authz')!
  const anyDeploying = (Object.values(q.deploy) as Deployment[]).some((d) => d.status === 'deploying')
  const prod = q.deploy.production
  const name = project?.name ?? 'Project'

  return (
    <AppShell>
      <PageHeader
        crumbs={[
          { label: 'Projects', to: { name: 'projects' } },
          { label: name, to: { name: 'project', projectId: pid } },
          { label: 'Release' },
        ]}
        title={
          <span className="flex flex-wrap items-center gap-2">
            Release {q.candidate}
            <span className="font-mono text-[13px] font-normal text-ink-2">{shortSha(q.commit)}</span>
          </span>
        }
        description="Promote the qualified candidate through preview and staging. Production stays locked until every required approval and qualification condition holds."
        actions={
          <Button icon={ShieldCheck} onClick={() => navigate({ name: 'qualification', projectId: pid })}>
            Qualification
          </Button>
        }
      />

      <div className="mx-auto grid max-w-[1240px] gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Pipeline — the primary surface */}
          <section>
            <SectionHeading title="Deployment" meta={<span className="inline-flex items-center gap-1.5">Vercel · Supabase <SimulatedTag /></span>} />
            <div className="overflow-hidden rounded-lg border border-line bg-surface">
              <Stage
                target="preview"
                title="Preview"
                d={q.deploy.preview}
                candidateCommit={q.commit}
                note="Per-candidate environment for review. No production data."
                action={
                  <Button size="sm" icon={RotateCcw} disabled={anyDeploying} onClick={() => deploy(pid, 'preview')}>
                    {q.deploy.preview.commit === q.commit ? 'Redeploy preview' : 'Deploy preview'}
                  </Button>
                }
              />
              <Stage
                target="staging"
                title="Staging"
                d={q.deploy.staging}
                candidateCommit={q.commit}
                note="Production-shaped data and migrations. Production readiness runs here."
                blocked={stagingReason}
                action={
                  <Button size="sm" icon={ArrowRight} disabled={!!stagingReason || anyDeploying} onClick={() => deploy(pid, 'staging')}>
                    {q.deploy.staging.status === 'live' && q.deploy.staging.commit === q.commit ? 'Redeploy staging' : 'Deploy to staging'}
                  </Button>
                }
              />
              <Stage
                target="production"
                title="Production"
                d={prod}
                candidateCommit={q.commit}
                note="Requires human release authorization."
                action={
                  prod.status === 'live' ? (
                    <Button size="sm" variant="danger" icon={Undo2} onClick={() => rollback(pid)}>
                      Roll back
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="primary"
                      icon={gatesOpen.length ? Lock : Rocket}
                      disabled={gatesOpen.length > 0 || anyDeploying}
                      onClick={() => setAuthOpen(true)}
                      title={gatesOpen.length ? gatesOpen.map((g) => g.label).join(' · ') : undefined}
                    >
                      Authorize release
                    </Button>
                  )
                }
              >
                {prod.status !== 'live' && prod.status !== 'deploying' && <GateList gates={gates} pid={pid} />}
              </Stage>
            </div>
          </section>

          {/* Migrations */}
          <section>
            <SectionHeading title="Database migrations" meta="Supabase · forward-only in production" />
            <div className="overflow-x-auto rounded-lg border border-line bg-surface">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-line bg-subtle/60 text-2xs text-ink-2">
                    <th className="h-8 px-3 text-left font-medium">Migration</th>
                    <th className="h-8 px-3 text-left font-medium">Rollback</th>
                    <th className="h-8 px-3 text-left font-medium">Staging</th>
                    <th className="h-8 px-3 text-left font-medium">Production</th>
                  </tr>
                </thead>
                <tbody>
                  {q.migrations.map((m) => (
                    <tr key={m.id} className="border-b border-line last:border-b-0">
                      <td className="h-10 px-3">
                        <span className="font-mono text-xs text-ink-3">{m.id}</span> <span className="font-mono text-xs">{m.name}</span>
                      </td>
                      <td className="px-3 text-xs text-ink-2">{m.reversible ? 'Down migration verified' : 'Irreversible · backup restore'}</td>
                      <td className="px-3">{m.staging ? <StatusBadge tone="ok" label="Applied" /> : <StatusBadge tone="idle" label="Pending" />}</td>
                      <td className="px-3">{m.production ? <StatusBadge tone="ok" label="Applied" /> : <StatusBadge tone="idle" label="Pending" />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Configuration */}
          <section>
            <SectionHeading title="Configuration verification" meta="Checked against release manifest; values never displayed" />
            <div className="overflow-x-auto rounded-lg border border-line bg-surface">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-line bg-subtle/60 text-2xs text-ink-2">
                    <th className="h-8 px-3 text-left font-medium">Key</th>
                    <th className="h-8 w-20 px-3 text-center font-medium">Preview</th>
                    <th className="h-8 w-20 px-3 text-center font-medium">Staging</th>
                    <th className="h-8 w-24 px-3 text-center font-medium">Production</th>
                  </tr>
                </thead>
                <tbody>
                  {q.config.map((c) => (
                    <tr key={c.key} className={`border-b border-line last:border-b-0 ${c.production ? '' : 'bg-warn-soft/40'}`}>
                      <td className="px-3 py-2">
                        <div className="font-mono text-xs">{c.key}</div>
                        {c.note && (
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-2xs text-warn">
                            {c.note}
                            <button type="button" onClick={() => fixConfig(pid, c.key)} className="font-medium text-accent-strong underline-offset-2 hover:underline">
                              Apply manifest value
                            </button>
                          </div>
                        )}
                      </td>
                      <CheckCell ok={c.preview} />
                      <CheckCell ok={c.staging} />
                      <CheckCell ok={c.production} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Rollback */}
          <section>
            <SectionHeading title="Rollback plan" meta="Drilled on staging by Production readiness" />
            <ol className="flex flex-col divide-y divide-line rounded-lg border border-line bg-surface">
              {ROLLBACK.map((r, i) => (
                <li key={r.step} className="flex gap-3 px-4 py-2.5">
                  <span className="w-4 shrink-0 text-right tabular-nums text-ink-3">{i + 1}</span>
                  <div className="min-w-0">
                    <div className="font-medium">{r.step}</div>
                    <div className="text-xs text-ink-2">{r.detail}</div>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Facts rail */}
        <aside className="flex min-w-0 flex-col gap-6">
          <section>
            <SectionHeading title="Release candidate" />
            <dl className="flex flex-col divide-y divide-line rounded-lg border border-line bg-surface text-xs">
              <Fact k="Candidate" v={<span className="inline-flex items-center gap-1.5">{q.candidate} <StatusBadge tone={q.acceptance ? 'ok' : 'warn'} label={q.acceptance ? 'Approved' : 'Not yet approved'} /></span>} />
              <Fact k="Integrated commit" v={<span className="inline-flex items-center gap-1 font-mono"><GitCommit size={12} className="text-ink-3" />{shortSha(q.commit)}</span>} />
              <Fact k="Branch" v={<span className="font-mono">{q.branch}</span>} />
              <Fact k="Repository" v={<span className="font-mono">{project?.repo ?? `buildsetgrow/${pid}`}</span>} />
              <Fact k="Deployment target" v={<span>Vercel <span className="font-mono">bsg/{pid}</span> · Supabase <span className="font-mono">{pid}-prod</span></span>} />
              <Fact
                k="Preview"
                v={
                  <a className="inline-flex items-center gap-1 font-mono text-run hover:underline" href="#" onClick={(e) => e.preventDefault()}>
                    {q.deploy.preview.url} <ExternalLink size={11} />
                  </a>
                }
              />
            </dl>
          </section>

          <section>
            <SectionHeading title="Qualification" actions={<button type="button" onClick={() => navigate({ name: 'qualification', projectId: pid })} className="text-xs text-accent-strong hover:underline">Open</button>} />
            <div className="rounded-lg border border-line bg-surface p-3">
              <div className="flex items-baseline justify-between">
                <span className="text-lg font-semibold tabular-nums">
                  {accepted}/{mandatory.length}
                </span>
                <span className="text-xs text-ink-2">mandatory suites accepted</span>
              </div>
              <ProgressBar className="mt-2" value={accepted / mandatory.length} tone={accepted === mandatory.length ? 'ok' : 'warn'} />
              <ul className="mt-3 flex flex-col gap-1.5 text-xs">
                {q.suites
                  .filter((s) => s.status !== 'accepted')
                  .map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-2">
                      <span className="truncate text-ink-2">{s.name}</span>
                      <StatusBadge status={s.status} label={s.status === 'review' ? 'Needs decision' : undefined} />
                    </li>
                  ))}
              </ul>
              <div className="mt-3 border-t border-line pt-2 text-xs text-ink-2">
                {q.acceptance ? `Accepted by ${q.acceptance.by}, ${shortDateTime(q.acceptance.at)}` : 'Operator acceptance not recorded'}
              </div>
            </div>
          </section>

          <section>
            <SectionHeading title="Security disposition" />
            <div className="rounded-lg border border-line bg-surface p-3 text-xs">
              <div className="flex flex-col gap-1.5">
                <Row k="Security suite" v={<StatusBadge status={security.status} />} />
                <Row k="Authorization boundaries" v={<StatusBadge status={authz.status} />} />
                <Row k="Open high/critical" v={<span className="tabular-nums">{authz.status === 'failed' ? authz.findings.filter((f) => f.severity !== 'low' && f.severity !== 'medium').length : 0}</span>} />
                <Row k="Accepted low findings" v="2 · expire Jul 12" />
              </div>
              <div className="mt-3 border-t border-line pt-3">
                {q.securitySigned ? (
                  <span className="inline-flex items-center gap-1.5 text-ok">
                    <Check size={13} /> Disposition signed
                  </span>
                ) : (
                  <Button size="sm" className="w-full" icon={ShieldCheck} disabled={security.status !== 'accepted' || authz.status !== 'accepted'} onClick={() => signSecurity(pid)}>
                    Sign security disposition
                  </Button>
                )}
                {!q.securitySigned && authz.status !== 'accepted' && <p className="mt-1.5 text-2xs text-ink-3">Available once Authorization boundaries passes.</p>}
              </div>
            </div>
          </section>

          <section>
            <SectionHeading title="Known limitations" meta={`${LIMITS.length}`} />
            <ul className="flex flex-col gap-2 text-xs text-ink-2">
              {LIMITS.map((l) => (
                <li key={l} className="flex gap-2">
                  <span className="mt-[6px] size-1 shrink-0 rounded-full bg-ink-3" />
                  {l}
                </li>
              ))}
            </ul>
          </section>

          {q.log.length > 0 && (
            <section>
              <SectionHeading title="Release log" />
              <ul className="flex flex-col gap-2 text-xs">
                {q.log.slice(0, 8).map((l, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="w-14 shrink-0 tabular-nums text-ink-3">{new Date(l.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span>
                    <span className="text-ink-2">{l.text}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      <AuthorizeDrawer
        open={authOpen}
        q={q}
        name={name}
        onClose={() => setAuthOpen(false)}
        onConfirm={() => {
          setAuthOpen(false)
          deploy(pid, 'production')
        }}
      />
    </AppShell>
  )
}

export const args = {
  projectId: 'synq',
}

export const argTypes = {
  projectId: { control: 'select', options: ['synq', 'thepmnow', 'adaptihire', 'barrelhopper'] },
}

/* ── Pieces ──────────────────────────────────────────────────── */

const LIMITS = [
  'Multi-city itineraries may return no savings recommendation where one exists (AI quality residual).',
  'Plaid institution coverage is US-only in this release.',
  'Two flaky regression tests quarantined (TD-14).',
]

const ROLLBACK = [
  { step: 'Revert Vercel alias to previous production build', detail: 'Instant; previous build retained for 14 days.' },
  { step: 'Disable ledger export route via feature flag', detail: 'flag ledger_export_v2 off; no deploy needed.' },
  { step: 'Down-migrate 0043 and 0042', detail: 'Verified on staging. 0044 stays: column is additive and nullable.' },
  { step: 'Notify operator and open incident decision', detail: 'Release Engineer posts evidence to the Decisions register.' },
]

const STAGE_TONE: Record<Deployment['status'], { tone: 'ok' | 'run' | 'idle' | 'err'; label: string }> = {
  idle: { tone: 'idle', label: 'Not deployed' },
  deploying: { tone: 'run', label: 'Deploying' },
  live: { tone: 'ok', label: 'Live' },
  'rolled-back': { tone: 'err', label: 'Rolled back' },
}

function Stage({
  title,
  d,
  candidateCommit,
  note,
  action,
  blocked,
  children,
}: {
  target: DeployTarget
  title: string
  d: Deployment
  candidateCommit: string
  note: string
  action: React.ReactNode
  blocked?: string | null
  children?: React.ReactNode
}) {
  const meta = STAGE_TONE[d.status]
  const stale = d.status === 'live' && d.commit && d.commit !== candidateCommit
  return (
    <div className="border-b border-line px-4 py-4 last:border-b-0">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">{title}</h3>
            <StatusBadge tone={stale ? 'warn' : meta.tone} label={stale ? 'Behind candidate' : meta.label} />
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-ink-2">
            <span className="font-mono">{d.url}</span>
            {d.commit && <span className="font-mono text-ink-3">{shortSha(d.commit)}</span>}
            {d.at && d.status !== 'deploying' && <span className="text-ink-3">{shortDateTime(d.at)}</span>}
          </div>
          <p className="mt-1 text-2xs text-ink-3">{note}</p>
        </div>
        <div className="shrink-0">{action}</div>
      </div>
      {d.status === 'deploying' && (
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-2xs text-ink-2">
            <span>{d.step}</span>
            <span className="tabular-nums">{Math.round(d.progress * 100)}%</span>
          </div>
          <ProgressBar value={d.progress} tone="run" />
        </div>
      )}
      {blocked && d.status !== 'deploying' && (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-warn">
          <CircleSlash size={13} className="mt-px shrink-0" />
          {blocked}
        </p>
      )}
      {children}
    </div>
  )
}

function GateList({ gates, pid }: { gates: Gate[]; pid: string }) {
  const open = gates.filter((g) => !g.ok).length
  return (
    <div className="mt-3 rounded-md border border-line bg-canvas/60">
      <div className="border-b border-line px-3 py-2 text-xs font-medium">
        {open ? `Production locked: ${open} of ${gates.length} conditions unmet` : 'All conditions met. Authorization is the last step.'}
      </div>
      <ul className="flex flex-col divide-y divide-line">
        {gates.map((g) => (
          <li key={g.id} className="flex items-start gap-2.5 px-3 py-2">
            <span className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full ${g.ok ? 'bg-ok text-white' : 'border border-line-strong bg-surface text-ink-3'}`}>
              {g.ok ? <Check size={10} strokeWidth={3} /> : <Lock size={8} strokeWidth={2.5} />}
            </span>
            <div className="min-w-0 flex-1">
              <div className={g.ok ? 'text-ink' : 'font-medium text-ink'}>{g.label}</div>
              <div className="text-2xs text-ink-2">{g.reason}</div>
            </div>
            {g.action && (
              <button type="button" onClick={() => navigate({ name: g.action!.to, projectId: pid })} className="shrink-0 text-xs text-accent-strong hover:underline">
                {g.action.label}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function CheckCell({ ok }: { ok: boolean }) {
  return <td className="px-3 text-center">{ok ? <Check size={14} className="inline text-ok" /> : <span className="text-xs font-medium text-warn">Mismatch</span>}</td>
}

function Fact({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 px-3 py-2">
      <dt className="text-ink-3">{k}</dt>
      <dd className="min-w-0 break-words text-ink">{v}</dd>
    </div>
  )
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-ink-2">{k}</span>
      {v}
    </div>
  )
}

function AuthorizeDrawer({ open, q, name, onClose, onConfirm }: { open: boolean; q: ProjectQual; name: string; onClose: () => void; onConfirm: () => void }) {
  const [ack, setAck] = useState(false)
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Authorize ${name} ${q.candidate} for production`}
      subtitle={<span className="font-mono">{shortSha(q.commit)} → {q.deploy.production.url}</span>}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" icon={Rocket} disabled={!ack} onClick={onConfirm}>
            Authorize & release
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <p className="text-ink-2">
          This is a consequential decision and is recorded in the Decisions register under your name. The Release Engineer will promote the staging build, apply 3 migrations and shift traffic in two steps, halting on any failed health check.
        </p>
        <dl className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <dt className="text-ink-3">Qualification</dt>
            <dd className="mt-0.5">{q.acceptance ? `Accepted by ${q.acceptance.by}` : '—'}</dd>
          </div>
          <div>
            <dt className="text-ink-3">Security</dt>
            <dd className="mt-0.5">Disposition signed</dd>
          </div>
          <div>
            <dt className="text-ink-3">Staging</dt>
            <dd className="mt-0.5 font-mono">{q.deploy.staging.commit ? shortSha(q.deploy.staging.commit) : '—'}</dd>
          </div>
          <div>
            <dt className="text-ink-3">Irreversible changes</dt>
            <dd className="mt-0.5">Migration 0044 (additive)</dd>
          </div>
        </dl>
        <div>
          <div className="mb-2 text-sm font-semibold">Known limitations shipping</div>
          <ul className="flex flex-col gap-1.5 text-xs text-ink-2">
            {LIMITS.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
        <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line p-3">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 accent-[var(--color-accent)]" />
          <span className="text-xs">I have reviewed the rollback plan and accept the known limitations for this release.</span>
        </label>
        <p className="flex items-center gap-1.5 text-2xs text-ink-3">
          <SimulatedTag /> Deployment is simulated in this prototype.
        </p>
      </div>
    </Drawer>
  )
}

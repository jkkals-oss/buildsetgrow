import React, { useMemo, useState } from 'react'
import { AlertTriangle, ArrowRight, Check, CircleDashed, FileCode2, GitBranch, Lock, X } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { Button, PageHeader, ProgressBar, SectionHeading, SimulatedTag, StatusBadge, StatusDot, WORK_STATUS, budgetTone } from '../shared/bsg/ui'
import { navigate, type Route } from '../shared/bsg/router'
import { useApp } from '../shared/bsg/store'
import { shortDateTime, tokens, usd } from '../shared/bsg/format'
import { WS, detailFor, type Assignment } from '../shared/bsg/data/engineering'
import { assignmentKey, unmetDeps, useEng } from '../shared/bsg/engineering'

import { ActionDrawer, type ActionMode } from './components/ActionDrawer'
import { Timeline } from './components/Timeline'
import { ApplicablePolicies } from '../shared/bsg/governance/ApplicablePolicies'
import { useAssignmentPolicies, useEnforcementEvents } from '../shared/bsg/data/policies'
import { Tabs } from '../shared/bsg/ui'

type Props = Partial<typeof args> & { route?: Route }

export default function AssignmentDetail(props: Props) {
  const { projectId: argProject, assignmentId: argId, route } = { ...args, ...props }
  const projectId = route?.projectId ?? argProject
  const id = route?.assignmentId ?? argId
  return <AssignmentView key={`${projectId}/${id}`} projectId={projectId} id={id} />
}

function AssignmentView({ projectId, id }: { projectId: string; id: string }) {
  const project = useApp((s) => s.projects.find((p) => p.id === projectId) ?? s.projects[0])
  const all = useEng((s) => s.assignments)
  const list = useMemo(() => all.filter((a) => a.projectId === project.id), [all, project.id])
  const a = list.find((x) => x.id === id) ?? list[0]
  const detail = detailFor(a)
  const k = assignmentKey(project.id, a.id)
  const extra = useEng((s) => s.extraTimeline[k])
  const amended = useEng((s) => s.scopeAmendments[k])
  const decisions = useEng((s) => s.decisions).filter((d) => d.projectId === project.id && d.refs.includes(a.id))
  const justReleased = useEng((s) => s.justReleased)
  const [mode, setMode] = useState<ActionMode | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const [view, setView] = useState('detail')
  const policyEvents = useEnforcementEvents().filter((e) => e.projectId === project.id && e.assignmentId === a.id && (e.outcome === 'blocked' || e.outcome === 'held')).length

  const waiting = unmetDeps(a, list)
  const downstream = list.filter((x) => x.deps.includes(a.id))
  const paused = a.status === 'blocked' && a.note === 'Paused by operator.'
  const canApprove = a.status === 'review' || (a.status === 'blocked' && !paused)
  const scope = amended ?? detail.scope
  const go = (assignmentId: string) => navigate({ name: 'assignment', projectId: project.id, assignmentId })

  return (
    <AppShell>
      <PageHeader
        crumbs={[
          { label: 'Projects', to: { name: 'projects' } },
          { label: project.name, to: { name: 'project', projectId: project.id } },
          { label: 'Engineering', to: { name: 'project', projectId: project.id, tab: 'engineering' } },
          { label: a.id },
        ]}
        title={
          <span className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-base font-medium text-ink-3">{a.id}</span>
            {a.title}
            <StatusBadge status={a.status} label={paused ? 'Paused' : undefined} />
          </span>
        }
        description={
          <span>
            {WS[a.ws].name} · <span className="font-mono text-xs">{a.agent}</span> on <span className="font-mono text-xs">{a.model}</span>
          </span>
        }
        actions={
          <>
            <Button variant="approve" icon={Check} disabled={!canApprove} onClick={() => setMode('approve')}>
              Approve
            </Button>
            <Button disabled={a.status === 'accepted' || a.status === 'queued'} onClick={() => setMode('correct')}>
              Request correction
            </Button>
            <Button variant="danger" icon={X} disabled={a.status === 'accepted' || a.status === 'queued'} onClick={() => setMode('reject')}>
              Reject
            </Button>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-1 pb-3">
          <Button size="sm" variant="ghost" onClick={() => setMode('scope')} disabled={a.status === 'accepted'}>
            Amend scope
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setMode('reassign')} disabled={a.status === 'accepted'}>
            Reassign
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setMode('spend')} disabled={a.status === 'accepted'}>
            Authorize additional expenditure
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setMode('pause')} disabled={a.status !== 'executing' && !paused}>
            {paused ? 'Resume execution' : 'Pause execution'}
          </Button>
        </div>
        <Tabs
          value={view}
          onChange={setView}
          items={[
            { id: 'detail', label: 'Assignment' },
            { id: 'policies', label: 'Applicable Policies', count: policyEvents || undefined, tone: 'warn' },
          ]}
        />
      </PageHeader>

      <div className="px-4 py-5 sm:px-6">
        {(a.action || flash) && (
          <div
            className={`mb-5 flex flex-wrap items-start gap-3 rounded-lg border px-4 py-3 ${
              flash ? 'border-ok/25 bg-ok-soft' : a.status === 'failed' ? 'border-err/25 bg-err-soft' : 'border-warn/25 bg-warn-soft'
            }`}
          >
            {flash ? <Check size={16} className="mt-0.5 text-ok" /> : <AlertTriangle size={16} className={`mt-0.5 ${a.status === 'failed' ? 'text-err' : 'text-warn'}`} />}
            <div className="min-w-0 flex-1">
              <div className="font-medium">{flash ?? a.action}</div>
              {!flash && a.note && <div className="mt-0.5 text-xs text-ink-2">{a.note}</div>}
              {flash && justReleased.length > 0 && (
                <div className="mt-0.5 text-xs text-ink-2">
                  Orchestrator released{' '}
                  {justReleased.map((r, i) => (
                    <React.Fragment key={r}>
                      {i > 0 && ', '}
                      <button type="button" onClick={() => go(r)} className="font-mono text-accent-strong hover:underline">
                        {r}
                      </button>
                    </React.Fragment>
                  ))}{' '}
                  — their dependencies are now satisfied.
                </div>
              )}
            </div>
            {flash && (
              <button type="button" onClick={() => setFlash(null)} className="text-xs text-ink-2 hover:text-ink">
                Dismiss
              </button>
            )}
          </div>
        )}

        {view === 'policies' ? (
          <AssignmentPolicies a={a} projectId={project.id} />
        ) : (
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-8">
            <section>
              <SectionHeading title="Objective" />
              <p className="max-w-3xl text-[14px] leading-relaxed">{detail.objective}</p>
            </section>

            <section className="grid gap-6 md:grid-cols-2">
              <div>
                <SectionHeading title="Scope" meta={amended ? 'Amended by operator' : undefined} />
                <ul className="space-y-1.5">
                  {scope.map((s) => (
                    <li key={s} className="flex gap-2 text-[13px]">
                      <span className="mt-[7px] size-1 shrink-0 rounded-full bg-ink-3" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <SectionHeading title="Restrictions" />
                <ul className="space-y-1.5">
                  {detail.restrictions.map((s) => (
                    <li key={s} className="flex gap-2 text-[13px] text-ink-2">
                      <Lock size={12} className="mt-[3px] shrink-0 text-ink-3" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section>
              <SectionHeading
                title="Acceptance criteria"
                meta={`${detail.acceptance.filter((c) => c.met).length} of ${detail.acceptance.length} evidenced`}
              />
              <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
                {detail.acceptance.map((c) => (
                  <li key={c.text} className="flex flex-wrap items-start gap-x-3 gap-y-1 px-4 py-2.5">
                    <CriterionMark met={c.met} />
                    <span className="min-w-0 flex-1 basis-60 text-[13px]">{c.text}</span>
                    <span className="text-xs text-ink-3">{c.evidence ?? (c.met === null ? 'Not yet evaluated' : '')}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <SectionHeading title="Test and evaluation results" meta="Deterministic tests run before AI evaluation" />
              {detail.evals.length === 0 ? (
                <p className="text-xs text-ink-3">No results yet — the assignment has not started.</p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-line bg-surface">
                  <table className="w-full text-[13px]">
                    <thead>
                      <tr className="border-b border-line bg-subtle/60 text-left text-2xs text-ink-2">
                        <th className="h-8 px-3 font-medium">Suite</th>
                        <th className="px-3 font-medium">Evaluator</th>
                        <th className="px-3 text-right font-medium">Passed</th>
                        <th className="px-3 text-right font-medium">Failed</th>
                        <th className="px-3 text-right font-medium">Skipped</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.evals.map((e) => (
                        <tr key={e.suite} className="border-b border-line last:border-0">
                          <td className="h-10 px-3">{e.suite}</td>
                          <td className="px-3 font-mono text-2xs text-ink-2">{e.evaluator}</td>
                          <td className="px-3 text-right tabular-nums text-ok">{e.passed}</td>
                          <td className={`px-3 text-right tabular-nums ${e.failed ? 'font-medium text-err' : 'text-ink-3'}`}>{e.failed}</td>
                          <td className="px-3 text-right tabular-nums text-ink-3">{e.skipped}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section>
              <SectionHeading title="Execution timeline" meta="Material activity only" actions={<SimulatedTag />} />
              <p className="mb-3 text-xs text-ink-3">Concise decision summaries, evidence, actions and outcomes. Private model reasoning is not retained or shown.</p>
              <Timeline entries={[...detail.timeline, ...(extra ?? [])]} />
            </section>

            <section>
              <SectionHeading title="Outputs and artifacts" />
              {detail.outputs.length === 0 ? (
                <p className="text-xs text-ink-3">No artifacts yet.</p>
              ) : (
                <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
                  {detail.outputs.map((o) => (
                    <li key={o.ref} className="flex flex-wrap items-center gap-x-4 gap-y-0.5 px-4 py-2.5">
                      <span className="w-24 shrink-0 text-xs text-ink-3">{o.kind}</span>
                      <span className="min-w-0 flex-1 text-[13px]">{o.label}</span>
                      <span className="truncate font-mono text-2xs text-ink-2">{o.ref}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="min-w-0 space-y-7">
            <SideBlock title="Execution">
              <Field label="Agent" value={<span className="font-mono text-xs">{a.agent}</span>} />
              <Field label="Model" value={<span className="font-mono text-xs">{a.model}</span>} />
              <Field label="Working branch" value={<span className="flex items-center gap-1 font-mono text-2xs"><GitBranch size={11} className="shrink-0 text-ink-3" /><span className="truncate">{a.branch}</span></span>} />
              <Field label="Latest commit" value={a.commit ? <span className="font-mono text-2xs">{a.commit.sha}</span> : '—'} />
              <Field label="Attempts" value={`${a.attempts} of ${a.maxAttempts}`} tone={a.attempts >= a.maxAttempts - 1 && a.status === 'failed' ? 'text-err' : undefined} />
            </SideBlock>

            <SideBlock title="Budget" meta={<SimulatedTag />}>
              <div className="flex items-baseline justify-between">
                <span className="text-lg font-semibold tabular-nums">{usd(a.costUsd)}</span>
                <span className="text-xs text-ink-3">of {usd(a.budgetUsd)} authorized</span>
              </div>
              <ProgressBar className="mt-1.5" value={a.budgetUsd ? a.costUsd / a.budgetUsd : 0} tone={budgetTone(a.costUsd, a.budgetUsd)} />
              <div className="mt-2 text-2xs text-ink-3">{tokens(a.tokens)} tokens consumed</div>
              {detail.attemptsLog.length > 0 && (
                <ul className="mt-3 space-y-1 border-t border-line pt-2">
                  {detail.attemptsLog.map((l) => (
                    <li key={l.n} className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="text-ink-2">
                        Attempt {l.n} · <span className={l.outcome.startsWith('Failed') ? 'text-err' : ''}>{l.outcome}</span>
                      </span>
                      <span className="tabular-nums text-ink-3">{usd(l.costUsd)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </SideBlock>

            <SideBlock title="Dependencies" meta={waiting.length ? <span className="text-warn">Waiting on {waiting.length}</span> : a.deps.length ? 'All satisfied' : 'Independent'}>
              <DepRows ids={a.deps} list={list} onOpen={go} empty="No upstream dependencies." />
              <div className="mb-1 mt-3 text-2xs font-medium text-ink-2">Unlocks</div>
              <DepRows ids={downstream.map((d) => d.id)} list={list} onOpen={go} empty="Nothing downstream." />
            </SideBlock>

            <SideBlock title="Authorized repository paths">
              <ul className="space-y-1">
                {detail.paths.map((p) => (
                  <li key={p} className="font-mono text-2xs text-ink-2">{p}</li>
                ))}
              </ul>
            </SideBlock>

            <SideBlock title="Relevant source files" meta="Context pack">
              <ul className="space-y-1">
                {detail.files.map((f) => (
                  <li key={f.path} className="flex items-center gap-2 text-2xs">
                    <FileCode2 size={12} className="shrink-0 text-ink-3" />
                    <span className="min-w-0 flex-1 truncate font-mono text-ink-2">{f.path}</span>
                    <span className="shrink-0 text-ink-3">{f.role === 'owned' ? 'owns' : f.role}</span>
                  </li>
                ))}
              </ul>
            </SideBlock>

            <SideBlock title="Architectural contracts">
              <ul className="space-y-1">
                {detail.contracts.map((c) => (
                  <li key={c.id} className="flex justify-between gap-2 text-xs">
                    <span>{c.name}</span>
                    <span className="font-mono text-2xs text-ink-3">{c.version}</span>
                  </li>
                ))}
              </ul>
            </SideBlock>

            <SideBlock title="Reusable capabilities available">
              <ul className="space-y-1">
                {detail.capabilities.map((c) => (
                  <li key={c.name} className="flex items-center justify-between gap-2 text-xs">
                    <button type="button" onClick={() => navigate({ name: 'capabilities' })} className="truncate text-left hover:text-accent-strong">
                      {c.name} <span className="font-mono text-2xs text-ink-3">@{c.version}</span>
                    </button>
                    <span className={`shrink-0 text-2xs ${c.used ? 'text-ok' : 'text-ink-3'}`}>{c.used ? 'In use' : 'Available'}</span>
                  </li>
                ))}
              </ul>
            </SideBlock>

            <SideBlock title="Management decisions">
              {decisions.length === 0 ? (
                <p className="text-xs text-ink-3">None recorded.</p>
              ) : (
                <ul className="space-y-2.5">
                  {decisions.map((d) => (
                    <li key={d.id}>
                      <div className="text-2xs text-ink-3">
                        <span className="font-mono">{d.id}</span> · {d.by} · {shortDateTime(d.at)}
                      </div>
                      <div className="text-[13px] font-medium leading-snug">{d.title}</div>
                      <div className="text-xs text-ink-2">{d.summary}</div>
                    </li>
                  ))}
                </ul>
              )}
            </SideBlock>
          </aside>
        </div>
        )}
      </div>

      <ActionDrawer
        mode={mode}
        assignment={a}
        projectId={project.id}
        scope={scope}
        paused={paused}
        downstream={downstream.map((d) => d.id)}
        onClose={() => setMode(null)}
        onDone={(msg) => {
          setMode(null)
          setFlash(msg)
        }}
      />
    </AppShell>
  )
}

function AssignmentPolicies({ a, projectId }: { a: Assignment; projectId: string }) {
  const role = WS[a.ws].role
  const policies = useAssignmentPolicies(a.id, role, projectId)
  return <ApplicablePolicies policies={policies} projectId={projectId} assignmentId={a.id} scopeLabel={`${a.id} (${WS[a.ws].name.toLowerCase()} assignment, ${role})`} />
}

function CriterionMark({ met }: { met: boolean | null }) {
  if (met === true) return <Check size={14} className="mt-0.5 shrink-0 text-ok" />
  if (met === false) return <X size={14} className="mt-0.5 shrink-0 text-err" />
  return <CircleDashed size={14} className="mt-0.5 shrink-0 text-ink-3" />
}

function SideBlock({ title, meta, children }: { title: string; meta?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-2 border-b border-line pb-1.5">
        <h3 className="text-xs font-semibold">{title}</h3>
        {meta && <span className="text-2xs text-ink-3">{meta}</span>}
      </div>
      {children}
    </section>
  )
}

function Field({ label, value, tone }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-0.5 text-xs">
      <span className="shrink-0 text-ink-3">{label}</span>
      <span className={`min-w-0 truncate text-right ${tone ?? 'text-ink'}`}>{value}</span>
    </div>
  )
}

function DepRows({ ids, list, onOpen, empty }: { ids: string[]; list: Assignment[]; onOpen: (id: string) => void; empty: string }) {
  if (!ids.length) return <p className="text-xs text-ink-3">{empty}</p>
  return (
    <ul className="space-y-0.5">
      {ids.map((id) => {
        const d = list.find((x) => x.id === id)
        return (
          <li key={id}>
            <button type="button" onClick={() => onOpen(id)} className="group flex w-full items-center gap-2 rounded px-1 py-1 text-left text-xs hover:bg-hover">
              <StatusDot tone={d ? WORK_STATUS[d.status].tone : 'idle'} className="!size-1.5 [&>span]:!size-1.5" />
              <span className="font-mono text-2xs text-ink-3">{id}</span>
              <span className="min-w-0 flex-1 truncate">{d?.title}</span>
              <ArrowRight size={11} className="shrink-0 text-ink-3 opacity-0 group-hover:opacity-100" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export const args = {
  projectId: 'synq',
  assignmentId: 'be-03',
}

export const argTypes = {
  projectId: { control: 'select', options: ['synq', 'thepmnow', 'adaptihire', 'barrelhopper'] },
  assignmentId: { control: 'select', options: ['be-03', 'int-02', 'db-03', 'fe-02', 'fe-04', 'ai-01'] },
}

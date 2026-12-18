import React from 'react'
import { ArrowRight, Bot, CheckCircle2 } from 'lucide-react'

import type { Project } from '../../shared/bsg/data/projects'
import { WORKSTREAMS, type Assignment } from '../../shared/bsg/data/engineering'
import { Button, ProgressBar, SectionHeading, StatusBadge, StatusDot, SimulatedTag } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'
import { shortDateTime, usd } from '../../shared/bsg/format'
import { acceptAssignment, byUrgency, currentAssignment, useEng, workstreamStatus } from '../../shared/bsg/engineering'
import { requirementsFor, traceStatus } from '../../shared/bsg/data/traceability'

function TraceSummary({ project, assignments, onOpen }: { project: Project; assignments: Assignment[]; onOpen: () => void }) {
  const reqs = requirementsFor(project.id, assignments)
  const st = reqs.map((r) => traceStatus(r, assignments))
  const active = st.filter((s) => s !== 'deferred').length
  const evidenced = st.filter((s) => s === 'covered').length
  const gaps = st.filter((s) => s === 'gap' || s === 'unevidenced' || s === 'failing').length
  return (
    <section>
      <SectionHeading
        title="PRD traceability"
        actions={
          <button type="button" onClick={onOpen} className="inline-flex items-center gap-1 text-xs font-medium text-accent-strong hover:text-accent">
            Requirement traceability <ArrowRight size={12} />
          </button>
        }
      />
      <button type="button" onClick={onOpen} className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-line bg-surface px-4 py-3 text-left transition-colors duration-150 hover:bg-subtle/70">
        <span className="min-w-[160px] flex-1">
          <span className="flex items-baseline justify-between text-xs text-ink-2">
            <span>Requirements evidenced by qualification</span>
            <span className="tabular-nums text-ink">
              {evidenced} / {active}
            </span>
          </span>
          <ProgressBar className="mt-1.5" value={active ? evidenced / active : 0} tone="ok" size="xs" />
        </span>
        <span className={`text-xs ${gaps ? 'text-warn' : 'text-ok'}`}>{gaps ? `${gaps} traceability gaps` : 'No gaps'}</span>
      </button>
    </section>
  )
}

type Props = { project: Project; assignments: Assignment[]; onOpenTab: (tab: string) => void }

export function OverviewTab({ project, assignments, onOpenTab }: Props) {
  const attention = assignments.filter((a) => a.action).sort(byUrgency)
  const activity = useEng((s) => s.activity).filter((e) => e.projectId === project.id).slice(0, 7)
  const decisions = useEng((s) => s.decisions).filter((d) => d.projectId === project.id).slice(0, 4)
  const justReleased = useEng((s) => s.justReleased)
  const open = (id: string) => navigate({ name: 'assignment', projectId: project.id, assignmentId: id })

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-8">
        <section>
          <SectionHeading
            title="Needs your decision"
            meta={attention.length ? `${attention.length} of ${assignments.length} assignments — everything else is proceeding autonomously` : undefined}
          />
          {attention.length === 0 ? (
            <div className="flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-4 text-ink-2">
              <CheckCircle2 size={16} className="text-ok" /> Nothing needs you. Agents are proceeding within budget and policy.
            </div>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
              {attention.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                  <div className="min-w-0 flex-1 basis-72">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={a.status} />
                      <span className="font-mono text-2xs text-ink-3">{a.id}</span>
                      <button type="button" onClick={() => open(a.id)} className="truncate font-medium hover:text-accent-strong">
                        {a.title}
                      </button>
                    </div>
                    <div className="mt-1 text-[13px] text-ink">{a.action}</div>
                    {a.note && <div className="mt-0.5 text-xs text-ink-3">{a.note}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    {a.status === 'review' && a.action?.startsWith('Accept') && (
                      <Button size="sm" variant="approve" onClick={() => acceptAssignment(project.id, a.id)}>
                        Accept
                      </Button>
                    )}
                    <Button size="sm" iconRight={ArrowRight} onClick={() => open(a.id)}>
                      Review
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {justReleased.length > 0 && (
            <div className="mt-2 flex items-center gap-2 rounded-md bg-run-soft px-3 py-2 text-xs text-run">
              <StatusDot tone="run" pulse />
              Orchestrator released {justReleased.join(', ')} — all their dependencies are now accepted.
              <button type="button" onClick={() => onOpenTab('dependencies')} className="ml-auto font-medium underline-offset-2 hover:underline">
                See graph
              </button>
            </div>
          )}
        </section>

        <TraceSummary project={project} assignments={assignments} onOpen={() => onOpenTab('traceability')} />

        <section>
          <SectionHeading
            title="Workstreams"
            meta="8 running in parallel"
            actions={
              <button type="button" onClick={() => onOpenTab('engineering')} className="inline-flex items-center gap-1 text-xs font-medium text-accent-strong hover:text-accent">
                Engineering detail <ArrowRight size={12} />
              </button>
            }
          />
          <div className="overflow-hidden rounded-lg border border-line bg-surface">
            {WORKSTREAMS.map((w) => {
              const list = assignments.filter((a) => a.ws === w.id)
              if (!list.length) return null
              const done = list.filter((a) => a.status === 'accepted').length
              const cur = currentAssignment(list)
              const st = workstreamStatus(list)
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => cur && open(cur.id)}
                  className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-line px-4 py-2.5 text-left transition-colors duration-150 last:border-b-0 hover:bg-subtle/70 md:grid-cols-[180px_minmax(0,1fr)_120px_110px]"
                >
                  <span className="truncate font-medium">{w.name}</span>
                  <span className="order-last col-span-2 min-w-0 truncate text-xs text-ink-2 md:order-none md:col-span-1">
                    <span className="font-mono text-ink-3">{cur?.id}</span> {cur?.title}
                  </span>
                  <span className="hidden items-center gap-2 md:flex">
                    <ProgressBar value={done / list.length} tone={done === list.length ? 'ok' : 'run'} size="xs" />
                    <span className="shrink-0 text-2xs tabular-nums text-ink-3">
                      {done}/{list.length}
                    </span>
                  </span>
                  <span className="justify-self-end">
                    <StatusBadge status={st} />
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      </div>

      <aside className="min-w-0 space-y-8">
        <section>
          <SectionHeading
            title="Product Manager"
            actions={
              <Button size="sm" icon={Bot} onClick={() => navigate({ name: 'manager', projectId: project.id })}>
                Open
              </Button>
            }
          />
          <p className="mb-3 text-xs text-ink-2">Latest management decisions. Routine ones are taken autonomously and recorded.</p>
          <ul className="space-y-3">
            {decisions.map((d) => (
              <li key={d.id} className="border-l-2 border-line pl-3">
                <div className="flex items-center gap-2 text-2xs text-ink-3">
                  <span className="font-mono">{d.id}</span>
                  <span>{d.authority === 'human' ? 'Human authority' : 'Autonomous'}</span>
                  <span>· {shortDateTime(d.at)}</span>
                </div>
                <div className="mt-0.5 text-[13px] font-medium leading-snug">{d.title}</div>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <SectionHeading
            title="Recent activity"
            actions={
              <span className="flex items-center gap-2">
                <SimulatedTag />
                <button type="button" onClick={() => onOpenTab('activity')} className="text-xs font-medium text-accent-strong hover:text-accent">
                  All
                </button>
              </span>
            }
          />
          <ul className="space-y-2.5">
            {activity.map((e) => (
              <li key={e.id} className="flex gap-2.5">
                <StatusDot tone={e.tone} className="mt-1.5" />
                <div className="min-w-0">
                  <div className="text-[13px] leading-snug">{e.text}</div>
                  <div className="text-2xs text-ink-3">
                    {e.actor} · {shortDateTime(e.at)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="text-xs text-ink-3">
          Assignment spend to date {usd(assignments.reduce((s, a) => s + a.costUsd, 0))}; remainder of project spend is orchestration and evaluation overhead.
        </section>
      </aside>
    </div>
  )
}

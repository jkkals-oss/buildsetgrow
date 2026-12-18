import React, { useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'

import { PHASES, PHASE_LABEL, type Phase, type Project } from '../../shared/bsg/data/projects'
import type { Assignment } from '../../shared/bsg/data/engineering'
import { MATCH_META, type PackageMatch, type ProjectContext } from '../../shared/bsg/data/commandCenter'
import { Drawer, SimulatedTag, StatusBadge, type Tone } from '../../shared/bsg/ui'

import { DependenciesTab } from './DependenciesTab'
import { FilesTab } from './SecondaryTabs'

type Props = { project: Project; ctx: ProjectContext; assignments: Assignment[]; onJump: (section: string) => void }

export function BuildPlanSection({ project, ctx, assignments, onJump }: Props) {
  const [drawer, setDrawer] = useState<'deps' | 'files' | null>(null)
  const current = PHASES.indexOf(project.phase)
  const hours = (m: PackageMatch) => ctx.packages.filter((p) => p.match === m).reduce((n, p) => n + p.hours, 0)
  const split = (['reuse', 'extend', 'new'] as PackageMatch[]).map((m) => ({ m, h: hours(m) }))
  const total = split.reduce((n, s) => n + s.h, 0) || 1

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <div className="mb-2 text-2xs font-medium text-ink-2">Plan by phase</div>
        <ol className="space-y-px">
          {PHASES.map((p, i) => {
            const st = phaseState(project, i, current)
            return (
              <li key={p} className="grid grid-cols-[20px_minmax(0,1fr)_auto] items-start gap-x-3 py-1.5">
                <span
                  className={`mt-px flex size-5 items-center justify-center rounded-full border text-2xs tabular-nums ${
                    st.tone === 'ok' ? 'border-ok bg-ok text-white' : i === current ? 'border-ink text-ink' : 'border-line-strong text-ink-3'
                  }`}
                >
                  {st.tone === 'ok' ? <Check size={11} strokeWidth={2.5} /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={`block text-[13px] ${i === current ? 'font-semibold' : 'text-ink-2'}`}>{PHASE_LABEL[p]}</span>
                  <span className="block text-xs text-ink-3">{PLAN[p](assignments)}</span>
                </span>
                <StatusBadge tone={st.tone} label={st.label} />
              </li>
            )
          })}
        </ol>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
          <LinkButton onClick={() => setDrawer('deps')}>Dependency graph</LinkButton>
          <LinkButton onClick={() => setDrawer('files')}>Contracts and file ownership</LinkButton>
        </div>
      </div>

      <div className="min-w-0">
        <div className="mb-2 flex items-center gap-1.5 text-2xs font-medium text-ink-2">
          Engineering effort by source <SimulatedTag />
        </div>
        <p className="mb-3 text-xs text-ink-2">
          The approved PRD and prototype were cross-referenced against the package registry before this plan was set.
        </p>
        <div className="flex h-2 overflow-hidden rounded-full bg-line">
          {split.map(({ m, h }) => (
            <span key={m} className={BAR[m]} style={{ width: `${(h / total) * 100}%` }} />
          ))}
        </div>
        <dl className="mt-3 divide-y divide-line">
          {split.map(({ m, h }) => {
            const n = ctx.packages.filter((p) => p.match === m).length
            return (
              <div key={m} className="flex items-center justify-between gap-3 py-2 text-xs">
                <dt className="flex items-center gap-2">
                  <span className={`size-2 rounded-sm ${BAR[m]}`} />
                  {MATCH_META[m].label}
                  <span className="text-ink-3">· {n} package{n === 1 ? '' : 's'}</span>
                </dt>
                <dd className="tabular-nums text-ink-2">
                  {h} h {m === 'new' ? 'to build' : 'avoided'}
                </dd>
              </div>
            )
          })}
        </dl>
        <LinkButton onClick={() => onJump('packages')}>See each package</LinkButton>
      </div>

      <Drawer open={drawer === 'deps'} onClose={() => setDrawer(null)} title="Dependency graph" subtitle={`${project.name} · assignment order the orchestrator follows`} width="max-w-[1040px]">
        <DependenciesTab project={project} assignments={assignments} />
      </Drawer>
      <Drawer open={drawer === 'files'} onClose={() => setDrawer(null)} title="Contracts and file ownership" subtitle={project.name} width="max-w-[960px]">
        <FilesTab project={project} assignments={assignments} />
      </Drawer>
    </div>
  )
}

const BAR: Record<PackageMatch, string> = { reuse: 'bg-ok', extend: 'bg-review', new: 'bg-accent' }

function LinkButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-accent-strong transition-colors duration-150 hover:text-accent">
      {children} <ArrowRight size={12} />
    </button>
  )
}

function phaseState(project: Project, i: number, current: number): { tone: Tone; label: string } {
  if (project.status === 'completed' || i < current) return { tone: 'ok', label: 'Complete' }
  if (i > current) return { tone: 'idle', label: 'Planned' }
  if (project.status === 'intervention' || project.status === 'blocked') return { tone: 'warn', label: 'Needs you' }
  if (project.status === 'paused') return { tone: 'idle', label: 'Paused' }
  return { tone: 'run', label: 'In progress' }
}

const count = (list: Assignment[], ws: string) => list.filter((a) => a.ws === ws).length

const PLAN: Record<Phase, (list: Assignment[]) => string> = {
  intake: () => 'PRD, prototype and engineering plan approved',
  architecture: (l) => `${count(l, 'arch')} architecture assignments · service boundaries and contracts`,
  engineering: (l) => `${l.filter((a) => a.ws !== 'arch' && a.ws !== 'qa').length} assignments across parallel workstreams`,
  integration: () => 'Merge to integration, contract tests, staging migrations',
  qualification: (l) => `${count(l, 'qa')} independent evaluation assignments`,
  release: () => 'Release conditions, then production on your authorization',
}

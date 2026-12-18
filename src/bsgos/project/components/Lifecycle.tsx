import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check } from 'lucide-react'

import { PHASES, PHASE_LABEL, type Phase, type Project } from '../../shared/bsg/data/projects'
import { StatusBadge, StatusDot, type Tone } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'
import type { Assignment } from '../../shared/bsg/data/engineering'
import { shortDateTime } from '../../shared/bsg/format'

type Props = { project: Project; assignments: Assignment[]; onOpenTab: (tab: string) => void }

export function Lifecycle({ project, assignments, onOpenTab }: Props) {
  const current = PHASES.indexOf(project.phase)
  const [open, setOpen] = useState<Phase | null>(null)

  const state = (i: number): { tone: Tone; label: string } => {
    if (project.status === 'completed' || i < current) return { tone: 'ok', label: 'Complete' }
    if (i > current) return { tone: 'idle', label: 'Not started' }
    const map: Record<string, { tone: Tone; label: string }> = {
      executing: { tone: 'run', label: 'In progress' },
      intervention: { tone: 'warn', label: 'Needs intervention' },
      paused: { tone: 'idle', label: 'Paused' },
      blocked: { tone: 'warn', label: 'Blocked' },
      failed: { tone: 'err', label: 'Failed' },
    }
    return map[project.status] ?? { tone: 'run', label: 'In progress' }
  }

  return (
    <div className="mb-3">
      <ol className="flex overflow-x-auto rounded-lg border border-line bg-canvas/60">
        {PHASES.map((p, i) => {
          const s = state(i)
          const on = open === p
          return (
            <li key={p} className="flex min-w-[148px] flex-1 items-stretch">
              <button
                type="button"
                onClick={() => setOpen(on ? null : p)}
                aria-expanded={on}
                className={`flex w-full min-w-0 items-center gap-2.5 px-3 py-2.5 text-left transition-colors duration-150 ${
                  on ? 'bg-surface shadow-[inset_0_-2px_0_var(--color-accent)]' : 'hover:bg-hover'
                } ${i === current && project.status !== 'completed' ? 'bg-surface' : ''}`}
              >
                <span
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full border text-2xs font-medium tabular-nums ${
                    s.tone === 'ok' ? 'border-ok bg-ok text-white' : i === current ? 'border-ink bg-surface text-ink' : 'border-line-strong text-ink-3'
                  }`}
                >
                  {s.tone === 'ok' ? <Check size={11} strokeWidth={2.5} /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={`block truncate text-[13px] ${i === current ? 'font-semibold text-ink' : 'text-ink-2'}`}>{PHASE_LABEL[p]}</span>
                  <span className="flex items-center gap-1.5 truncate text-2xs text-ink-3">
                    {i === current && s.tone !== 'ok' && <StatusDot tone={s.tone} pulse={s.tone === 'run'} className="!size-1.5 [&>span]:!size-1.5" />}
                    {phaseSub(p, i, current, project, assignments, s.label)}
                  </span>
                </span>
              </button>
              {i < PHASES.length - 1 && <span className="my-2 w-px shrink-0 bg-line" />}
            </li>
          )
        })}
      </ol>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key={open}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          >
            <PhaseDetail phase={open} state={state(PHASES.indexOf(open))} project={project} assignments={assignments} onOpenTab={onOpenTab} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function phaseSub(p: Phase, i: number, current: number, project: Project, list: Assignment[], label: string) {
  if (p === 'engineering' && i === current) {
    const done = list.filter((a) => a.status === 'accepted').length
    return `${done} of ${list.length} accepted`
  }
  if (p === 'intake' && i < current) return `Approved ${shortDateTime(project.startedAt)}`
  return label
}

function PhaseDetail({
  phase,
  state,
  project,
  assignments,
  onOpenTab,
}: {
  phase: Phase
  state: { tone: Tone; label: string }
  project: Project
  assignments: Assignment[]
  onOpenTab: (tab: string) => void
}) {
  const arch = assignments.filter((a) => a.ws === 'arch')
  const qa = assignments.filter((a) => a.ws === 'qa')
  const content: Record<Phase, { gates: [string, boolean | null][]; link: { label: string; go: () => void } }> = {
    intake: {
      gates: [
        ['PRD approved (v3, 42 acceptance criteria)', true],
        ['Design prototype imported from Magic Patterns', true],
        ['Engineering plan approved by operator', true],
      ],
      link: { label: 'View decisions', go: () => onOpenTab('decisions') },
    },
    architecture: {
      gates: [
        ...arch.map((a) => [`${a.id} ${a.title}`, a.status === 'accepted' ? true : a.status === 'failed' ? false : null] as [string, boolean | null]),
        ['Architecture approved by operator', arch.every((a) => a.status === 'accepted')],
      ],
      link: { label: 'View contracts', go: () => onOpenTab('files') },
    },
    engineering: {
      gates: [
        [`${assignments.filter((a) => a.status === 'accepted').length} of ${assignments.length} assignments accepted`, assignments.every((a) => a.status === 'accepted')],
        [`${assignments.filter((a) => a.status === 'executing').length} executing in parallel`, null],
        [`${assignments.filter((a) => a.action).length} waiting on a human decision`, assignments.some((a) => a.action) ? false : true],
      ],
      link: { label: 'Open engineering workstreams', go: () => onOpenTab('engineering') },
    },
    integration: {
      gates: [
        ['All workstream branches merged to integration', project.phase === 'qualification' || project.phase === 'release'],
        ['Contract tests green on integrated commit', project.phase === 'qualification' || project.phase === 'release'],
        ['Staging migrations applied', project.phase === 'release'],
      ],
      link: { label: 'View dependencies', go: () => onOpenTab('dependencies') },
    },
    qualification: {
      gates: qa.map((a) => [`${a.id} ${a.title}`, a.status === 'accepted' ? true : a.status === 'failed' ? false : null] as [string, boolean | null]),
      link: { label: 'Open qualification center', go: () => navigate({ name: 'qualification', projectId: project.id }) },
    },
    release: {
      gates: [
        ['Mandatory qualification suites passed', project.phase === 'release'],
        ['Security disposition recorded', project.phase === 'release'],
        ['Production release authorized', project.status === 'completed'],
      ],
      link: { label: 'Open release preparation', go: () => navigate({ name: 'release', projectId: project.id }) },
    },
  }
  const c = content[phase]
  return (
    <div className="mt-2 flex flex-wrap items-start justify-between gap-4 rounded-lg border border-line bg-surface px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex items-center gap-2">
          <span className="text-[13px] font-semibold">{PHASE_LABEL[phase]}</span>
          <StatusBadge tone={state.tone} label={state.label} />
        </div>
        <ul className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          {c.gates.map(([text, ok]) => (
            <li key={text} className="flex items-center gap-2 text-xs text-ink-2">
              <StatusDot tone={ok === true ? 'ok' : ok === false ? 'warn' : 'idle'} className="!size-1.5 [&>span]:!size-1.5" />
              <span className="truncate">{text}</span>
            </li>
          ))}
        </ul>
      </div>
      <button type="button" onClick={c.link.go} className="inline-flex items-center gap-1 text-xs font-medium text-accent-strong hover:text-accent">
        {c.link.label} <ArrowRight size={12} />
      </button>
    </div>
  )
}

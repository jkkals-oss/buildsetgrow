import React from 'react'

import type { BuildStatus } from '../data/projects'

/** Colour family. ok = accepted/healthy, warn = intervention, err = failed, run = executing, review = under review, idle = queued/paused. */
export type Tone = 'ok' | 'warn' | 'err' | 'run' | 'review' | 'idle' | 'accent'

/** Work-item status used by assignments, workstreams, suites. */
export type WorkStatus = 'queued' | 'executing' | 'blocked' | 'review' | 'accepted' | 'failed'

export const WORK_STATUS: Record<WorkStatus, { label: string; tone: Tone }> = {
  queued: { label: 'Queued', tone: 'idle' },
  executing: { label: 'Executing', tone: 'run' },
  blocked: { label: 'Blocked', tone: 'warn' },
  review: { label: 'Under review', tone: 'review' },
  accepted: { label: 'Accepted', tone: 'ok' },
  failed: { label: 'Failed', tone: 'err' },
}

export const BUILD_STATUS: Record<BuildStatus, { label: string; tone: Tone }> = {
  executing: { label: 'Executing', tone: 'run' },
  intervention: { label: 'Needs intervention', tone: 'warn' },
  paused: { label: 'Paused', tone: 'idle' },
  blocked: { label: 'Blocked', tone: 'warn' },
  completed: { label: 'Completed', tone: 'ok' },
  failed: { label: 'Failed', tone: 'err' },
}

export const projectTone = (s: BuildStatus): Tone => BUILD_STATUS[s].tone

const DOT: Record<Tone, string> = {
  ok: 'bg-ok',
  warn: 'bg-warn',
  err: 'bg-err',
  run: 'bg-run',
  review: 'bg-review',
  idle: 'bg-idle',
  accent: 'bg-accent',
}

const SOFT: Record<Tone, string> = {
  ok: 'bg-ok-soft text-ok',
  warn: 'bg-warn-soft text-warn',
  err: 'bg-err-soft text-err',
  run: 'bg-run-soft text-run',
  review: 'bg-review-soft text-review',
  idle: 'bg-idle-soft text-ink-2',
  accent: 'bg-accent-soft text-accent-strong',
}

export const toneText: Record<Tone, string> = {
  ok: 'text-ok',
  warn: 'text-warn',
  err: 'text-err',
  run: 'text-run',
  review: 'text-review',
  idle: 'text-ink-3',
  accent: 'text-accent',
}

export function StatusDot({ tone, pulse, className = '' }: { tone: Tone; pulse?: boolean; className?: string }) {
  return (
    <span className={`relative inline-flex size-2 shrink-0 ${className}`}>
      {pulse && <span className={`absolute inset-0 rounded-full opacity-40 motion-safe:animate-ping ${DOT[tone]}`} />}
      <span className={`relative inline-flex size-2 rounded-full ${DOT[tone]}`} />
    </span>
  )
}

type BadgeProps =
  | { status: WorkStatus; label?: string; tone?: never }
  | { build: BuildStatus; label?: string; tone?: never }
  | { tone: Tone; label: string; status?: never; build?: never }

/** Quiet status label: dot + text on a soft fill. Pass `status`, `build`, or `tone` + `label`. */
export function StatusBadge(props: BadgeProps & { className?: string }) {
  const meta =
    'status' in props && props.status
      ? WORK_STATUS[props.status]
      : 'build' in props && props.build
        ? BUILD_STATUS[props.build]
        : { tone: props.tone as Tone, label: props.label as string }
  const label = props.label ?? meta.label
  const executing = meta.tone === 'run'
  return (
    <span className={`inline-flex h-5 items-center gap-1.5 whitespace-nowrap rounded px-1.5 text-2xs font-medium ${SOFT[meta.tone]} ${props.className ?? ''}`}>
      <StatusDot tone={meta.tone} pulse={executing} className="!size-1.5 [&>span]:!size-1.5" />
      {label}
    </span>
  )
}

/** Marks figures, states or integrations that are simulated in this prototype. */
export function SimulatedTag({ className = '' }: { className?: string }) {
  return (
    <span
      title="Simulated in this prototype"
      className={`inline-flex h-4 items-center rounded border border-dashed border-line-strong px-1 font-mono text-[10px] uppercase tracking-wide text-ink-3 ${className}`}
    >
      sim
    </span>
  )
}

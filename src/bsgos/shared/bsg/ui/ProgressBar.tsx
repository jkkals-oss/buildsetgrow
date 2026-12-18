import React from 'react'

import type { Tone } from './Status'

type Props = {
  /** 0–1 */
  value: number
  tone?: Tone
  /** Optional marker 0–1, e.g. elapsed time against spend. */
  marker?: number
  size?: 'xs' | 'sm'
  className?: string
}

const FILL: Record<Tone, string> = {
  ok: 'bg-ok',
  warn: 'bg-warn',
  err: 'bg-err',
  run: 'bg-run',
  review: 'bg-review',
  idle: 'bg-idle',
  accent: 'bg-accent',
}

export function ProgressBar({ value, tone = 'run', marker, size = 'sm', className = '' }: Props) {
  const pct = Math.max(0, Math.min(1, value)) * 100
  return (
    <div className={`relative w-full overflow-hidden rounded-full bg-subtle ${size === 'xs' ? 'h-1' : 'h-1.5'} ${className}`}>
      <div className={`h-full rounded-full transition-[width] duration-300 ease-out ${FILL[tone]}`} style={{ width: `${pct}%` }} />
      {marker !== undefined && (
        <div className="absolute inset-y-0 w-px bg-ink/50" style={{ left: `${Math.max(0, Math.min(1, marker)) * 100}%` }} />
      )}
    </div>
  )
}

/** Spend against budget: turns amber past 85%, red past 100%. */
export function budgetTone(spent: number, budget: number): Tone {
  const r = budget ? spent / budget : 0
  return r > 1 ? 'err' : r > 0.85 ? 'warn' : 'ok'
}

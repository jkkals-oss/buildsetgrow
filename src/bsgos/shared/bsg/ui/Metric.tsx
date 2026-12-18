import React from 'react'

import { SimulatedTag, toneText, type Tone } from './Status'

type Props = {
  label: string
  value: React.ReactNode
  /** Small line under the value: a delta, a comparison, a unit. */
  hint?: React.ReactNode
  tone?: Tone
  /** 'lg' for the one figure that matters most on a screen. */
  size?: 'md' | 'lg'
  simulated?: boolean
  onClick?: () => void
}

/** A figure with its label. Unboxed by design: group metrics with dividers, not cards. */
export function Metric({ label, value, hint, tone, size = 'md', simulated, onClick }: Props) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`flex min-w-0 flex-col gap-1 text-left ${onClick ? '-m-1.5 rounded-md p-1.5 transition-colors duration-150 hover:bg-hover' : ''}`}
    >
      <span className="flex items-center gap-1.5 truncate text-xs text-ink-2">
        {label}
        {simulated && <SimulatedTag />}
      </span>
      <span
        className={`font-semibold tabular-nums tracking-tight ${size === 'lg' ? 'text-[28px] leading-8' : 'text-xl leading-7'} ${tone ? toneText[tone] : 'text-ink'}`}
      >
        {value}
      </span>
      {hint && <span className="truncate text-2xs text-ink-3">{hint}</span>}
    </Tag>
  )
}

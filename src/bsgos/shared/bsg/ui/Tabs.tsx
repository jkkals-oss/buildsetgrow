import React from 'react'

export type TabItem = { id: string; label: string; count?: number; tone?: 'warn' | 'err' }

type Props = {
  items: TabItem[]
  value: string
  onChange: (id: string) => void
  className?: string
}

/** Underlined tab strip; scrolls sideways on narrow screens rather than wrapping. */
export function Tabs({ items, value, onChange, className = '' }: Props) {
  return (
    <div role="tablist" className={`flex gap-5 overflow-x-auto border-b border-line ${className}`}>
      {items.map((t) => {
        const on = t.id === value
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={on}
            type="button"
            onClick={() => onChange(t.id)}
            className={`-mb-px flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 text-[13px] transition-colors duration-150 ${
              on ? 'border-accent font-medium text-ink' : 'border-transparent text-ink-2 hover:text-ink'
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span
                className={`rounded px-1 text-2xs tabular-nums ${
                  t.tone === 'err' ? 'bg-err-soft text-err' : t.tone === 'warn' ? 'bg-warn-soft text-warn' : 'bg-subtle text-ink-3'
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

import React, { useState } from 'react'
import { ChevronRight } from 'lucide-react'

export type Column<T> = {
  key: string
  header: React.ReactNode
  render: (row: T) => React.ReactNode
  align?: 'left' | 'right' | 'center'
  /** Tailwind width class, e.g. 'w-32'. */
  width?: string
  /** Hide below a breakpoint, e.g. 'hidden lg:table-cell'. */
  className?: string
}

type Props<T> = {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  onRowClick?: (row: T) => void
  /** When set, rows get a chevron and expand to show this. */
  renderExpanded?: (row: T) => React.ReactNode
  /** Rows expanded on first render. */
  defaultExpanded?: string[]
  /** Highlights a row, e.g. the one open in a drawer. */
  selectedKey?: string | null
  /** Tints a row, e.g. one that needs attention. */
  rowTone?: (row: T) => 'warn' | 'err' | undefined
  empty?: React.ReactNode
  className?: string
}

/** Dense data table. Scrolls sideways inside its own box on narrow screens. */
export function Table<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  renderExpanded,
  defaultExpanded = [],
  selectedKey,
  rowTone,
  empty = 'Nothing here.',
  className = '',
}: Props<T>) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(defaultExpanded))
  const toggle = (k: string) =>
    setOpen((s) => {
      const n = new Set(s)
      n.has(k) ? n.delete(k) : n.add(k)
      return n
    })
  const span = columns.length + (renderExpanded ? 1 : 0)
  const align = (a?: string) => (a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : 'text-left')

  return (
    <div className={`overflow-x-auto rounded-lg border border-line bg-surface ${className}`}>
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="border-b border-line bg-subtle/60">
            {renderExpanded && <th className="w-8" />}
            {columns.map((c) => (
              <th
                key={c.key}
                className={`h-8 whitespace-nowrap px-3 text-2xs font-medium text-ink-2 ${align(c.align)} ${c.width ?? ''} ${c.className ?? ''}`}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={span} className="px-3 py-8 text-center text-ink-3">
                {empty}
              </td>
            </tr>
          )}
          {rows.map((row) => {
            const k = rowKey(row)
            const isOpen = open.has(k)
            const tone = rowTone?.(row)
            const clickable = !!onRowClick || !!renderExpanded
            return (
              <React.Fragment key={k}>
                <tr
                  onClick={() => (onRowClick ? onRowClick(row) : renderExpanded && toggle(k))}
                  className={`border-b border-line last:border-b-0 ${clickable ? 'cursor-pointer transition-colors duration-150 hover:bg-subtle/70' : ''} ${
                    selectedKey === k ? 'bg-accent-soft/50' : tone === 'err' ? 'bg-err-soft/40' : tone === 'warn' ? 'bg-warn-soft/40' : ''
                  }`}
                >
                  {renderExpanded && (
                    <td className="w-8 pl-2">
                      <button
                        type="button"
                        aria-label={isOpen ? 'Collapse row' : 'Expand row'}
                        onClick={(e) => {
                          e.stopPropagation()
                          toggle(k)
                        }}
                        className="flex size-6 items-center justify-center rounded text-ink-3 hover:bg-hover hover:text-ink"
                      >
                        <ChevronRight size={14} className={`transition-transform duration-150 ease-out ${isOpen ? 'rotate-90' : ''}`} />
                      </button>
                    </td>
                  )}
                  {columns.map((c) => (
                    <td key={c.key} className={`h-10 px-3 py-2 align-middle ${align(c.align)} ${c.width ?? ''} ${c.className ?? ''}`}>
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
                {renderExpanded && isOpen && (
                  <tr className="border-b border-line bg-canvas/60 last:border-b-0">
                    <td colSpan={span} className="px-3 py-3 pl-11">
                      {renderExpanded(row)}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

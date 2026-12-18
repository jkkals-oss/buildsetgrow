import React from 'react'
import { ChevronRight } from 'lucide-react'

import { navigate, type Route } from '../router'

type Crumb = { label: string; to?: Route }

type Props = {
  title: React.ReactNode
  description?: React.ReactNode
  /** Right-aligned controls. */
  actions?: React.ReactNode
  crumbs?: Crumb[]
  /** Content under the title row, e.g. <Tabs/>. */
  children?: React.ReactNode
}

/** Top of every screen's content area. */
export function PageHeader({ title, description, actions, crumbs, children }: Props) {
  return (
    <div className="border-b border-line bg-surface px-4 pt-5 sm:px-6">
      {crumbs && crumbs.length > 0 && (
        <nav className="mb-2 flex flex-wrap items-center gap-1 text-xs text-ink-3">
          {crumbs.map((c, i) => (
            <React.Fragment key={i}>
              {i > 0 && <ChevronRight size={12} />}
              {c.to ? (
                <button type="button" onClick={() => navigate(c.to!)} className="hover:text-ink">
                  {c.label}
                </button>
              ) : (
                <span className="text-ink-2">{c.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}
      <div className={`flex flex-wrap items-start justify-between gap-x-6 gap-y-3 ${children ? 'pb-4' : 'pb-5'}`}>
        <div className="min-w-0">
          <h1 className="font-display text-[26px] font-medium tracking-tight">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-[13px] text-ink-2">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  )
}

/** Quiet heading for a section inside a page. */
export function SectionHeading({ title, meta, actions }: { title: React.ReactNode; meta?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div className="flex items-baseline gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {meta && <span className="text-xs text-ink-3">{meta}</span>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}

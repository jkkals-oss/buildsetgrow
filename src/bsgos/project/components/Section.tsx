import React from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'

import { StatusDot, type Tone } from '../../shared/bsg/ui'

type Props = {
  id: string
  title: string
  /** One line always visible, so a collapsed page still reads as a status report. */
  summary: React.ReactNode
  tone: Tone
  open: boolean
  onToggle: () => void
  children: React.ReactNode
}

const EASE = [0.23, 1, 0.32, 1] as const

/** One collapsible block of the command center. */
export function Section({ id, title, summary, tone, open, onToggle, children }: Props) {
  const reduce = useReducedMotion()
  return (
    <section id={`cc-${id}`} className="scroll-mt-4 border-b border-line last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="grid w-full grid-cols-[16px_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5 px-4 py-3 text-left transition-colors duration-150 hover:bg-subtle/60 sm:grid-cols-[16px_minmax(0,240px)_minmax(0,1fr)]"
      >
        <ChevronRight size={14} className={`text-ink-3 transition-transform duration-150 ${open ? 'rotate-90' : ''}`} />
        <span className="truncate text-[13px] font-semibold">{title}</span>
        <span className="col-start-2 flex min-w-0 items-center gap-2 text-xs text-ink-2 sm:col-start-3">
          <StatusDot tone={tone} className="!size-1.5 [&>span]:!size-1.5" />
          <span className="truncate">{summary}</span>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE }}
          >
            <div className="border-t border-line bg-canvas/40 px-4 py-4 sm:px-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

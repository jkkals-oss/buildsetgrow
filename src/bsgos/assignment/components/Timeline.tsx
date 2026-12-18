import React from 'react'

import type { AssignmentDetail, TimelineKind } from '../../shared/bsg/data/engineering'
import { shortDateTime } from '../../shared/bsg/format'

const KIND: Record<TimelineKind, { label: string; dot: string }> = {
  system: { label: 'Orchestrator', dot: 'bg-run' },
  action: { label: 'Action', dot: 'bg-ink-3' },
  decision: { label: 'Decision', dot: 'bg-review' },
  evidence: { label: 'Evidence', dot: 'bg-ok' },
  outcome: { label: 'Outcome', dot: 'bg-accent' },
  operator: { label: 'Operator', dot: 'bg-ink' },
}

export function Timeline({ entries }: { entries: AssignmentDetail['timeline'] }) {
  if (!entries.length) return <p className="text-xs text-ink-3">Nothing yet — the assignment is queued behind its dependencies.</p>
  return (
    <ol className="rounded-lg border border-line bg-surface">
      {entries.map((e, i) => (
        <li key={i} className="grid grid-cols-[92px_minmax(0,1fr)] gap-x-3 border-b border-line px-4 py-2.5 last:border-b-0 sm:grid-cols-[110px_96px_minmax(0,1fr)]">
          <span className="text-2xs tabular-nums text-ink-3">{shortDateTime(e.at)}</span>
          <span className="hidden items-center gap-1.5 text-2xs text-ink-2 sm:flex">
            <span className={`size-1.5 rounded-full ${KIND[e.kind].dot}`} />
            {KIND[e.kind].label}
          </span>
          <div className="min-w-0">
            <div className="text-[13px] leading-snug">{e.text}</div>
            {e.detail && <div className="mt-0.5 text-xs text-ink-2">{e.detail}</div>}
          </div>
        </li>
      ))}
    </ol>
  )
}

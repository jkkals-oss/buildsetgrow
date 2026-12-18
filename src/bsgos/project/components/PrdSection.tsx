import React from 'react'
import { ExternalLink } from 'lucide-react'

import type { Project } from '../../shared/bsg/data/projects'
import type { ProjectContext } from '../../shared/bsg/data/commandCenter'
import { shortDateTime } from '../../shared/bsg/format'

export function PrdSection({ project, ctx }: { project: Project; ctx: ProjectContext }) {
  const { prd, prototype } = ctx
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-[13px] font-semibold">
            {project.name} PRD {prd.version}
          </span>
          <span className="text-xs text-ink-3">
            Approved by {prd.approvedBy} · {shortDateTime(prd.approvedAt)}
          </span>
        </div>
        <p className="mt-1.5 max-w-2xl text-[13px] text-ink-2">{prd.summary}</p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <List title={`In scope · ${prd.requirements} requirements, ${prd.criteria} acceptance criteria`} items={prd.inScope} />
          <List title="Deferred or rejected" items={prd.deferred} muted />
        </div>
      </div>
      <div className="min-w-0 border-line lg:border-l lg:pl-6">
        <div className="text-xs text-ink-2">Approved prototype</div>
        <div className="mt-1 text-[13px] font-medium">
          {prototype.screens} screens · {prototype.source}
        </div>
        <a
          href={`https://${prototype.url}`}
          onClick={(e) => e.preventDefault()}
          className="mt-1 inline-flex items-center gap-1 font-mono text-2xs text-accent-strong hover:underline"
        >
          {prototype.url} <ExternalLink size={11} />
        </a>
        <p className="mt-3 text-xs text-ink-2">
          {prototype.deviations
            ? `${prototype.deviations} design deviation raised for your decision. Engineering builds to the prototype otherwise.`
            : 'No design deviations raised. Engineering builds to the prototype as approved.'}
        </p>
      </div>
    </div>
  )
}

function List({ title, items, muted }: { title: string; items: string[]; muted?: boolean }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 text-2xs font-medium text-ink-2">{title}</div>
      {items.length ? (
        <ul className="space-y-1">
          {items.map((i) => (
            <li key={i} className={`flex gap-2 text-xs ${muted ? 'text-ink-3' : 'text-ink'}`}>
              <span className="mt-[7px] h-px w-2 shrink-0 bg-line-strong" />
              {i}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-ink-3">None</p>
      )}
    </div>
  )
}

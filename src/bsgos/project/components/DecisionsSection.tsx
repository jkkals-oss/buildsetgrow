import React, { useState } from 'react'
import { ArrowRight, Bot, CheckCircle2 } from 'lucide-react'

import type { Project } from '../../shared/bsg/data/projects'
import type { Assignment } from '../../shared/bsg/data/engineering'
import { CATEGORY_LABEL, type Approval } from '../../shared/bsg/data/approvals'
import { Button, Drawer, StatusBadge } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'
import { usd } from '../../shared/bsg/format'
import { acceptAssignment, byUrgency } from '../../shared/bsg/engineering'

import { DecisionsTab } from './SecondaryTabs'

type Props = { project: Project; assignments: Assignment[]; approvals: Approval[] }

export function DecisionsSection({ project, assignments, approvals }: Props) {
  const [history, setHistory] = useState(false)
  const reviews = assignments.filter((a) => a.action).sort(byUrgency)
  const open = (id: string) => navigate({ name: 'assignment', projectId: project.id, assignmentId: id })

  return (
    <div>
      {approvals.length + reviews.length === 0 ? (
        <p className="flex items-center gap-2 text-[13px] text-ink-2">
          <CheckCircle2 size={16} className="text-ok" /> Nothing needs you. Agents are proceeding within budget and policy.
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
          {approvals.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-1 basis-72">
                <div className="flex flex-wrap items-center gap-x-2 text-2xs text-ink-3">
                  <span className="font-mono">{a.id}</span>
                  <span>{CATEGORY_LABEL[a.category]}</span>
                  <span>· {a.requestedBy}</span>
                </div>
                <div className="mt-0.5 font-medium">{a.title}</div>
                <div className="mt-0.5 text-xs text-ink-2">
                  Recommended: {a.recommended.label}
                  {a.recommended.costUsd > 0 && <span className="text-ink-3"> · {usd(a.recommended.costUsd, 0)} simulated</span>}
                </div>
                {a.blocks && <div className="mt-0.5 text-xs text-warn">Blocks {a.blocks.charAt(0).toLowerCase() + a.blocks.slice(1)}</div>}
              </div>
              <Button size="sm" variant="primary" onClick={() => navigate({ name: 'approvals', projectId: project.id })}>
                Decide
              </Button>
            </li>
          ))}
          {reviews.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-1 basis-72">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={a.status} />
                  <span className="font-mono text-2xs text-ink-3">{a.id}</span>
                  <span className="truncate font-medium">{a.title}</span>
                </div>
                <div className="mt-1 text-[13px]">{a.action}</div>
                {a.note && <div className="mt-0.5 text-xs text-ink-3">{a.note}</div>}
              </div>
              <div className="flex items-center gap-2">
                {a.status === 'review' && a.action?.startsWith('Accept') && (
                  <Button size="sm" variant="approve" onClick={() => acceptAssignment(project.id, a.id)}>
                    Accept
                  </Button>
                )}
                <Button size="sm" iconRight={ArrowRight} onClick={() => open(a.id)}>
                  Review
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" onClick={() => setHistory(true)} className="inline-flex items-center gap-1 text-xs font-medium text-accent-strong transition-colors duration-150 hover:text-accent">
          Decision history <ArrowRight size={12} />
        </button>
        <button
          type="button"
          onClick={() => navigate({ name: 'manager', projectId: project.id })}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-strong transition-colors duration-150 hover:text-accent"
        >
          <Bot size={13} /> Ask the Product Manager
        </button>
        <span className="text-2xs text-ink-3">Routine decisions are taken autonomously under the standing rules and recorded.</span>
      </div>

      <Drawer open={history} onClose={() => setHistory(false)} title="Decision history" subtitle={`${project.name} · human and autonomous decisions`} width="max-w-[960px]">
        <DecisionsTab project={project} />
      </Drawer>
    </div>
  )
}

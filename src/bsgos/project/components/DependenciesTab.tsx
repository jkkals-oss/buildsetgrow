import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Zap } from 'lucide-react'

import type { Project } from '../../shared/bsg/data/projects'
import { WORKSTREAMS, WS, type Assignment } from '../../shared/bsg/data/engineering'
import { Button, SectionHeading, StatusBadge, StatusDot, WORK_STATUS } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'
import { acceptAssignment, eligible, unmetDeps, useEng } from '../../shared/bsg/engineering'

type Props = { project: Project; assignments: Assignment[] }

const W = 184
const H = 54
const GX = 56
const GY = 10

const BORDER: Record<Assignment['status'], string> = {
  queued: 'border-l-idle',
  executing: 'border-l-run',
  blocked: 'border-l-warn',
  review: 'border-l-review',
  accepted: 'border-l-ok',
  failed: 'border-l-err',
}

export function DependenciesTab({ project, assignments }: Props) {
  const justReleased = useEng((s) => s.justReleased)
  const [sel, setSel] = useState<string | null>(() => assignments.find((a) => a.status === 'review')?.id ?? null)

  const layout = useMemo(() => {
    const byId = new Map(assignments.map((a) => [a.id, a]))
    const depth = new Map<string, number>()
    const d = (id: string): number => {
      if (depth.has(id)) return depth.get(id)!
      const a = byId.get(id)
      const v = a && a.deps.length ? 1 + Math.max(...a.deps.filter((x) => byId.has(x)).map(d), -1) : 0
      depth.set(id, v)
      return v
    }
    assignments.forEach((a) => d(a.id))
    const cols: Assignment[][] = []
    const wsOrder = WORKSTREAMS.map((w) => w.id)
    assignments.forEach((a) => (cols[depth.get(a.id)!] ??= []).push(a))
    cols.forEach((c) => c.sort((x, y) => wsOrder.indexOf(x.ws) - wsOrder.indexOf(y.ws)))
    const pos = new Map<string, { x: number; y: number }>()
    cols.forEach((c, ci) => c.forEach((a, ri) => pos.set(a.id, { x: ci * (W + GX), y: ri * (H + GY) })))
    const width = cols.length * (W + GX) - GX
    const height = Math.max(...cols.map((c) => c.length)) * (H + GY) - GY
    return { pos, width, height, cols: cols.length }
  }, [assignments])

  const ready = new Set(eligible(assignments).map((a) => a.id))
  const canRun = assignments.filter((a) => a.status === 'executing' || ready.has(a.id))
  const waiting = assignments.filter((a) => a.status === 'queued' && !ready.has(a.id))

  const related = useMemo(() => {
    if (!sel) return null
    const up = new Set<string>()
    const down = new Set<string>()
    const walkUp = (id: string) => assignments.find((a) => a.id === id)?.deps.forEach((x) => !up.has(x) && (up.add(x), walkUp(x)))
    const walkDown = (id: string) => assignments.filter((a) => a.deps.includes(id)).forEach((a) => !down.has(a.id) && (down.add(a.id), walkDown(a.id)))
    walkUp(sel)
    walkDown(sel)
    return { up, down }
  }, [sel, assignments])

  const selected = assignments.find((a) => a.id === sel)
  const wouldRelease = (id: string) => assignments.filter((a) => a.status === 'queued' && unmetDeps(a, assignments).join() === id).map((a) => a.id)
  const demo = assignments.find((a) => a.status === 'review' && wouldRelease(a.id).length)

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section className="min-w-0">
        <SectionHeading
          title="Assignment dependencies"
          meta="Downstream work is released automatically once every upstream assignment is accepted"
        />
        <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-2">
          <Legend tone="run" label={`Can execute now · ${canRun.length}`} />
          <Legend tone="idle" label={`Waiting on upstream · ${waiting.length}`} />
          <Legend tone="warn" label={`Held for a decision · ${assignments.filter((a) => a.status === 'blocked' || a.status === 'failed').length}`} />
          <Legend tone="ok" label={`Accepted · ${assignments.filter((a) => a.status === 'accepted').length}`} />
        </div>
        {demo && (
          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-xs text-ink-2">
            <Zap size={13} className="text-accent" />
            Accepting <span className="font-mono text-ink">{demo.id}</span> releases <span className="font-mono text-ink">{wouldRelease(demo.id).join(', ')}</span> with no
            hand-off from you.
            <button type="button" onClick={() => setSel(demo.id)} className="font-medium text-accent-strong hover:text-accent">
              Select {demo.id}
            </button>
          </div>
        )}
        <div className="overflow-auto rounded-lg border border-line bg-canvas p-4" onClick={() => setSel(null)}>
          <div className="relative" style={{ width: layout.width, height: layout.height }}>
            <svg className="pointer-events-none absolute inset-0" width={layout.width} height={layout.height}>
              {assignments.flatMap((a) =>
                a.deps.map((dId) => {
                  const from = layout.pos.get(dId)
                  const to = layout.pos.get(a.id)
                  if (!from || !to) return null
                  const dep = assignments.find((x) => x.id === dId)
                  const met = dep?.status === 'accepted'
                  const x1 = from.x + W
                  const y1 = from.y + H / 2
                  const x2 = to.x
                  const y2 = to.y + H / 2
                  const mx = (x1 + x2) / 2
                  const hot = related && (sel === a.id || sel === dId || (related.up.has(dId) && (related.up.has(a.id) || a.id === sel)) || (related.down.has(a.id) && (related.down.has(dId) || dId === sel)))
                  return (
                    <path
                      key={`${dId}-${a.id}`}
                      d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`}
                      fill="none"
                      stroke={hot ? 'var(--color-ink-2)' : met ? 'var(--color-line-strong)' : 'var(--color-ink-3)'}
                      strokeWidth={hot ? 1.5 : 1}
                      strokeDasharray={met ? undefined : '3 3'}
                      opacity={related && !hot ? 0.25 : 1}
                    />
                  )
                }),
              )}
            </svg>
            {assignments.map((a) => {
              const p = layout.pos.get(a.id)!
              const dim = related && sel !== a.id && !related.up.has(a.id) && !related.down.has(a.id)
              const isReady = ready.has(a.id)
              const fresh = justReleased.includes(a.id)
              return (
                <motion.button
                  key={a.id}
                  type="button"
                  onClick={(e) => (e.stopPropagation(), setSel(a.id))}
                  initial={false}
                  animate={fresh ? { scale: [1, 1.04, 1] } : { scale: 1 }}
                  transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
                  style={{ left: p.x, top: p.y, width: W, height: H }}
                  className={`absolute flex flex-col justify-center rounded-md border border-l-[3px] bg-surface px-2.5 text-left transition-[opacity,border-color,box-shadow] duration-150 ${BORDER[a.status]} ${
                    sel === a.id ? 'border-ink shadow-[0_0_0_1px_var(--color-ink)]' : 'border-line hover:border-line-strong'
                  } ${fresh ? 'ring-2 ring-run/40' : ''} ${dim ? 'opacity-35' : ''}`}
                >
                  <span className="flex items-center gap-1.5 text-2xs text-ink-3">
                    <span className="font-mono">{a.id}</span>
                    <span className="truncate">· {isReady ? 'Ready' : WORK_STATUS[a.status].label}</span>
                  </span>
                  <span className="truncate text-xs font-medium leading-snug">{a.title}</span>
                </motion.button>
              )
            })}
          </div>
        </div>
        <p className="mt-2 text-2xs text-ink-3">Solid lines: dependency met. Dashed: waiting on upstream. Columns run left to right by dependency depth.</p>
      </section>

      <aside className="min-w-0">
        {selected ? (
          <NodePanel
            a={selected}
            all={assignments}
            project={project}
            releases={wouldRelease(selected.id)}
          />
        ) : (
          <p className="rounded-lg border border-line bg-surface px-4 py-4 text-xs text-ink-2">Select an assignment to trace what it depends on and what it unlocks.</p>
        )}
      </aside>
    </div>
  )
}

function NodePanel({ a, all, project, releases }: { a: Assignment; all: Assignment[]; project: Project; releases: string[] }) {
  const downstream = all.filter((x) => x.deps.includes(a.id))
  const find = (id: string) => all.find((x) => x.id === id)
  return (
    <div className="rounded-lg border border-line bg-surface">
      <div className="border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-2xs text-ink-3">{a.id}</span>
          <StatusBadge status={a.status} />
        </div>
        <div className="mt-1 font-semibold leading-snug">{a.title}</div>
        <div className="mt-0.5 text-xs text-ink-3">
          {WS[a.ws].name} · {a.agent}
        </div>
      </div>
      <div className="space-y-4 px-4 py-3">
        <DepList title="Depends on" ids={a.deps} find={find} empty="Independent — no upstream work" />
        <DepList title="Unlocks" ids={downstream.map((x) => x.id)} find={find} empty="Nothing downstream" />
        {a.status === 'review' && (
          <div className="rounded-md bg-subtle px-3 py-2.5 text-xs text-ink-2">
            {releases.length ? (
              <>
                Accepting releases <span className="font-mono text-ink">{releases.join(', ')}</span> immediately.
              </>
            ) : (
              'Accepting releases nothing yet: downstream work still waits on other assignments.'
            )}
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-line px-4 py-3">
        {a.status === 'review' && (
          <Button size="sm" variant="approve" onClick={() => acceptAssignment(project.id, a.id)}>
            Accept deliverable
          </Button>
        )}
        <Button size="sm" iconRight={ArrowRight} onClick={() => navigate({ name: 'assignment', projectId: project.id, assignmentId: a.id })}>
          Open assignment
        </Button>
      </div>
    </div>
  )
}

function DepList({ title, ids, find, empty }: { title: string; ids: string[]; find: (id: string) => Assignment | undefined; empty: string }) {
  return (
    <div>
      <div className="mb-1.5 text-2xs font-medium text-ink-2">{title}</div>
      {ids.length === 0 ? (
        <div className="text-xs text-ink-3">{empty}</div>
      ) : (
        <ul className="space-y-1">
          {ids.map((id) => {
            const x = find(id)
            return (
              <li key={id} className="flex items-center gap-2 text-xs">
                <StatusDot tone={x ? WORK_STATUS[x.status].tone : 'idle'} className="!size-1.5 [&>span]:!size-1.5" />
                <span className="font-mono text-ink-3">{id}</span>
                <span className="truncate">{x?.title}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function Legend({ tone, label }: { tone: 'run' | 'idle' | 'warn' | 'ok'; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <StatusDot tone={tone} />
      {label}
    </span>
  )
}

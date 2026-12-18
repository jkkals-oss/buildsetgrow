import React from 'react'
import { ExternalLink, RotateCw } from 'lucide-react'

import type { Project } from '../../shared/bsg/data/projects'
import { SimulatedTag, StatusBadge } from '../../shared/bsg/ui'

export function PreviewSection({ project }: { project: Project }) {
  const staging = project.phase === 'qualification' || project.phase === 'release'
  const envs: [string, string, boolean, string][] = [
    ['Preview', project.previewUrl, true, `main · auto-deployed on each accepted assignment`],
    ['Staging', `staging-${project.id}.vercel.app`, staging, staging ? 'Release candidate' : 'Deploys after integration'],
    ['Production', `${project.id}.app`, project.status === 'completed', 'Locked until release is authorized'],
  ]
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="min-w-0 overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex items-center gap-2 border-b border-line bg-subtle/60 px-3 py-2">
          <span className="flex gap-1" aria-hidden>
            <span className="size-2 rounded-full bg-line-strong" />
            <span className="size-2 rounded-full bg-line-strong" />
            <span className="size-2 rounded-full bg-line-strong" />
          </span>
          <span className="min-w-0 flex-1 truncate rounded bg-surface px-2 py-0.5 font-mono text-2xs text-ink-2">{project.previewUrl}</span>
          <RotateCw size={12} className="text-ink-3" />
          <a href={`https://${project.previewUrl}`} onClick={(e) => e.preventDefault()} title="Open preview" className="text-ink-3 hover:text-ink">
            <ExternalLink size={12} />
          </a>
        </div>
        {/* Simulated rendering of the deployed preview. No real deployment exists. */}
        <div className="relative flex aspect-[16/9] min-h-[200px] flex-col gap-3 bg-canvas p-4">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold">{project.name}</span>
            <span className="flex gap-2">
              <span className="h-2 w-10 rounded bg-line" />
              <span className="h-2 w-10 rounded bg-line" />
              <span className="h-2 w-10 rounded bg-line" />
            </span>
          </div>
          <span className="h-3 w-1/2 rounded bg-line-strong" />
          <div className="grid flex-1 grid-cols-3 gap-3">
            <span className="col-span-2 rounded-md border border-line bg-surface" />
            <span className="rounded-md border border-line bg-surface" />
          </div>
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded border border-line bg-surface px-2 py-1 text-2xs text-ink-2">
            Simulated preview <SimulatedTag />
          </span>
        </div>
      </div>
      <ul className="min-w-0 divide-y divide-line self-start rounded-lg border border-line bg-surface">
        {envs.map(([env, url, live, note]) => (
          <li key={env} className="flex items-start justify-between gap-3 px-4 py-2.5">
            <div className="min-w-0">
              <div className="text-[13px] font-medium">{env}</div>
              <div className="truncate font-mono text-2xs text-ink-3">{url}</div>
              <div className="mt-0.5 text-2xs text-ink-3">{note}</div>
            </div>
            <StatusBadge tone={live ? 'ok' : 'idle'} label={live ? 'Deployed' : 'Not deployed'} />
          </li>
        ))}
      </ul>
    </div>
  )
}

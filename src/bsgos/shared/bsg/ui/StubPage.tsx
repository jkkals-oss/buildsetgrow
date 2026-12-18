import React from 'react'

import { ROUTE_LABEL, toPath, type Route } from '../router'
import { useApp } from '../store'
import { PageHeader } from './PageHeader'

/** Rendered for a route no screen has registered yet. */
export function StubPage({ route }: { route: Route }) {
  const project = useApp((s) => s.projects.find((p) => p.id === route.projectId))
  return (
    <>
      <PageHeader
        title={ROUTE_LABEL[route.name]}
        description={project ? `${project.name} · ${project.domain}` : undefined}
      />
      <div className="px-4 py-10 sm:px-6">
        <p className="text-ink-2">This screen is being assembled.</p>
        <p className="mt-1 font-mono text-2xs text-ink-3">{toPath(route)}</p>
      </div>
    </>
  )
}

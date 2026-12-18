import React, { lazy, Suspense } from 'react'
import { useRoute, type Route, type RouteName } from './shared/bsg/router'
const Portfolio = lazy(() => import('./portfolio'))
const Closed = lazy(() => import('./closed'))
const ApprovalInbox = lazy(() => import('./approvals'))
const CapabilityLibrary = lazy(() => import('./capabilities'))
const Governance = lazy(() => import('./governance'))
const Settings = lazy(() => import('./initial/Settings'))
const Intake = lazy(() => import('./initial/Intake'))
const Unavailable = lazy(() => import('./initial/Unavailable'))

// Only clean, non-executing screens are reachable while persistent state is absent.
// Detailed prototype screens remain source references for future real integrations.
export const screens: Partial<Record<RouteName, React.ComponentType<{ route?: Route }>>> = {
  portfolio: Portfolio, projects: Portfolio, closed: Closed, 'closed-project': Closed,
  'new-project': Intake, approvals: ApprovalInbox, capabilities: CapabilityLibrary,
  standards: Governance, models: Settings, agents: Settings, cost: Settings,
  integrations: Settings, settings: Settings, capability: Unavailable,
  project: Unavailable, assignment: Unavailable, manager: Unavailable,
  qualification: Unavailable, release: Unavailable,
}
export default function Workspace() {
  const route = useRoute()
  const Screen = screens[route.name] || Portfolio
  return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-canvas text-ink">Loading workspace…</main>}><Screen key={route.name} route={route} /></Suspense>
}

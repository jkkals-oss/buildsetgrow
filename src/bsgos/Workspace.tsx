import React, { lazy, Suspense } from 'react'
import { useRoute, type Route, type RouteName } from './shared/bsg/router'
const Portfolio = lazy(() => import('./portfolio'))
const CommandCenter = lazy(() => import('./project'))
const Closed = lazy(() => import('./closed'))
const AssignmentDetail = lazy(() => import('./assignment'))
const ProductManager = lazy(() => import('./manager'))
const NewProject = lazy(() => import('./new-project'))
const ApprovalInbox = lazy(() => import('./approvals'))
const CapabilityLibrary = lazy(() => import('./capabilities'))
const CapabilityDetail = lazy(() => import('./capability'))
const EngineeringStandards = lazy(() => import('./standards'))
const AgentManagement = lazy(() => import('./agents'))
const Qualification = lazy(() => import('./qualification'))
const Release = lazy(() => import('./release'))
const CostEfficiency = lazy(() => import('./cost'))
const Integrations = lazy(() => import('./integrations'))
const Settings = lazy(() => import('./settings'))

const screens: Partial<Record<RouteName, React.ComponentType<{ route?: Route }>>> = {
  portfolio: Portfolio, projects: Portfolio, closed: Closed, 'closed-project': Closed, 'new-project': NewProject,
  project: CommandCenter, assignment: AssignmentDetail, manager: ProductManager,
  qualification: Qualification, release: Release, approvals: ApprovalInbox,
  capabilities: CapabilityLibrary, capability: CapabilityDetail, standards: EngineeringStandards, models: EngineeringStandards,
  agents: AgentManagement, cost: CostEfficiency, integrations: Integrations, settings: Settings,
}
export default function Workspace() {
  const route = useRoute()
  const Screen = screens[route.name] || Portfolio
  const screenKey = route.name === 'closed' || route.name === 'closed-project' ? `${route.name}:${route.projectId ?? ''}` : undefined
  return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-canvas text-ink">Loading workspace…</main>}><Screen key={screenKey} route={route} /></Suspense>
}

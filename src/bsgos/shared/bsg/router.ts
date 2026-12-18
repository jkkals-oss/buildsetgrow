import { createStore, useStore } from './store'

/**
 * Client-side router. Routes are plain objects; screens call `navigate(...)`
 * from anywhere, and the design's index.tsx renders the screen for `useRoute()`.
 *
 *   navigate({ name: 'assignment', projectId: 'synq', assignmentId: 'fe-04' })
 */
export type RouteName =
  | 'login'
  | 'portfolio'
  | 'projects'
  | 'closed'
  | 'closed-project'
  | 'models'
  | 'new-project'
  | 'project'
  | 'assignment'
  | 'manager'
  | 'qualification'
  | 'release'
  | 'approvals'
  | 'capabilities'
  | 'capability'
  | 'standards'
  | 'agents'
  | 'cost'
  | 'integrations'
  | 'settings'

export type Route = {
  name: RouteName
  projectId?: string
  assignmentId?: string
  capabilityId?: string
  /** Optional tab or sub-view inside a screen, e.g. 'engineering'. */
  tab?: string
}

export const routeStore = createStore<{ route: Route; history: Route[] }>({
  route: { name: 'portfolio' },
  history: [],
})

export function navigate(route: Route) {
  routeStore.set((s) => ({ route, history: [...s.history, s.route].slice(-30) }))
}

export function goBack() {
  routeStore.set((s) => {
    const prev = s.history[s.history.length - 1]
    return prev ? { route: prev, history: s.history.slice(0, -1) } : {}
  })
}

export const useRoute = () => useStore(routeStore, (s) => s.route)

/* ------------------------------------------------------------------ */
/*  Primary navigation: three tabs + global controls.                  */
/*                                                                    */
/*  Active            → portfolio (project list). Project screens     */
/*                      (project, assignment, manager, qualification, */
/*                      release, new-project) live under it.          */
/*  Closed            → closed (archive), closed-project (one record, */
/*                      route.projectId).                             */
/*  Reusable Packages → capabilities, capability (route.capabilityId).*/
/*                                                                    */
/*  Global (top-right): approvals inbox, new-project, settings.       */
/*  Settings sections nest under Settings: see SETTINGS_SECTIONS.     */
/* ------------------------------------------------------------------ */

export type PrimaryTab = 'active' | 'closed' | 'packages'

export const PRIMARY_TABS: { key: PrimaryTab; label: string; route: Route }[] = [
  { key: 'active', label: 'Active', route: { name: 'portfolio' } },
  { key: 'closed', label: 'Closed', route: { name: 'closed' } },
  { key: 'packages', label: 'Reusable Packages', route: { name: 'capabilities' } },
]

/** Former primary-nav pages, now reached from Settings. Render a <SettingsNav/>-style list from this. */
export const SETTINGS_SECTIONS: { name: RouteName; label: string; description: string }[] = [
  { name: 'settings', label: 'General', description: 'Workspace, autonomy rules and notifications' },
  { name: 'agents', label: 'Agent configuration', description: 'Agent roster, authority and escalation' },
  { name: 'models', label: 'Model routing', description: 'Which models handle which engineering work' },
  { name: 'standards', label: 'Engineering governance', description: 'Standards, policies and gates' },
  { name: 'integrations', label: 'Integrations', description: 'Repositories, deploy targets and tools' },
  { name: 'cost', label: 'Spending limits', description: 'Budget limits, expenditure and efficiency' },
]

const SETTINGS_ROUTES = new Set<RouteName>(SETTINGS_SECTIONS.map((s) => s.name))

export const isSettingsRoute = (r: Route) => SETTINGS_ROUTES.has(r.name)

/** Which primary tab a route lights up; null for settings, approvals and login. */
export function tabFor(r: Route): PrimaryTab | null {
  switch (r.name) {
    case 'portfolio':
    case 'projects':
    case 'project':
    case 'assignment':
    case 'manager':
    case 'qualification':
    case 'release':
    case 'new-project':
      return 'active'
    case 'closed':
    case 'closed-project':
      return 'closed'
    case 'capabilities':
    case 'capability':
      return 'packages'
    default:
      return null
  }
}

/** Path form, for display and for the "copy link" affordance. */
export function toPath(r: Route): string {
  switch (r.name) {
    case 'project':
      return `/project/${r.projectId}${r.tab ? `?tab=${r.tab}` : ''}`
    case 'assignment':
      return `/project/${r.projectId}/assignment/${r.assignmentId}`
    case 'manager':
      return `/project/${r.projectId}/manager`
    case 'qualification':
      return r.projectId ? `/project/${r.projectId}/qualification` : '/qualification'
    case 'release':
      return r.projectId ? `/project/${r.projectId}/release` : '/release'
    case 'capability':
      return `/packages/${r.capabilityId}`
    case 'capabilities':
      return '/packages'
    case 'closed-project':
      return `/closed/${r.projectId}`
    case 'agents':
    case 'models':
    case 'standards':
    case 'integrations':
    case 'cost':
      return `/settings/${r.name}`
    default:
      return `/${r.name}`
  }
}

/** @deprecated Sidebar is gone; use tabFor(). Kept for older screens. */
export function navKeyFor(r: Route): NavKey {
  switch (r.name) {
    case 'project':
    case 'assignment':
    case 'manager':
    case 'qualification':
    case 'release':
    case 'new-project':
      return 'projects'
    case 'capability':
      return 'capabilities'
    default:
      return r.name as NavKey
  }
}

export type NavKey =
  | 'portfolio'
  | 'projects'
  | 'approvals'
  | 'capabilities'
  | 'standards'
  | 'agents'
  | 'cost'
  | 'integrations'
  | 'settings'

export const NAV_LABEL: Record<NavKey, string> = {
  portfolio: 'Portfolio',
  projects: 'Projects',
  approvals: 'Inbox',
  capabilities: 'Capability Library',
  standards: 'Engineering Standards',
  agents: 'Agent Management',
  cost: 'Cost & Efficiency',
  integrations: 'Integrations',
  settings: 'Settings',
}

export const ROUTE_LABEL: Record<RouteName, string> = {
  login: 'Sign in',
  portfolio: 'Active projects',
  projects: 'Active projects',
  closed: 'Closed projects',
  'closed-project': 'Closed project',
  models: 'Model routing',
  'new-project': 'New project',
  project: 'Command center',
  assignment: 'Assignment',
  manager: 'Product Manager',
  qualification: 'Qualification',
  release: 'Release',
  approvals: 'Inbox',
  capabilities: 'Reusable Packages',
  capability: 'Package',
  standards: 'Engineering Standards',
  agents: 'Agent Management',
  cost: 'Cost & Efficiency',
  integrations: 'Integrations',
  settings: 'Settings',
}

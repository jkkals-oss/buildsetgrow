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
      return `/capabilities/${r.capabilityId}`
    default:
      return `/${r.name}`
  }
}

/** Which sidebar item a route lights up. */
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
  approvals: 'Approval Inbox',
  capabilities: 'Capability Library',
  standards: 'Engineering Standards',
  agents: 'Agent Management',
  cost: 'Cost & Efficiency',
  integrations: 'Integrations',
  settings: 'Settings',
}

export const ROUTE_LABEL: Record<RouteName, string> = {
  login: 'Sign in',
  portfolio: 'Portfolio',
  projects: 'Projects',
  'new-project': 'New project',
  project: 'Command center',
  assignment: 'Assignment',
  manager: 'Product Manager',
  qualification: 'Qualification',
  release: 'Release',
  approvals: 'Approval Inbox',
  capabilities: 'Capability Library',
  capability: 'Capability',
  standards: 'Engineering Standards',
  agents: 'Agent Management',
  cost: 'Cost & Efficiency',
  integrations: 'Integrations',
  settings: 'Settings',
}

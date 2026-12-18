import { useSyncExternalStore } from 'react'

import { PROJECTS, type Project } from './data/projects'

/**
 * Tiny module-level store. Works in a screen opened on its own and in the
 * played design alike, with no provider. Each feature can make its own:
 *
 *   export const inboxStore = createStore({ decided: {} as Record<string, string> })
 *   const decided = useStore(inboxStore, (s) => s.decided)
 *   inboxStore.set((s) => ({ decided: { ...s.decided, a1: 'approved' } }))
 */
export type Store<T> = {
  get: () => T
  set: (patch: Partial<T> | ((state: T) => Partial<T>)) => void
  subscribe: (listener: () => void) => () => void
}

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial
  const listeners = new Set<() => void>()
  return {
    get: () => state,
    set: (patch) => {
      const next = typeof patch === 'function' ? patch(state) : patch
      state = { ...state, ...next }
      listeners.forEach((l) => l())
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export function useStore<T extends object, S>(store: Store<T>, selector: (state: T) => S): S {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.get()),
    () => selector(store.get()),
  )
}

/** App-wide state: the project registry and shell preferences. */
export type AppState = {
  projects: Project[]
  /** The project the global selector is scoped to; null = all projects. */
  selectedProjectId: string | null
  sidebarCollapsed: boolean
  search: string
  /** Counts shown beside sidebar items, e.g. { approvals: 7 }. Set by the screen that owns the data. */
  navCounts: Partial<Record<string, number>>
}

export const appStore = createStore<AppState>({
  projects: PROJECTS,
  selectedProjectId: null,
  sidebarCollapsed: false,
  search: '',
  navCounts: {},
})

export const useApp = <S,>(selector: (state: AppState) => S) => useStore(appStore, selector)

export function updateProject(id: string, patch: Partial<Project>) {
  appStore.set((s) => ({
    projects: s.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
  }))
}

export function addProject(project: Project) {
  appStore.set((s) => ({ projects: [...s.projects, project] }))
}

export function getProject(id: string | undefined) {
  return appStore.get().projects.find((p) => p.id === id)
}

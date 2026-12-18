import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpenCheck,
  Bot,
  Boxes,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Coins,
  FolderKanban,
  Inbox,
  LayoutGrid,
  LogOut,
  Plug,
  Plus,
  Search,
  Settings,
  type LucideIcon,
} from 'lucide-react'

import { appStore, useApp } from '../store'
import { useOperator } from '../../../OperatorContext'
import { NAV_LABEL, ROUTE_LABEL, navKeyFor, navigate, useRoute, type NavKey } from '../router'
import { StatusDot, projectTone } from './Status'

type Props = { children: React.ReactNode }

/** The persistent frame every screen renders inside. */
export function AppShell({ children }: Props) {
  const collapsed = useApp((s) => s.sidebarCollapsed)
  return (
    <div className="flex h-screen w-full overflow-hidden bg-canvas font-sans text-[13px] text-ink">
      <Sidebar collapsed={collapsed} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  )
}

const NAV: { key: NavKey; icon: LucideIcon }[] = [
  { key: 'portfolio', icon: LayoutGrid },
  { key: 'projects', icon: FolderKanban },
  { key: 'approvals', icon: Inbox },
  { key: 'capabilities', icon: Boxes },
  { key: 'standards', icon: BookOpenCheck },
  { key: 'agents', icon: Bot },
  { key: 'cost', icon: Coins },
  { key: 'integrations', icon: Plug },
]

function Sidebar({ collapsed }: { collapsed: boolean }) {
  const operator = useOperator()
  const route = useRoute()
  const active = navKeyFor(route)
  const counts = useApp((s) => s.navCounts)
  // Below md the rail is always icon-only.
  const wide = collapsed ? 'w-14' : 'w-14 md:w-56'
  const label = collapsed ? 'hidden' : 'hidden md:inline'

  const item = ({ key, icon: Icon }: { key: NavKey; icon: LucideIcon }) => {
    const on = active === key
    const count = counts[key]
    return (
      <button
        key={key}
        type="button"
        title={NAV_LABEL[key]}
        onClick={() => navigate({ name: key })}
        className={`group flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left transition-colors duration-150 ${
          on ? 'bg-surface font-medium text-ink shadow-[0_0_0_1px_var(--color-line)]' : 'text-ink-2 hover:bg-hover hover:text-ink'
        }`}
      >
        <Icon size={15} strokeWidth={1.75} className={on ? 'shrink-0 text-accent' : 'shrink-0'} />
        <span className={`${label} min-w-0 flex-1 truncate`}>{NAV_LABEL[key]}</span>
        {!!count && (
          <span className={`${label} rounded px-1.5 text-2xs font-medium tabular-nums ${on ? 'bg-accent-soft text-accent-strong' : 'bg-subtle text-ink-2'}`}>
            {count}
          </span>
        )}
      </button>
    )
  }

  return (
    <aside className={`${wide} flex shrink-0 flex-col border-r border-line bg-canvas transition-[width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]`}>
      <div className="flex h-12 items-center gap-2.5 border-b border-line px-3">
        <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-accent text-[11px] font-bold tracking-tight text-white">
          BSG
        </div>
        <div className={`${label} min-w-0 leading-tight`}>
          <div className="truncate font-display text-[17px] font-medium">bsgOS</div>
          <div className="truncate text-2xs text-ink-3">BuildSetGrow · internal</div>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2">
        {NAV.map(item)}
        <div className="my-2 h-px bg-line" />
        <button
          type="button"
          title="New project"
          onClick={() => navigate({ name: 'new-project' })}
          className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink"
        >
          <Plus size={15} strokeWidth={1.75} className="shrink-0" />
          <span className={`${label} truncate`}>New project</span>
        </button>
      </nav>

      <div className="flex flex-col gap-0.5 border-t border-line p-2">
        {item({ key: 'settings', icon: Settings })}
        <button
          type="button"
          title="Sign out"
          onClick={() => void operator.signOut()}
          className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink"
        >
          <LogOut size={15} strokeWidth={1.75} className="shrink-0" />
          <span className={`${label} truncate`}>Sign out</span>
        </button>
        <button
          type="button"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={() => appStore.set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed }))}
          className="hidden h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-ink-3 transition-colors duration-150 hover:bg-hover hover:text-ink md:flex"
        >
          {collapsed ? <ChevronsRight size={15} className="shrink-0" /> : <ChevronsLeft size={15} className="shrink-0" />}
          <span className={`${label} truncate`}>Collapse</span>
        </button>
      </div>
    </aside>
  )
}

function TopBar() {
  const operator = useOperator()
  const route = useRoute()
  const projects = useApp((s) => s.projects)
  const project = projects.find((p) => p.id === route.projectId)
  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-surface px-3 sm:px-4">
      <ProjectSelector />
      <div className="hidden min-w-0 items-center gap-1.5 text-ink-3 lg:flex">
        <span>/</span>
        <span className="truncate text-ink-2">
          {project && route.name !== 'project' ? `${project.name} · ` : ''}
          {ROUTE_LABEL[route.name]}
        </span>
      </div>
      <div className="ml-auto flex items-center gap-3">
        <GlobalSearch />
        <div
          title="Costs, execution states and integrations in this prototype are simulated"
          className="hidden shrink-0 items-center gap-1.5 rounded-md border border-dashed border-line-strong px-2 py-1 text-2xs font-medium text-ink-2 sm:flex"
        >
          <span className="size-1.5 rounded-full bg-accent" />
          Simulated environment
        </div>
        <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-2xs font-semibold text-white" title={operator.email}>
          {operator.email.startsWith("jasleen") ? "JK" : "A"}
        </div>
      </div>
    </header>
  )
}

function ProjectSelector() {
  const [open, setOpen] = useState(false)
  const projects = useApp((s) => s.projects)
  const selectedId = useApp((s) => s.selectedProjectId)
  const route = useRoute()
  const current = projects.find((p) => p.id === (route.projectId ?? selectedId))
  const ref = useOutside<HTMLDivElement>(() => setOpen(false))

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-8 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-[13px] transition-colors duration-150 hover:bg-subtle"
      >
        {current ? <StatusDot tone={projectTone(current.status)} /> : <FolderKanban size={14} className="text-ink-3" />}
        <span className="max-w-[9rem] truncate font-medium">{current ? current.name : 'All projects'}</span>
        <ChevronDown size={14} className="text-ink-3" />
      </button>
      {open && (
        <div className="absolute left-0 top-9 z-40 w-72 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-[0_8px_24px_-8px_rgba(31,29,26,0.18)]">
          <button
            type="button"
            onClick={() => {
              appStore.set({ selectedProjectId: null })
              navigate({ name: 'portfolio' })
              setOpen(false)
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-subtle"
          >
            <LayoutGrid size={14} className="text-ink-3" />
            <span className="font-medium">All projects</span>
          </button>
          <div className="my-1 h-px bg-line" />
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                appStore.set({ selectedProjectId: p.id })
                navigate({ name: 'project', projectId: p.id })
                setOpen(false)
              }}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-subtle"
            >
              <StatusDot tone={projectTone(p.status)} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{p.name}</span>
                <span className="block truncate text-2xs text-ink-3">{p.domain}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function GlobalSearch() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const projects = useApp((s) => s.projects)
  const ref = useOutside<HTMLDivElement>(() => setOpen(false))
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const results = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return []
    const proj = projects
      .filter((p) => `${p.name} ${p.domain}`.toLowerCase().includes(term))
      .map((p) => ({ id: `p-${p.id}`, label: p.name, meta: p.domain, go: () => navigate({ name: 'project', projectId: p.id }) }))
    const pages = (Object.keys(NAV_LABEL) as NavKey[])
      .filter((k) => NAV_LABEL[k].toLowerCase().includes(term))
      .map((k) => ({ id: `n-${k}`, label: NAV_LABEL[k], meta: 'Page', go: () => navigate({ name: k }) }))
    return [...proj, ...pages].slice(0, 8)
  }, [q, projects])

  return (
    <div ref={ref} className="relative">
      <label className="flex h-8 w-40 items-center gap-2 rounded-md border border-line bg-canvas px-2.5 text-ink-3 focus-within:border-line-strong focus-within:bg-surface sm:w-64">
        <Search size={14} className="shrink-0" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            appStore.set({ search: e.target.value })
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search projects, pages…"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-3"
        />
        <kbd className="hidden rounded border border-line px-1 font-mono text-2xs sm:inline">⌘K</kbd>
      </label>
      {open && results.length > 0 && (
        <div className="absolute right-0 top-9 z-40 w-72 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-[0_8px_24px_-8px_rgba(31,29,26,0.18)]">
          {results.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                r.go()
                setOpen(false)
                setQ('')
              }}
              className="flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left hover:bg-subtle"
            >
              <span className="truncate font-medium">{r.label}</span>
              <span className="shrink-0 truncate text-2xs text-ink-3">{r.meta}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function useOutside<T extends HTMLElement>(onOutside: () => void) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOutside()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  })
  return ref
}

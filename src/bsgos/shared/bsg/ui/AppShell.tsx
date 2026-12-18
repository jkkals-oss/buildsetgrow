import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Bell, LogOut, Plus, Search, Settings } from 'lucide-react'

import { useApp } from '../store'
import { useOperator } from '../../../OperatorContext'
import '../approvals' // keeps the inbox count in the store from first paint
import { CAPABILITIES } from '../data/capabilities'
import { PRIMARY_TABS, isSettingsRoute, navigate, tabFor, useRoute } from '../router'

type Props = { children: React.ReactNode }

/**
 * The persistent frame every screen renders inside: a slim top bar with the
 * brand, three primary tabs (Active · Closed · Reusable Packages) and the
 * global controls (search, inbox, new project, settings, operator menu).
 * Screens render their own <PageHeader/> and content as children.
 */
export function AppShell({ children }: Props) {
  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-canvas font-sans text-[13px] text-ink">
      <TopBar />
      <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  )
}

function TopBar() {
  return (
    <header className="shrink-0 border-b border-line bg-surface">
      <div className="flex h-12 items-center gap-3 px-3 sm:px-4 lg:gap-6">
        <Brand />
        <PrimaryTabs className="hidden md:flex" />
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <GlobalSearch />
          <div className="hidden xl:block"><SimulatedPill /></div>
          <InboxButton />
          <NewProjectButton />
          <SettingsButton />
          <UserMenu />
        </div>
      </div>
      {/* Below md the tabs take their own row so none of them wraps. */}
      <PrimaryTabs className="flex overflow-x-auto border-t border-line px-1 md:hidden" />
      <div className="flex justify-end border-t border-line px-3 py-1 xl:hidden"><SimulatedPill /></div>
    </header>
  )
}

function Brand() {
  return (
    <button
      type="button"
      onClick={() => navigate({ name: 'portfolio' })}
      className="flex shrink-0 items-center gap-2.5 rounded-md text-left"
      title="BuildSetGrow bsgOS"
    >
      <span className="flex size-7 items-center justify-center rounded-md bg-accent text-[11px] font-bold tracking-tight text-white">
        BSG
      </span>
      <span className="hidden leading-tight lg:block">
        <span className="block font-display text-[17px] font-medium">bsgOS</span>
        <span className="block text-2xs text-ink-3">BuildSetGrow · internal</span>
      </span>
    </button>
  )
}

function PrimaryTabs({ className = '' }: { className?: string }) {
  const route = useRoute()
  const current = tabFor(route)
  const projects = useApp((s) => s.projects)
  const counts = {
    active: projects.filter((p) => p.status !== 'completed').length,
    closed: projects.filter((p) => p.status === 'completed').length,
    packages: CAPABILITIES.length,
  }
  return (
    <nav className={`h-12 shrink-0 items-stretch gap-1 ${className}`} aria-label="Primary">
      {PRIMARY_TABS.map((t) => {
        const on = current === t.key
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => navigate(t.route)}
            aria-current={on ? 'page' : undefined}
            className={`relative flex shrink-0 items-center gap-2 whitespace-nowrap px-3 transition-colors duration-150 ${
              on ? 'font-medium text-ink' : 'text-ink-2 hover:text-ink'
            }`}
          >
            {t.label}
            <span className={`rounded px-1.5 text-2xs font-medium tabular-nums ${on ? 'bg-accent-soft text-accent-strong' : 'bg-subtle text-ink-3'}`}>
              {counts[t.key]}
            </span>
            {on && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-accent" />}
          </button>
        )
      })}
    </nav>
  )
}

function SimulatedPill() {
  return (
    <div
      title="All projects, engineering execution, expenditure and integrations in this prototype are simulated. Nothing shown is actual activity."
      className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-dashed border-line-strong px-2 py-1 text-2xs font-medium text-ink-2"
    >
      <span className="size-1.5 rounded-full bg-accent" />
      Simulated data
    </div>
  )
}

function InboxButton() {
  const route = useRoute()
  const count = useApp((s) => s.navCounts.approvals ?? 0)
  const on = route.name === 'approvals'
  return (
    <IconButton
      label={count ? `Approval inbox · ${count} pending` : 'Approval inbox'}
      on={on}
      onClick={() => navigate({ name: 'approvals' })}
    >
      <Bell size={16} strokeWidth={1.75} />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold tabular-nums leading-none text-white">
          {count}
        </span>
      )}
    </IconButton>
  )
}

function NewProjectButton() {
  return (
    <button
      type="button"
      onClick={() => navigate({ name: 'new-project' })}
      title="New project"
      className="flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-accent px-2 font-medium text-white transition-colors duration-150 hover:bg-accent-strong sm:px-2.5"
    >
      <Plus size={15} strokeWidth={2} />
      <span className="hidden sm:inline">New project</span>
    </button>
  )
}

function SettingsButton() {
  const route = useRoute()
  return (
    <IconButton label="Settings" on={isSettingsRoute(route)} onClick={() => navigate({ name: 'settings' })}>
      <Settings size={16} strokeWidth={1.75} />
    </IconButton>
  )
}

function UserMenu() {
  const operator = useOperator()
  const [open, setOpen] = useState(false)
  const ref = useOutside<HTMLDivElement>(() => setOpen(false))
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title={operator.email}
        aria-label="Operator menu"
        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-2xs font-semibold text-white"
      >
        {operator.email.startsWith("jasleen") ? "JK" : "A"}
      </button>
      {open && (
        <div className="absolute right-0 top-9 z-40 w-56 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-[0_8px_24px_-8px_rgba(31,29,26,0.18)]">
          <div className="px-3 py-2">
            <div className="font-medium">{operator.email.startsWith("jasleen") ? "Jasleen Kals" : "Adam"}</div>
            <div className="text-2xs text-ink-3">{operator.email}</div>
          </div>
          <div className="my-1 h-px bg-line" />
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              navigate({ name: 'settings' })
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-subtle"
          >
            <Settings size={14} className="text-ink-3" />
            Settings
          </button>
          <button
            type="button"
            onClick={() => void operator.signOut()}
            className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-subtle"
          >
            <LogOut size={14} className="text-ink-3" />
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}

function IconButton({ label, on, onClick, children }: { label: string; on?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`relative flex size-8 shrink-0 items-center justify-center rounded-md transition-colors duration-150 ${
        on ? 'bg-subtle text-ink' : 'text-ink-2 hover:bg-hover hover:text-ink'
      }`}
    >
      {children}
    </button>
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
      .map((p) => {
        const closed = p.status === 'completed'
        return {
          id: `p-${p.id}`,
          label: p.name,
          meta: closed ? 'Closed' : 'Active',
          go: () => navigate(closed ? { name: 'closed-project', projectId: p.id } : { name: 'project', projectId: p.id }),
        }
      })
    const pkgs = CAPABILITIES.filter((c) => `${c.name} ${c.category}`.toLowerCase().includes(term)).map((c) => ({
      id: `c-${c.id}`,
      label: c.name,
      meta: `Package · v${c.version}`,
      go: () => navigate({ name: 'capability', capabilityId: c.id }),
    }))
    return [...proj, ...pkgs].slice(0, 8)
  }, [q, projects])

  return (
    <div ref={ref} className="relative">
      <label className="flex h-8 w-8 items-center justify-center gap-2 rounded-md border border-line bg-canvas text-ink-3 focus-within:w-48 focus-within:justify-start focus-within:border-line-strong focus-within:bg-surface focus-within:px-2.5 sm:w-48 sm:justify-start sm:px-2.5 lg:w-60">
        <Search size={14} className="shrink-0" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search projects, packages…"
          className="w-0 min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-3 sm:w-auto"
        />
        <kbd className="hidden rounded border border-line px-1 font-mono text-2xs lg:inline">⌘K</kbd>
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

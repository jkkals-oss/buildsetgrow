import React from 'react'
import { ShieldCheck } from 'lucide-react'

import { AppShell } from './AppShell'
import { SETTINGS_SECTIONS, navigate, type RouteName } from '../router'

type Props = {
  /** The settings section this screen is. */
  section: RouteName
  children: React.ReactNode
}

/**
 * Settings hub: the app shell plus a left sub-nav over every former
 * primary-nav admin page (General, Agents, Model routing, Engineering
 * governance, Integrations, Spending). Screens render their own PageHeader
 * and content as children.
 */
export function SettingsLayout({ section, children }: Props) {
  return (
    <AppShell>
      <div className="flex min-h-full flex-col md:flex-row">
        <aside className="shrink-0 border-b border-line bg-canvas md:w-60 md:border-b-0 md:border-r">
          <div className="md:sticky md:top-0">
            <div className="hidden px-4 pb-2 pt-5 md:block">
              <h2 className="text-sm font-semibold">Settings</h2>
            </div>
            <nav aria-label="Settings" className="flex gap-1 overflow-x-auto px-2 py-2 md:flex-col md:gap-0.5 md:overflow-visible md:py-1">
              {SETTINGS_SECTIONS.map((s) => {
                const on = s.name === section
                return (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => navigate({ name: s.name })}
                    aria-current={on ? 'page' : undefined}
                    className={`flex shrink-0 flex-col rounded-md px-2.5 py-1.5 text-left transition-colors duration-150 md:py-2 ${
                      on ? 'bg-surface shadow-[0_0_0_1px_var(--color-line)]' : 'hover:bg-hover'
                    }`}
                  >
                    <span className={`whitespace-nowrap ${on ? 'font-medium text-ink' : 'text-ink-2'}`}>{s.label}</span>
                    <span className="hidden text-2xs leading-4 text-ink-3 md:block">{s.description}</span>
                  </button>
                )
              })}
            </nav>
            <AutonomyNote />
          </div>
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </AppShell>
  )
}

/** Explains that nothing here needs touching for builds to run. */
function AutonomyNote() {
  return (
    <div className="mx-3 mb-4 mt-3 hidden rounded-md border border-line bg-surface px-3 py-3 md:block">
      <div className="flex items-center gap-1.5 text-xs font-medium text-ok">
        <ShieldCheck size={13} strokeWidth={2} />
        Autonomous under default policy
      </div>
      <p className="mt-1 text-2xs leading-4 text-ink-2">
        Every build runs on these defaults without per-activity setup. Only the decisions marked for a human reach your inbox. Change a default only to change how every new project runs.
      </p>
    </div>
  )
}

/** One-line banner for the top of a settings section: what runs on its own here. */
export function DefaultPolicyNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-ok/20 bg-ok-soft px-3 py-2 text-xs text-ink-2">
      <ShieldCheck size={14} strokeWidth={2} className="mt-px shrink-0 text-ok" />
      <span>
        <span className="font-medium text-ok">Autonomous under default policy.</span> {children}
      </span>
    </div>
  )
}

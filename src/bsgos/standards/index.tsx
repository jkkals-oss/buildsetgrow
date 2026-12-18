import React, { useEffect, useState } from 'react'
import { FilePlus2 } from 'lucide-react'

import { SettingsLayout, DefaultPolicyNote } from '../shared/bsg/ui/SettingsLayout'
import { PageHeader } from '../shared/bsg/ui/PageHeader'
import { Tabs } from '../shared/bsg/ui/Tabs'
import { Button } from '../shared/bsg/ui/Button'
import { SimulatedTag } from '../shared/bsg/ui/Status'
import type { Route } from '../shared/bsg/router'
import { useExceptions, useOverlays, usePolicies } from '../shared/bsg/data/policies'

import { ActivityTab } from './components/ActivityTab'
import { RegistryTab } from './components/RegistryTab'
import { OverlaysTab } from './components/OverlaysTab'
import { ExceptionsTab } from './components/ExceptionsTab'
import { RoutingTab } from './components/RoutingTab'

type Props = Partial<typeof args> & { route?: Route }

export default function EngineeringStandards(props: Props) {
  const { tab: argTab } = { ...args, ...props }
  const routeTab = props.route?.tab
  // `policy:SEC-004` deep-links to a policy in the registry.
  const linkedPolicy = routeTab?.startsWith('policy:') ? routeTab.slice(7) : null
  const [tab, setTab] = useState(linkedPolicy ? 'registry' : routeTab ?? argTab)
  const [requesting, setRequesting] = useState(false)
  useEffect(() => {
    if (routeTab) setTab(routeTab.startsWith('policy:') ? 'registry' : routeTab)
  }, [routeTab])

  const policies = usePolicies()
  const overlays = useOverlays()
  const exceptions = useExceptions()
  const pending = exceptions.filter((e) => e.status === 'pending').length
  const hard = policies.filter((p) => p.mode === 'hard-block').length
  const mandatory = policies.filter((p) => p.mandatory).length
  const overlayCount = Object.values(overlays).reduce((n, o) => n + Object.keys(o).length, 0)

  // Model routing is its own Settings section, drawn from the routing tab.
  if (props.route?.name === 'models' || tab === 'routing') {
    return (
      <SettingsLayout section="models">
        <PageHeader
          title="Model routing"
          description="Which model handles each kind of engineering work, and what it costs. The dispatcher applies these routes to every assignment."
        />
        <div className="flex flex-col gap-5 px-4 py-6 sm:px-6">
          <DefaultPolicyNote>Each assignment is routed by these defaults and escalated to a stronger model only after a failed attempt.</DefaultPolicyNote>
          <RoutingTab />
        </div>
      </SettingsLayout>
    )
  }

  return (
    <SettingsLayout section="standards">
      <PageHeader
        title="Engineering governance"
        description="Policies enforced by software controls — scoped credentials, CI gates, the dispatcher and the budget ledger — not by instructions to agents. An agent cannot override a policy; only the named authority can grant a time-boxed exception."
        actions={
          <Button
            icon={FilePlus2}
            onClick={() => {
              setTab('exceptions')
              setRequesting(true)
            }}
          >
            Request exception
          </Button>
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-2">
          <span>
            Organisation profile <span className="font-mono text-ink">v14</span>
          </span>
          <span className="text-ink-3">·</span>
          <span>
            <span className="font-medium text-ink">{policies.length}</span> policies in 31 categories
          </span>
          <span className="text-ink-3">·</span>
          <span>
            <span className="font-medium text-ink">{hard}</span> hard blocks
          </span>
          <span className="text-ink-3">·</span>
          <span>
            <span className="font-medium text-ink">{mandatory}</span> mandatory
          </span>
          <span className="text-ink-3">·</span>
          <span>
            <span className="font-medium text-ink">{overlayCount}</span> project overlays
          </span>
          <SimulatedTag />
        </div>
        <div className="mb-4">
          <DefaultPolicyNote>Agents work inside these policies on every build. You are asked only when an exception is requested.</DefaultPolicyNote>
        </div>
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { id: 'activity', label: 'Governance activity' },
            { id: 'registry', label: 'Policy registry', count: policies.length },
            { id: 'profiles', label: 'Profiles & overlays', count: overlayCount },
            { id: 'exceptions', label: 'Exceptions', count: pending, tone: pending ? 'warn' : undefined },
          ]}
        />
      </PageHeader>

      <div className="px-4 py-6 sm:px-6">
        {tab === 'activity' && <ActivityTab onOpenExceptions={() => setTab('exceptions')} />}
        {tab === 'registry' && <RegistryTab key={linkedPolicy ?? 'none'} initialPolicy={linkedPolicy} />}
        {tab === 'profiles' && <OverlaysTab />}
        {tab === 'exceptions' && <ExceptionsTab requesting={requesting} onRequestDone={() => setRequesting(false)} />}
      </div>
    </SettingsLayout>
  )
}

export const args = {
  tab: 'activity',
}

export const argTypes = {
  tab: { control: 'select', options: ['activity', 'registry', 'profiles', 'exceptions', 'routing'] },
}

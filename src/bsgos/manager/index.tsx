import React, { useMemo, useState } from 'react'
import { ArrowLeft } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { Button, PageHeader, SimulatedTag, StatusBadge, Tabs } from '../shared/bsg/ui'
import { navigate, type Route } from '../shared/bsg/router'
import { useApp } from '../shared/bsg/store'
import { useEng } from '../shared/bsg/engineering'

import { ProjectState } from './components/ProjectState'
import { Conversation } from './components/Conversation'
import { DecisionRegister } from './components/DecisionRegister'
import { Responsibilities } from './components/Responsibilities'

type Props = Partial<typeof args> & { route?: Route }

export default function ProductManager(props: Props) {
  const { projectId: argProject, view, route } = { ...args, ...props }
  const projectId = route?.projectId ?? argProject
  return <ManagerView key={projectId} projectId={projectId} initialView={route?.tab ?? view} />
}

function ManagerView({ projectId, initialView }: { projectId: string; initialView: string }) {
  const project = useApp((s) => s.projects.find((p) => p.id === projectId) ?? s.projects[0])
  const all = useEng((s) => s.assignments)
  const list = useMemo(() => all.filter((a) => a.projectId === project.id), [all, project.id])
  const decisionCount = useEng((s) => s.decisions.filter((d) => d.projectId === project.id).length)
  const [tab, setTab] = useState(initialView)

  return (
    <AppShell>
      <PageHeader
        crumbs={[
          { label: 'Projects', to: { name: 'projects' } },
          { label: project.name, to: { name: 'project', projectId: project.id } },
          { label: 'Product Manager' },
        ]}
        title={
          <span className="flex flex-wrap items-center gap-2.5">
            Product Manager
            <StatusBadge tone={project.status === 'paused' ? 'idle' : project.status === 'completed' ? 'ok' : 'run'} label={project.status === 'paused' ? 'Holding' : project.status === 'completed' ? 'Closed' : 'Orchestrating'} />
            <SimulatedTag />
          </span>
        }
        description={
          <>
            Coordinates {list.length} assignments across 8 workstreams for {project.name}. Works from a structured project state, not a growing transcript —{' '}
            <span className="font-mono text-xs">pm-01 · o3</span>.
          </>
        }
        actions={
          <Button icon={ArrowLeft} onClick={() => navigate({ name: 'project', projectId: project.id })}>
            Command center
          </Button>
        }
      >
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { id: 'console', label: 'Console' },
            { id: 'register', label: 'Decision register', count: decisionCount },
            { id: 'responsibilities', label: 'Responsibilities & authority' },
          ]}
        />
      </PageHeader>

      <div className="px-4 py-5 sm:px-6">
        {tab === 'console' && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,440px)]">
            <ProjectState project={project} assignments={list} />
            <Conversation project={project} assignments={list} />
          </div>
        )}
        {tab === 'register' && <DecisionRegister project={project} />}
        {tab === 'responsibilities' && <Responsibilities project={project} assignments={list} />}
      </div>
    </AppShell>
  )
}

export const args = {
  projectId: 'synq',
  view: 'console',
}

export const argTypes = {
  projectId: { control: 'select', options: ['synq', 'thepmnow', 'adaptihire', 'barrelhopper'] },
  view: { control: 'radio', options: ['console', 'register', 'responsibilities'] },
}

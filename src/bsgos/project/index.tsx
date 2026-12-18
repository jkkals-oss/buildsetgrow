import React, { useMemo, useState } from 'react'
import { Bot, ExternalLink, GitBranch, Pause, Play } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { Button, PageHeader, ProgressBar, SimulatedTag, StatusBadge, Tabs, budgetTone, type TabItem } from '../shared/bsg/ui'
import { navigate, type Route } from '../shared/bsg/router'
import { PHASE_LABEL } from '../shared/bsg/data/projects'
import { updateProject, useApp } from '../shared/bsg/store'
import { duration, minutesSince, shortDateTime, usd } from '../shared/bsg/format'
import { logProjectEvent, projectAssignments, useEng } from '../shared/bsg/engineering'

import { Lifecycle } from './components/Lifecycle'
import { OverviewTab } from './components/OverviewTab'
import { EngineeringTab } from './components/EngineeringTab'
import { DependenciesTab } from './components/DependenciesTab'
import { DecisionsTab, ActivityTab, FilesTab, QualificationTab, ReleasesTab } from './components/SecondaryTabs'
import { TraceabilityTab } from './components/TraceabilityTab'
import { ApplicablePolicies } from '../shared/bsg/governance/ApplicablePolicies'
import { useProjectPolicies } from '../shared/bsg/data/policies'

type Props = Partial<typeof args> & { route?: Route }

export default function CommandCenter(props: Props) {
  const { projectId: argProject, tab: argTab, route } = { ...args, ...props }
  const projectId = route?.projectId ?? argProject
  const tab = route?.tab ?? argTab
  return <CommandCenterView key={`${projectId}/${tab}`} projectId={projectId} initialTab={tab} />
}

function CommandCenterView({ projectId, initialTab }: { projectId: string; initialTab: string }) {
  const project = useApp((s) => s.projects.find((p) => p.id === projectId) ?? s.projects[0])
  const all = useEng((s) => s.assignments)
  const list = useMemo(() => projectAssignments(all, project.id), [all, project.id])
  const [tab, setTab] = useState(initialTab)

  const accepted = list.filter((a) => a.status === 'accepted').length
  const attention = list.filter((a) => a.action)
  const failed = list.filter((a) => a.status === 'failed').length
  const paused = project.status === 'paused'
  const elapsed = project.status === 'completed' ? (new Date(project.etaAt).getTime() - new Date(project.startedAt).getTime()) / 60000 : minutesSince(project.startedAt)
  const buildWindow = (new Date(project.etaAt).getTime() - new Date(project.startedAt).getTime()) / 60000
  const decisions = useEng((s) => s.decisions.filter((d) => d.projectId === project.id).length)

  const tabs: TabItem[] = [
    { id: 'overview', label: 'Overview', count: attention.length || undefined, tone: 'warn' },
    { id: 'engineering', label: 'Engineering', count: list.length },
    { id: 'dependencies', label: 'Dependencies' },
    { id: 'traceability', label: 'Traceability' },
    { id: 'qualification', label: 'Qualification', count: failed || undefined, tone: 'err' },
    { id: 'decisions', label: 'Decisions', count: decisions },
    { id: 'policies', label: 'Applicable Policies' },
    { id: 'files', label: 'Files & Contracts' },
    { id: 'releases', label: 'Releases' },
    { id: 'activity', label: 'Activity' },
  ]

  const togglePause = () => {
    updateProject(project.id, { status: paused ? 'executing' : 'paused' })
    logProjectEvent(project.id, paused ? 'Resumed build execution' : 'Paused build execution — agents hold at next safe checkpoint', paused ? 'run' : 'idle')
  }

  return (
    <AppShell>
      <PageHeader
        crumbs={[{ label: 'Projects', to: { name: 'projects' } }, { label: project.name }]}
        title={
          <span className="flex flex-wrap items-center gap-2.5">
            {project.name}
            <StatusBadge build={project.status} />
          </span>
        }
        description={project.domain}
        actions={
          <>
            <a
              href={`https://${project.previewUrl}`}
              onClick={(e) => e.preventDefault()}
              className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[13px] text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink"
              title={project.previewUrl}
            >
              <ExternalLink size={14} strokeWidth={1.75} />
              Live preview
            </a>
            <a
              href={`https://github.com/${project.repo}`}
              onClick={(e) => e.preventDefault()}
              className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 font-mono text-xs text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink"
            >
              <GitBranch size={14} strokeWidth={1.75} />
              {project.repo}
            </a>
            <Button icon={Bot} onClick={() => navigate({ name: 'manager', projectId: project.id })}>
              Product Manager
            </Button>
            {project.status !== 'completed' && (
              <Button variant={paused ? 'primary' : 'secondary'} icon={paused ? Play : Pause} onClick={togglePause}>
                {paused ? 'Resume execution' : 'Pause execution'}
              </Button>
            )}
          </>
        }
      >
        <div className="grid grid-cols-2 gap-x-8 gap-y-4 pb-4 sm:grid-cols-3 lg:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))]">
          <div className="col-span-2 min-w-0 sm:col-span-3 lg:col-span-1">
            <div className="flex items-baseline justify-between gap-2 text-xs text-ink-2">
              <span className="flex items-center gap-1.5">
                Expenditure vs authorized budget <SimulatedTag />
              </span>
              <span className="tabular-nums text-ink-3">{Math.round((project.spentUsd / project.budgetUsd) * 100)}%</span>
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl font-semibold tabular-nums tracking-tight">{usd(project.spentUsd)}</span>
              <span className="text-xs text-ink-3">of {usd(project.budgetUsd)}</span>
            </div>
            <ProgressBar className="mt-1.5" value={project.spentUsd / project.budgetUsd} tone={budgetTone(project.spentUsd, project.budgetUsd)} marker={Math.min(1, elapsed / buildWindow)} />
            <div className="mt-1 text-2xs text-ink-3">Marker shows elapsed share of the delivery window</div>
          </div>
          <HeaderFigure label="Current phase" value={PHASE_LABEL[project.phase]} />
          <HeaderFigure label="Elapsed build time" value={duration(elapsed)} hint={`Started ${shortDateTime(project.startedAt)}`} />
          <HeaderFigure label="Assignments accepted" value={`${accepted} / ${list.length}`} hint={`${list.filter((a) => a.status === 'executing').length} executing now`} />
          <HeaderFigure
            label="Needs your decision"
            value={String(attention.length)}
            tone={attention.length ? 'text-warn' : 'text-ok'}
            hint={project.status === 'completed' ? 'Released' : `ETA ${shortDateTime(project.etaAt)}`}
          />
        </div>
        <Lifecycle project={project} assignments={list} onOpenTab={setTab} />
        <Tabs items={tabs} value={tab} onChange={setTab} className="mt-1" />
      </PageHeader>

      <div className="px-4 py-5 sm:px-6">
        {tab === 'overview' && <OverviewTab project={project} assignments={list} onOpenTab={setTab} />}
        {tab === 'engineering' && <EngineeringTab project={project} assignments={list} />}
        {tab === 'dependencies' && <DependenciesTab project={project} assignments={list} />}
        {tab === 'traceability' && <TraceabilityTab project={project} assignments={list} />}
        {tab === 'policies' && <ProjectPolicies projectId={project.id} name={project.name} />}
        {tab === 'qualification' && <QualificationTab project={project} assignments={list} />}
        {tab === 'decisions' && <DecisionsTab project={project} />}
        {tab === 'files' && <FilesTab project={project} assignments={list} />}
        {tab === 'releases' && <ReleasesTab project={project} assignments={list} />}
        {tab === 'activity' && <ActivityTab project={project} />}
      </div>
    </AppShell>
  )
}

function ProjectPolicies({ projectId, name }: { projectId: string; name: string }) {
  const policies = useProjectPolicies(projectId)
  return <ApplicablePolicies policies={policies} projectId={projectId} scopeLabel={`${name} (organisation default + project overlay)`} />
}

function HeaderFigure({ label, value, hint, tone = 'text-ink' }: { label: string; value: string; hint?: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <div className="truncate text-xs text-ink-2">{label}</div>
      <div className={`mt-1 truncate text-xl font-semibold tabular-nums tracking-tight ${tone}`}>{value}</div>
      {hint && <div className="mt-0.5 truncate text-2xs text-ink-3">{hint}</div>}
    </div>
  )
}

export const args = {
  projectId: 'synq',
  tab: 'overview',
}

export const argTypes = {
  projectId: { control: 'select', options: ['synq', 'thepmnow', 'adaptihire', 'barrelhopper'] },
  tab: { control: 'select', options: ['overview', 'engineering', 'dependencies', 'traceability', 'qualification', 'policies', 'decisions', 'files', 'releases', 'activity'] },
}

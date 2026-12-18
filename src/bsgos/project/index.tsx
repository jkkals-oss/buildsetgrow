import React, { useMemo, useState } from 'react'
import { ExternalLink, GitBranch, Pause, Play, ScrollText, ShieldCheck } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { Button, Drawer, PageHeader, ProgressBar, SimulatedTag, StatusBadge, budgetTone, type Tone } from '../shared/bsg/ui'
import { type Route } from '../shared/bsg/router'
import { PHASE_LABEL } from '../shared/bsg/data/projects'
import { updateProject, useApp } from '../shared/bsg/store'
import { useApprovals } from '../shared/bsg/approvals'
import { shortDateTime, usd } from '../shared/bsg/format'
import { logProjectEvent, projectAssignments, useEng } from '../shared/bsg/engineering'
import { contextFor } from '../shared/bsg/data/commandCenter'
import { requirementsFor, traceStatus } from '../shared/bsg/data/traceability'
import { ApplicablePolicies } from '../shared/bsg/governance/ApplicablePolicies'
import { useProjectPolicies } from '../shared/bsg/data/policies'

import { Section } from './components/Section'
import { PrdSection } from './components/PrdSection'
import { BuildPlanSection } from './components/BuildPlanSection'
import { PackagesSection } from './components/PackagesSection'
import { EngineeringTab } from './components/EngineeringTab'
import { TraceabilityTab } from './components/TraceabilityTab'
import { QualificationTab, ReleasesTab, ActivityTab, suiteSummary, releaseSummary } from './components/SecondaryTabs'
import { PreviewSection } from './components/PreviewSection'
import { BudgetSection } from './components/BudgetSection'
import { DecisionsSection } from './components/DecisionsSection'

type Props = Partial<typeof args> & { route?: Route }

export default function CommandCenter(props: Props) {
  const { projectId: argProject, section: argSection, route } = { ...args, ...props }
  const projectId = route?.projectId ?? argProject
  const section = SECTION_ALIAS[route?.tab ?? ''] ?? argSection
  return <CommandCenterView key={`${projectId}/${section}`} projectId={projectId} initialSection={section} />
}

function CommandCenterView({ projectId, initialSection }: { projectId: string; initialSection: string }) {
  const project = useApp((s) => s.projects.find((p) => p.id === projectId) ?? s.projects[0])
  const all = useEng((s) => s.assignments)
  const list = useMemo(() => projectAssignments(all, project.id), [all, project.id])
  const approvals = useApprovals((s) => s.pending.filter((a) => a.projectId === project.id))
  const ctx = contextFor(project.id)

  const reviews = list.filter((a) => a.action)
  const decisionCount = approvals.length + reviews.length
  const accepted = list.filter((a) => a.status === 'accepted').length
  const paused = project.status === 'paused'

  const reqs = requirementsFor(project.id, list)
  const traces = reqs.map((r) => traceStatus(r, list))
  const activeReqs = traces.filter((t) => t !== 'deferred').length
  const evidenced = traces.filter((t) => t === 'covered').length
  const gaps = traces.filter((t) => t === 'gap' || t === 'unevidenced' || t === 'failing').length
  const qual = suiteSummary(project)
  const release = releaseSummary(project, list)
  const reuse = ctx.packages.filter((p) => p.match === 'reuse').length
  const extend = ctx.packages.filter((p) => p.match === 'extend').length
  const fresh = ctx.packages.filter((p) => p.match === 'new').length
  const ratio = project.spentUsd / project.budgetUsd

  const [open, setOpen] = useState<Set<string>>(() => new Set([initialSection, ...(decisionCount ? ['decisions'] : [])]))
  const [drawer, setDrawer] = useState<'policies' | 'activity' | null>(null)
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  const jump = (id: string) => {
    setOpen((s) => new Set(s).add(id))
    requestAnimationFrame(() => document.getElementById(`cc-${id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
  }
  const allOpen = SECTIONS.every((s) => open.has(s.id))

  const togglePause = () => {
    updateProject(project.id, { status: paused ? 'executing' : 'paused' })
    logProjectEvent(project.id, paused ? 'Resumed build execution' : 'Paused build execution — agents hold at next safe checkpoint', paused ? 'run' : 'idle')
  }

  const status: Record<string, { tone: Tone; text: string }> = {
    prd: { tone: 'ok', text: `PRD ${ctx.prd.version} approved · ${ctx.prototype.screens} prototype screens` },
    plan: { tone: 'run', text: `${PHASE_LABEL[project.phase]} · ${reuse + extend} packages reused, ${fresh} new` },
    packages: { tone: 'ok', text: `${reuse} reuse · ${extend} extend · ${fresh} new engineering` },
    workstreams: { tone: reviews.length ? 'warn' : 'run', text: `${accepted} of ${list.length} assignments accepted${reviews.length ? ` · ${reviews.length} need review` : ''}` },
    coverage: { tone: gaps ? 'warn' : 'ok', text: `${evidenced} of ${activeReqs} requirements evidenced${gaps ? ` · ${gaps} gaps` : ''}` },
    qualification: { tone: qual.failed ? 'err' : qual.outstanding ? 'idle' : 'ok', text: qual.text },
    preview: { tone: 'ok', text: project.previewUrl },
    budget: { tone: budgetTone(project.spentUsd, project.budgetUsd) as Tone, text: `${usd(project.spentUsd)} of ${usd(project.budgetUsd)} · ${Math.round(ratio * 100)}%` },
    decisions: { tone: decisionCount ? 'warn' : 'ok', text: decisionCount ? `${decisionCount} waiting on you` : 'Nothing waiting' },
    release: { tone: release.met === release.total ? 'ok' : 'idle', text: `${release.met} of ${release.total} release conditions met` },
  }

  const body: Record<string, React.ReactNode> = {
    prd: <PrdSection project={project} ctx={ctx} />,
    plan: <BuildPlanSection project={project} ctx={ctx} assignments={list} onJump={jump} />,
    packages: <PackagesSection ctx={ctx} />,
    workstreams: <EngineeringTab project={project} assignments={list} />,
    coverage: <TraceabilityTab project={project} assignments={list} />,
    qualification: <QualificationTab project={project} assignments={list} />,
    preview: <PreviewSection project={project} />,
    budget: <BudgetSection project={project} assignments={list} />,
    decisions: <DecisionsSection project={project} assignments={list} approvals={approvals} />,
    release: <ReleasesTab project={project} assignments={list} />,
  }

  return (
    <AppShell>
      <PageHeader
        crumbs={[{ label: 'Active', to: { name: 'portfolio' } }, { label: project.name }]}
        title={
          <span className="flex flex-wrap items-center gap-2.5">
            {project.name}
            <StatusBadge build={project.status} />
          </span>
        }
        description={ctx.prd.summary}
        actions={
          <>
            <a
              href={`https://github.com/${project.repo}`}
              onClick={(e) => e.preventDefault()}
              className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 font-mono text-xs text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink"
            >
              <GitBranch size={14} strokeWidth={1.75} />
              {project.repo}
            </a>
            <Button icon={ExternalLink} onClick={() => jump('preview')}>
              Preview
            </Button>
            {project.status !== 'completed' && (
              <Button variant={paused ? 'primary' : 'secondary'} icon={paused ? Play : Pause} onClick={togglePause}>
                {paused ? 'Resume' : 'Pause'}
              </Button>
            )}
          </>
        }
      >
        <div className="grid grid-cols-2 gap-x-8 gap-y-4 pb-5 sm:grid-cols-4">
          <Figure label="Stage" value={PHASE_LABEL[project.phase]} hint={`${accepted} of ${list.length} assignments accepted`} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-ink-2">
              Spend <SimulatedTag />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-lg font-semibold tabular-nums tracking-tight">{usd(project.spentUsd)}</span>
              <span className="text-xs text-ink-3">of {usd(project.budgetUsd)}</span>
            </div>
            <ProgressBar className="mt-1.5 max-w-[180px]" size="xs" value={ratio} tone={budgetTone(project.spentUsd, project.budgetUsd)} />
          </div>
          <Figure label="Est. completion" value={shortDateTime(project.etaAt)} hint={`Started ${shortDateTime(project.startedAt)}`} />
          <button type="button" onClick={() => jump('decisions')} className="min-w-0 text-left">
            <Figure
              label="Your decisions"
              value={decisionCount ? `${decisionCount} waiting` : 'None'}
              tone={decisionCount ? 'text-warn' : 'text-ok'}
              hint={decisionCount ? 'Everything else proceeds autonomously' : 'Proceeding within budget and policy'}
            />
          </button>
        </div>
      </PageHeader>

      <div className="mx-auto grid max-w-[1400px] gap-6 px-4 py-5 sm:px-6 xl:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Sections" className="hidden xl:block">
          <div className="sticky top-5 space-y-0.5">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => jump(s.id)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink"
              >
                <span className={`size-1.5 shrink-0 rounded-full ${DOT[status[s.id].tone]}`} />
                <span className="truncate">{s.title}</span>
              </button>
            ))}
            <div className="my-2 h-px bg-line" />
            <button type="button" onClick={() => setDrawer('policies')} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink">
              <ShieldCheck size={13} className="shrink-0 text-ink-3" /> Applicable policies
            </button>
            <button type="button" onClick={() => setDrawer('activity')} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink">
              <ScrollText size={13} className="shrink-0 text-ink-3" /> Activity log
            </button>
          </div>
        </nav>

        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-2xs text-ink-3">
              Engineering execution and expenditure on this page are simulated <SimulatedTag />
            </p>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setDrawer('policies')} className="text-xs text-ink-2 transition-colors duration-150 hover:text-ink xl:hidden">
                Policies
              </button>
              <button type="button" onClick={() => setDrawer('activity')} className="text-xs text-ink-2 transition-colors duration-150 hover:text-ink xl:hidden">
                Activity
              </button>
              <button
                type="button"
                onClick={() => setOpen(allOpen ? new Set() : new Set(SECTIONS.map((s) => s.id)))}
                className="text-xs font-medium text-accent-strong transition-colors duration-150 hover:text-accent"
              >
                {allOpen ? 'Collapse all' : 'Expand all'}
              </button>
            </div>
          </div>
          <div className="overflow-hidden rounded-lg border border-line bg-surface">
            {SECTIONS.map((s) => (
              <Section key={s.id} id={s.id} title={s.title} summary={status[s.id].text} tone={status[s.id].tone} open={open.has(s.id)} onToggle={() => toggle(s.id)}>
                {body[s.id]}
              </Section>
            ))}
          </div>
        </div>
      </div>

      <Drawer open={drawer === 'policies'} onClose={() => setDrawer(null)} title="Applicable policies" subtitle="Organisation default plus this project’s overlay" width="max-w-[880px]">
        <ProjectPolicies projectId={project.id} name={project.name} />
      </Drawer>
      <Drawer open={drawer === 'activity'} onClose={() => setDrawer(null)} title="Activity log" subtitle={project.name}>
        <ActivityTab project={project} />
      </Drawer>
    </AppShell>
  )
}

export const args = {
  projectId: 'synq',
  section: 'workstreams',
}

export const argTypes = {
  projectId: { control: 'select', options: ['synq', 'thepmnow', 'adaptihire'] },
  section: { control: 'select', options: ['prd', 'plan', 'packages', 'workstreams', 'coverage', 'qualification', 'preview', 'budget', 'decisions', 'release'] },
}

const SECTIONS = [
  { id: 'prd', title: 'Approved PRD and prototype' },
  { id: 'plan', title: 'Build plan' },
  { id: 'packages', title: 'Reusable packages identified' },
  { id: 'workstreams', title: 'Parallel engineering workstreams' },
  { id: 'coverage', title: 'Requirement coverage' },
  { id: 'qualification', title: 'Qualification status' },
  { id: 'preview', title: 'Live application preview' },
  { id: 'budget', title: 'Budget and actual expenditure' },
  { id: 'decisions', title: 'Outstanding management decisions' },
  { id: 'release', title: 'Release readiness' },
]

/** Older tab ids, still used by links elsewhere, mapped to the section they now open. */
const SECTION_ALIAS: Record<string, string> = {
  overview: 'workstreams',
  engineering: 'workstreams',
  dependencies: 'workstreams',
  traceability: 'coverage',
  qualification: 'qualification',
  decisions: 'decisions',
  releases: 'release',
  release: 'release',
  files: 'plan',
  ...Object.fromEntries(SECTIONS.map((s) => [s.id, s.id])),
}

const DOT: Record<Tone, string> = {
  ok: 'bg-ok',
  warn: 'bg-warn',
  err: 'bg-err',
  run: 'bg-run',
  review: 'bg-review',
  idle: 'bg-idle',
  accent: 'bg-accent',
}

function ProjectPolicies({ projectId, name }: { projectId: string; name: string }) {
  const policies = useProjectPolicies(projectId)
  return <ApplicablePolicies policies={policies} projectId={projectId} scopeLabel={`${name} (organisation default + project overlay)`} />
}

function Figure({ label, value, hint, tone = 'text-ink' }: { label: string; value: string; hint?: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <div className="truncate text-xs text-ink-2">{label}</div>
      <div className={`mt-1 truncate text-lg font-semibold tabular-nums tracking-tight ${tone}`}>{value}</div>
      {hint && <div className="mt-0.5 truncate text-2xs text-ink-3">{hint}</div>}
    </div>
  )
}

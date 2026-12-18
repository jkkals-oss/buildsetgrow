import React, { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, Check, ChevronRight, Minus } from 'lucide-react'

import { Metric, SimulatedTag, StatusBadge, budgetTone } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'
import { usd } from '../../shared/bsg/format'
import { PHASE_LABEL } from '../../shared/bsg/data/projects'
import { PACKAGE_STATE, type ChangeRequest, type ClosedProject } from '../../shared/bsg/data/closed'

import { dateTime, longDate } from './format'

type Props = { project: ClosedProject; changeRequests: ChangeRequest[] }

/** One completed project: the figures that matter on top, the evidence in groups below. */
export function ProjectRecord({ project: p, changeRequests }: Props) {
  const verified = p.prd.requirements.filter((r) => r.verified).length
  const suitesPassed = p.qualification.suites.reduce((s, x) => s + x.passed, 0)
  const suitesTotal = p.qualification.suites.reduce((s, x) => s + x.total, 0)
  const maxPhase = Math.max(...p.phases.map((x) => x.hours))

  return (
    <div className="flex flex-col gap-5">
      {changeRequests.map((cr) => (
        <div key={cr.id} className="rounded-lg border border-run/25 bg-run-soft/50 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="run" label="Active" />
            <span className="font-mono text-xs font-medium">{cr.id}</span>
            <SimulatedTag />
          </div>
          <p className="mt-1.5 text-[13px] text-ink">{cr.scope}</p>
          <p className="mt-1 text-xs text-ink-2">
            Capped at {usd(cr.budgetCapUsd, 0)} and {cr.timeCapHours}h · {cr.requirementIds.length} requirement{cr.requirementIds.length === 1 ? '' : 's'} ·{' '}
            {cr.packageIds.length} package{cr.packageIds.length === 1 ? '' : 's'} reused
          </p>
        </div>
      ))}

      <p className="text-[13px] text-ink-2">{p.summary}</p>

      <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-line py-4 sm:grid-cols-4">
        <Metric
          label="Actual spend"
          value={usd(p.spentUsd, 2)}
          hint={`of ${usd(p.budgetUsd, 0)} budget`}
          tone={budgetTone(p.spentUsd, p.budgetUsd) === 'err' ? 'err' : undefined}
          simulated
        />
        <Metric label="Build duration" value={`${Math.round(p.durationHours)}h`} hint={`${longDate(p.startedAt)} → ${longDate(p.closedAt)}`} />
        <Metric label="Requirements met" value={`${verified}/${p.prd.requirements.length}`} hint={p.prd.version} />
        <Metric label="New packages" value={p.produced.length} hint={`${p.consumed.length} reused`} tone="ok" />
      </div>

      <div className="divide-y divide-line border-b border-line">
        <Section title="New reusable packages produced" meta={`${p.produced.length}`} defaultOpen>
          <ul className="flex flex-col gap-1">
            {p.produced.map((pkg) => (
              <li key={pkg.packageId}>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'capability', capabilityId: pkg.packageId })}
                  className="group -mx-2 flex w-[calc(100%+1rem)] items-start gap-3 rounded-md px-2 py-2 text-left transition-colors duration-150 hover:bg-subtle"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-medium text-ink">{pkg.name}</span>
                      <span className="font-mono text-2xs text-ink-3">v{pkg.version}</span>
                      <StatusBadge tone={PACKAGE_STATE[pkg.state].tone} label={PACKAGE_STATE[pkg.state].label} />
                    </div>
                    <p className="mt-0.5 text-xs text-ink-2">{pkg.summary}</p>
                  </div>
                  <ArrowUpRight size={14} className="mt-0.5 shrink-0 text-ink-3 transition-colors duration-150 group-hover:text-accent" />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-2xs text-ink-3">Identified, packaged and submitted for qualification automatically at close.</p>
        </Section>

        <Section title="Approved product requirements" meta={`${p.prd.version} · ${verified}/${p.prd.requirements.length} verified`}>
          <p className="mb-2 text-xs text-ink-2">
            Approved by {p.prd.approvedBy} on {longDate(p.prd.approvedAt)} · {p.prd.prototype}
          </p>
          <ul className="flex flex-col">
            {p.prd.requirements.map((r) => (
              <li key={r.id} className="flex items-start gap-2.5 py-1.5">
                {r.verified ? (
                  <Check size={14} className="mt-0.5 shrink-0 text-ok" aria-label="Verified" />
                ) : (
                  <Minus size={14} className="mt-0.5 shrink-0 text-warn" aria-label="Deferred" />
                )}
                <span className="w-14 shrink-0 font-mono text-2xs leading-5 text-ink-3">{r.id}</span>
                <span className="min-w-0 flex-1 text-[13px]">{r.text}</span>
                <span className="shrink-0 text-2xs text-ink-3">{r.verified ? r.priority : 'Deferred'}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Final application and deployment" meta={p.deployment.status}>
          <Facts
            rows={[
              ['Production URL', <span className="font-mono text-xs text-accent-strong">{p.deployment.url}</span>],
              ['Host and region', `${p.deployment.host} · ${p.deployment.region}`],
              ['Deployment', <span className="font-mono text-xs">{p.deployment.deploymentId}</span>],
              ['Deployed', dateTime(p.deployment.deployedAt)],
            ]}
          />
        </Section>

        <Section title="Source repository" meta={p.repo.slug}>
          <Facts
            rows={[
              ['Repository', <span className="font-mono text-xs">{p.repo.slug}</span>],
              ['Release tag', <span className="font-mono text-xs">{p.repo.tag} @ {p.repo.commit.slice(0, 7)}</span>],
              ['Branch', <span className="font-mono text-xs">{p.repo.branch}</span>],
              ['Pull requests merged', p.repo.mergedPrs],
            ]}
          />
        </Section>

        <Section title="Release version" meta={p.release.version}>
          <p className="mb-2 text-xs text-ink-2">Approved for production by {p.release.approvedBy}</p>
          <ul className="list-disc space-y-1 pl-4 text-[13px] marker:text-ink-3">
            {p.release.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </Section>

        <Section title="Qualification evidence" meta={`${p.qualification.reportId} · ${suitesPassed}/${suitesTotal} checks passed`}>
          <table className="w-full text-[13px]">
            <tbody>
              {p.qualification.suites.map((s) => (
                <tr key={s.name} className="border-b border-line last:border-b-0">
                  <td className="py-1.5 pr-3">{s.name}</td>
                  <td className={`py-1.5 text-right tabular-nums ${s.passed === s.total ? 'text-ok' : 'text-warn'}`}>
                    {s.passed}/{s.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {p.qualification.waivers.length > 0 && (
            <div className="mt-3">
              <div className="text-2xs font-medium text-ink-2">Accepted waivers</div>
              <ul className="mt-1 space-y-1 text-xs text-ink-2">
                {p.qualification.waivers.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}
        </Section>

        <Section title="Actual engineering expenditure" meta={`${usd(p.spentUsd, 2)} of ${usd(p.budgetUsd, 0)}`} simulated>
          <Facts rows={p.spend.map((s) => [s.label, <span className="tabular-nums">{usd(s.usd, 2)}</span>])} />
        </Section>

        <Section title="Build duration" meta={`${p.durationHours.toFixed(1)}h across ${p.phases.length} phases`}>
          <ul className="flex flex-col gap-1.5">
            {p.phases.map((ph) => (
              <li key={ph.phase} className="grid grid-cols-[7.5rem_1fr_3rem] items-center gap-3">
                <span className="truncate text-xs text-ink-2">{PHASE_LABEL[ph.phase]}</span>
                <span className="h-1.5 rounded-full bg-subtle">
                  <span className="block h-full rounded-full bg-ink-3" style={{ width: `${(ph.hours / maxPhase) * 100}%` }} />
                </span>
                <span className="text-right text-xs tabular-nums">{ph.hours.toFixed(1)}h</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Packages consumed" meta={p.consumed.length ? `${p.consumed.length}` : 'None, first build'}>
          {p.consumed.length === 0 ? (
            <p className="text-xs text-ink-2">The registry was empty when this project was built; everything was engineered new.</p>
          ) : (
            <ul className="flex flex-col">
              {p.consumed.map((c) => (
                <li key={c.packageId} className="flex items-baseline gap-3 py-1">
                  <button
                    type="button"
                    onClick={() => navigate({ name: 'capability', capabilityId: c.packageId })}
                    className="min-w-0 flex-1 truncate text-left text-[13px] text-ink underline-offset-2 hover:text-accent-strong hover:underline"
                  >
                    {c.name}
                  </button>
                  <span className="font-mono text-2xs text-ink-3">v{c.version}</span>
                  <span className="w-20 text-right text-2xs text-ink-2">{c.use}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Management decisions" meta={`${p.decisions.length}`}>
          <ol className="flex flex-col">
            {p.decisions.map((d) => (
              <li key={d.date + d.title} className="grid grid-cols-[6.5rem_1fr] gap-3 py-1.5">
                <span className="text-2xs leading-5 text-ink-3">{dateTime(d.date)}</span>
                <div className="min-w-0">
                  <div className="text-[13px] font-medium">{d.title}</div>
                  <div className="text-xs text-ink-2">
                    {d.decision} · <span className="text-ink-3">{d.by}</span>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Section>
      </div>
    </div>
  )
}

const EASE = [0.23, 1, 0.32, 1] as const

function Section({
  title,
  meta,
  simulated,
  defaultOpen = false,
  children,
}: {
  title: string
  meta?: React.ReactNode
  simulated?: boolean
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const reduce = useReducedMotion()
  return (
    <section>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 py-2.5 text-left transition-colors duration-150 hover:text-accent-strong"
      >
        <ChevronRight size={14} className={`shrink-0 text-ink-3 transition-transform duration-150 ease-out ${open ? 'rotate-90' : ''}`} />
        <span className="text-[13px] font-medium">{title}</span>
        {simulated && <SimulatedTag />}
        {meta && <span className="ml-auto truncate pl-3 text-xs text-ink-3">{meta}</span>}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="pb-4 pl-[22px]">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[minmax(0,10rem)_1fr] gap-x-4 gap-y-1.5 text-[13px]">
      {rows.map(([k, v]) => (
        <React.Fragment key={k}>
          <dt className="text-ink-2">{k}</dt>
          <dd className="min-w-0 break-words">{v}</dd>
        </React.Fragment>
      ))}
    </dl>
  )
}

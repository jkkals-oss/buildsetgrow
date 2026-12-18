import React, { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Link2, Loader2, Upload } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { Button, PageHeader, SimulatedTag } from '../shared/bsg/ui'
import { DefaultPolicyNote } from '../shared/bsg/ui/SettingsLayout'
import { navigate, type Route, type RouteName } from '../shared/bsg/router'
import { addProject, appStore } from '../shared/bsg/store'
import { addApproval } from '../shared/bsg/approvals'
import { CAPABILITIES } from '../shared/bsg/data/capabilities'
import { DEMO_NOW, usd } from '../shared/bsg/format'
import { EngineeringPlan } from './components/EngineeringPlan'
import { PackageCrossReference } from './components/PackageCrossReference'
import { DEFAULT_USED, planEstimate } from './components/packageMatches'

type Props = Partial<typeof args> & { route?: Route }

export default function NewProject(props: Props) {
  const { step: initialStep } = { ...args, ...props }
  const [step, setStep] = useState<Step>(initialStep)
  useEffect(() => setStep(initialStep), [initialStep])
  const [form, setForm] = useState<IntakeForm>(DEFAULT_FORM)
  const [checking, setChecking] = useState(false)
  const [used, setUsed] = useState<string[]>(DEFAULT_USED)

  const set = <K extends keyof IntakeForm>(k: K, v: IntakeForm[K]) => setForm((f) => ({ ...f, [k]: v }))
  const idx = STEPS.findIndex((s) => s.id === step)
  const canContinue = step !== 'product' || (form.name.trim() && form.prd.trim() && form.prototype.trim())

  const next = () => {
    if (step === 'limits') {
      // Simulated registry lookup; short, so it never outlasts the result it covers.
      setChecking(true)
      window.setTimeout(() => {
        setChecking(false)
        setStep('packages')
      }, 700)
      return
    }
    setStep(STEPS[idx + 1].id)
  }

  const start = () => {
    const est = planEstimate(used)
    const id = form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || `project-${Date.now()}`
    addProject({
      id,
      name: form.name.trim(),
      domain: form.description.split('.')[0].slice(0, 48) || 'New product',
      phase: 'architecture',
      status: 'executing',
      repo: `buildsetgrow/${id}`,
      previewUrl: `${id}-git-main-bsg.vercel.app`,
      budgetUsd: form.budget,
      spentUsd: 0,
      startedAt: DEMO_NOW.toISOString(),
      etaAt: new Date(DEMO_NOW.getTime() + est.elapsedHours * 3600_000).toISOString(),
    })
    addApproval({
      id: `APR-${2042 + appStore.get().projects.length}`,
      projectId: id,
      category: 'architecture',
      title: `Approve ${form.name.trim()} service boundaries and API contracts`,
      context: 'The Solution Architect has drafted the architecture from the approved plan. Engineering workstreams activate once it is approved.',
      requestedBy: 'Solution Architect',
      requestedAt: DEMO_NOW.toISOString(),
      blocks: 'All engineering workstreams',
      recommended: { id: 'approve', label: 'Approve architecture as planned', detail: 'Matches the engineering plan you approved at intake.', costUsd: 0, hours: 0 },
      alternatives: [{ id: 'revise', label: 'Merge ingestion and extraction into one service', detail: 'Fewer contracts; less isolation for retries.', costUsd: -8, hours: -2 }],
      evidence: [{ label: 'Architecture decision record ADR-001', ref: 'docs/adr/001-service-boundaries.md' }],
      ifApprove: 'Database, Backend, AI and Frontend workstreams start in parallel.',
      ifReject: 'Architect revises the proposal; workstreams stay queued.',
    })
    navigate({ name: 'project', projectId: id })
  }

  return (
    <AppShell>
      <PageHeader
        title="New project"
        description="Hand over an approved PRD and prototype. The system checks them against the reusable package registry, drafts a plan, and runs autonomously once you approve it."
        crumbs={[{ label: 'Active', to: { name: 'portfolio' } }, { label: 'New project' }]}
      />

      <div className="grid gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[200px_minmax(0,1fr)]">
        <ol className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-0.5">
          {STEPS.map((s, i) => {
            const done = i < idx
            const on = s.id === step
            return (
              <li key={s.id} className="shrink-0">
                <button
                  type="button"
                  disabled={i > idx}
                  onClick={() => setStep(s.id)}
                  className={`flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left transition-colors duration-150 disabled:cursor-default ${
                    on ? 'bg-surface font-medium text-ink shadow-[0_0_0_1px_var(--color-line)]' : done ? 'text-ink hover:bg-hover' : 'text-ink-3'
                  }`}
                >
                  <span
                    className={`flex size-5 shrink-0 items-center justify-center rounded-full text-2xs font-semibold ${
                      done ? 'bg-ok text-white' : on ? 'bg-accent text-white' : 'border border-line-strong text-ink-3'
                    }`}
                  >
                    {done ? <Check size={11} strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="whitespace-nowrap">{s.label}</span>
                </button>
              </li>
            )
          })}
        </ol>

        <div className="min-w-0">
          {checking ? (
            <div className="flex items-center gap-3 rounded-lg border border-line bg-surface px-5 py-8 text-ink-2">
              <Loader2 size={16} className="animate-spin text-run" />
              Cross-referencing the PRD and prototype against {CAPABILITIES.length} registry packages…
              <SimulatedTag />
            </div>
          ) : (
            <>
              {step === 'product' && <ProductStep form={form} set={set} />}
              {step === 'limits' && <LimitsStep form={form} set={set} />}
              {step === 'packages' && (
                <PackageCrossReference
                  name={form.name || 'Untitled'}
                  used={used}
                  onToggle={(id) => setUsed((u) => (u.includes(id) ? u.filter((x) => x !== id) : [...u, id]))}
                />
              )}
              {step === 'plan' && (
                <EngineeringPlan name={form.name || 'Untitled'} budget={form.budget} windowHours={form.window} used={used} onEditPackages={() => setStep('packages')} />
              )}

              <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                {idx > 0 && (
                  <Button variant="ghost" icon={ArrowLeft} onClick={() => setStep(STEPS[idx - 1].id)}>
                    Back
                  </Button>
                )}
                <div className="ml-auto flex items-center gap-3">
                  {step === 'plan' ? (
                    <>
                      <span className="hidden text-xs text-ink-2 sm:inline">Runs autonomously from here. Production stays locked behind your approval.</span>
                      <Button variant="primary" icon={Check} onClick={start}>
                        Approve &amp; Start Build
                      </Button>
                    </>
                  ) : (
                    <Button variant="primary" iconRight={ArrowRight} disabled={!canContinue} onClick={next}>
                      {step === 'limits' ? 'Check against package registry' : step === 'packages' ? 'Build engineering plan' : 'Continue'}
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </AppShell>
  )
}

export const args = {
  step: 'product' as Step,
}

export const argTypes = {
  step: { control: 'select', options: ['product', 'limits', 'packages', 'plan'] },
}

type Step = 'product' | 'limits' | 'packages' | 'plan'

const STEPS: { id: Step; label: string }[] = [
  { id: 'product', label: 'PRD & prototype' },
  { id: 'limits', label: 'Budget & window' },
  { id: 'packages', label: 'Package check' },
  { id: 'plan', label: 'Plan & approve' },
]

type IntakeForm = {
  name: string
  description: string
  prd: string
  acceptance: string
  prototype: string
  budget: number
  window: number
}

const DEFAULT_FORM: IntakeForm = {
  name: 'Ledgerline',
  description: 'Vendor invoice reconciliation for mid-market finance teams. Matches invoices received by email against purchase orders and flags discrepancies for approval.',
  prd: 'drive.google.com/ledgerline-prd-v3-approved.pdf',
  acceptance: 'AC-01 Invoices arriving at ap@ inbox are parsed within 2 minutes.\nAC-02 PO match accuracy ≥ 95% on the 400-invoice validation set.\nAC-03 Every approval is recorded with user, time and evidence.',
  prototype: 'magicpatterns.com/c/ledgerline-approved',
  budget: 500,
  window: 36,
}

type StepProps = { form: IntakeForm; set: <K extends keyof IntakeForm>(k: K, v: IntakeForm[K]) => void }

/* ───────────── Step 1 ───────────── */

function ProductStep({ form, set }: StepProps) {
  return (
    <FormSection title="PRD & prototype" description="What the agents will build, and how qualification will judge it.">
      <Field label="Project name">
        <input value={form.name} onChange={(e) => set('name', e.target.value)} className={INPUT} />
      </Field>
      <Field label="Product description">
        <textarea rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} className={TEXTAREA} />
      </Field>
      <Field label="Approved PRD" hint="Link or upload">
        <SourceInput value={form.prd} onChange={(v) => set('prd', v)} uploadLabel="Upload PDF" />
      </Field>
      <Field label="Approved prototype" hint="Imported through Magic Patterns">
        <SourceInput value={form.prototype} onChange={(v) => set('prototype', v)} uploadLabel="Upload source" />
      </Field>
      <Field label="Acceptance criteria" hint="Qualification evaluates against these">
        <textarea rows={3} value={form.acceptance} onChange={(e) => set('acceptance', e.target.value)} className={`${TEXTAREA} font-mono text-xs`} />
      </Field>
    </FormSection>
  )
}

/* ───────────── Step 2 ───────────── */

function LimitsStep({ form, set }: StepProps) {
  return (
    <FormSection title="Budget & window" description="The two limits this build plans within. Going past either comes to your inbox.">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Maximum budget">
          <div className="flex h-8 items-center rounded-md border border-line bg-surface focus-within:border-line-strong">
            <span className="pl-2.5 text-ink-3">$</span>
            <input
              type="number"
              min={50}
              step={10}
              value={form.budget}
              onChange={(e) => set('budget', Number(e.target.value))}
              className="min-w-0 flex-1 bg-transparent px-1.5 text-[13px] tabular-nums outline-none"
            />
          </div>
        </Field>
        <Field label="Target delivery window">
          <select value={form.window} onChange={(e) => set('window', Number(e.target.value))} className={INPUT}>
            {[24, 36, 48, 72].map((h) => (
              <option key={h} value={h}>
                {h} hours
              </option>
            ))}
          </select>
        </Field>
      </div>
      <p className="text-xs text-ink-2">
        Warning at {usd(form.budget * 0.85, 0)} · hard stop at {usd(form.budget, 0)} <SimulatedTag className="ml-1" />
      </p>

      <div className="flex flex-col gap-3">
        <DefaultPolicyNote>Everything else comes from your organisation defaults. Nothing needs setting per project.</DefaultPolicyNote>
        <dl className="divide-y divide-line rounded-md border border-line bg-surface text-[13px]">
          {INHERITED.map((d) => (
            <div key={d.label} className="grid gap-1 px-3 py-2.5 sm:grid-cols-[180px_minmax(0,1fr)_auto] sm:items-baseline sm:gap-4">
              <dt className="text-ink-2">{d.label}</dt>
              <dd className="text-ink">{d.value}</dd>
              <button type="button" onClick={() => navigate({ name: d.to })} className="justify-self-start text-xs text-ink-3 hover:text-accent sm:justify-self-end">
                Defaults
              </button>
            </div>
          ))}
        </dl>
      </div>
    </FormSection>
  )
}

const INHERITED: { label: string; value: string; to: RouteName }[] = [
  { label: 'Environment', value: 'New GitHub repo, Supabase project and Vercel previews', to: 'integrations' },
  { label: 'Model routing', value: 'Balanced: strong models for architecture and security only', to: 'models' },
  { label: 'Engineering governance', value: 'Organisation profile v14, all mandatory policies', to: 'standards' },
  { label: 'Qualification', value: 'All mandatory suites gate release', to: 'standards' },
  { label: 'Human approvals', value: 'Architecture, scope, schema, security, budget, release', to: 'settings' },
]

/* ───────────── Form helpers ───────────── */

const INPUT = 'h-8 w-full rounded-md border border-line bg-surface px-2.5 text-[13px] text-ink outline-none focus:border-line-strong'
const TEXTAREA = 'w-full rounded-md border border-line bg-surface px-2.5 py-2 text-[13px] leading-relaxed text-ink outline-none focus:border-line-strong'

function FormSection({ title, description, aside, children }: { title: string; description: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="max-w-3xl">
      <div className="mb-5">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          {title} {aside}
        </h2>
        <p className="mt-0.5 text-xs text-ink-2">{description}</p>
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline gap-2">
        <span className="text-xs font-medium text-ink">{label}</span>
        {hint && <span className="text-2xs text-ink-3">{hint}</span>}
      </div>
      {children}
    </div>
  )
}

function SourceInput({ value, onChange, uploadLabel }: { value: string; onChange: (v: string) => void; uploadLabel: string }) {
  return (
    <div className="flex gap-2">
      <div className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-line bg-surface px-2.5 focus-within:border-line-strong">
        <Link2 size={13} className="shrink-0 text-ink-3" />
        <input value={value} onChange={(e) => onChange(e.target.value)} className="min-w-0 flex-1 bg-transparent font-mono text-xs outline-none" />
        {value && <Check size={13} className="shrink-0 text-ok" />}
      </div>
      <Button icon={Upload} onClick={() => onChange(`uploads/${uploadLabel.includes('PDF') ? 'prd-approved.pdf' : 'prototype-source.zip'}`)}>
        <span className="hidden sm:inline">{uploadLabel}</span>
      </Button>
    </div>
  )
}

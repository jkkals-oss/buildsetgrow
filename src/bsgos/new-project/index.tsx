import React, { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Link2, Loader2, Upload } from 'lucide-react'

import { AppShell } from '../shared/bsg/ui/AppShell'
import { Button, PageHeader, SimulatedTag } from '../shared/bsg/ui'
import { navigate, type Route } from '../shared/bsg/router'
import { addProject, appStore } from '../shared/bsg/store'
import { addApproval } from '../shared/bsg/approvals'
import { DEMO_NOW, usd } from '../shared/bsg/format'
import { EngineeringPlan, planEstimate, CAPABILITY_OPTIONS } from './components/EngineeringPlan'

type Props = Partial<typeof args> & { route?: Route }

export default function NewProject(props: Props) {
  const { step: initialStep } = { ...args, ...props }
  const [step, setStep] = useState<Step>(initialStep)
  useEffect(() => setStep(initialStep), [initialStep])
  const [form, setForm] = useState<IntakeForm>(DEFAULT_FORM)
  const [generating, setGenerating] = useState(false)
  const [capabilities, setCapabilities] = useState<string[]>(CAPABILITY_OPTIONS.map((c) => c.id))

  const set = <K extends keyof IntakeForm>(k: K, v: IntakeForm[K]) => setForm((f) => ({ ...f, [k]: v }))
  const idx = STEPS.findIndex((s) => s.id === step)
  const canContinue = step !== 'product' || (form.name.trim() && form.prd.trim() && form.prototype.trim())

  const next = () => {
    if (step === 'parameters') {
      setGenerating(true)
      window.setTimeout(() => {
        setGenerating(false)
        setStep('plan')
      }, 900)
      return
    }
    setStep(STEPS[idx + 1].id)
  }

  const start = () => {
    const est = planEstimate(capabilities)
    const id = form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || `project-${Date.now()}`
    addProject({
      id,
      name: form.name.trim(),
      domain: form.description.split('.')[0].slice(0, 48) || 'New product',
      phase: 'architecture',
      status: 'executing',
      repo: form.githubMode === 'create' ? `buildsetgrow/${id}` : form.githubRepo,
      previewUrl: `${id}-git-main-bsg.vercel.app`,
      budgetUsd: form.budget,
      spentUsd: 6.4,
      startedAt: DEMO_NOW.toISOString(),
      etaAt: new Date(DEMO_NOW.getTime() + est.hours * 3600_000).toISOString(),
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
    navigate({ name: 'portfolio' })
  }

  return (
    <AppShell>
      <PageHeader
        title="New project"
        description="Hand over an approved PRD and prototype. The Product Manager drafts an engineering plan; nothing executes until you approve it."
        crumbs={[{ label: 'Projects', to: { name: 'portfolio' } }, { label: 'New project' }]}
      />

      <div className="grid gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[200px_minmax(0,1fr)]">
        {/* Steps */}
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
          {generating ? (
            <div className="flex items-center gap-3 rounded-lg border border-line bg-surface px-5 py-8 text-ink-2">
              <Loader2 size={16} className="animate-spin text-run" />
              Product Manager is reading the PRD and prototype, matching capabilities and drafting workstreams…
            </div>
          ) : (
            <>
              {step === 'product' && <ProductStep form={form} set={set} />}
              {step === 'environment' && <EnvironmentStep form={form} set={set} />}
              {step === 'parameters' && <ParametersStep form={form} set={set} />}
              {step === 'plan' && (
                <EngineeringPlan
                  name={form.name || 'Untitled'}
                  budget={form.budget}
                  windowHours={form.window}
                  selected={capabilities}
                  onToggle={(id) => setCapabilities((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]))}
                />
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
                      <span className="hidden text-xs text-ink-2 sm:inline">Starts architecture. Production stays locked behind your approval.</span>
                      <Button variant="primary" icon={Check} onClick={start}>
                        Approve &amp; Start Build
                      </Button>
                    </>
                  ) : (
                    <Button variant="primary" iconRight={ArrowRight} disabled={!canContinue} onClick={next}>
                      {step === 'parameters' ? 'Generate engineering plan' : 'Continue'}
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
  step: { control: 'select', options: ['product', 'environment', 'parameters', 'plan'] },
}

type Step = 'product' | 'environment' | 'parameters' | 'plan'

const STEPS: { id: Step; label: string }[] = [
  { id: 'product', label: 'Product definition' },
  { id: 'environment', label: 'Technical environment' },
  { id: 'parameters', label: 'Build parameters' },
  { id: 'plan', label: 'Engineering plan' },
]

type IntakeForm = {
  name: string
  description: string
  objectives: string
  prd: string
  acceptance: string
  prototype: string
  githubMode: 'connect' | 'create'
  githubRepo: string
  supabaseMode: 'connect' | 'create'
  supabaseProject: string
  vercelMode: 'connect' | 'create'
  vercelProject: string
  environments: string[]
  prodPermission: 'operator' | 'release-engineer' | 'disabled'
  budget: number
  window: number
  agents: number
  routing: 'economy' | 'balanced' | 'quality'
  security: string[]
  qualification: string[]
  approvalPolicy: 'strict' | 'standard' | 'lean'
}

const DEFAULT_FORM: IntakeForm = {
  name: 'Ledgerline',
  description: 'Vendor invoice reconciliation for mid-market finance teams. Matches invoices received by email against purchase orders and flags discrepancies for approval.',
  objectives: 'Cut manual invoice matching time by 70%.\nSurface duplicate or mismatched invoices before payment runs.\nGive controllers an auditable approval trail.',
  prd: 'drive.google.com/ledgerline-prd-v3-approved.pdf',
  acceptance: 'AC-01 Invoices arriving at ap@ inbox are parsed within 2 minutes.\nAC-02 PO match accuracy ≥ 95% on the 400-invoice validation set.\nAC-03 Every approval is recorded with user, time and evidence.',
  prototype: 'magicpatterns.com/c/ledgerline-approved',
  githubMode: 'create',
  githubRepo: 'buildsetgrow/ledgerline',
  supabaseMode: 'create',
  supabaseProject: 'ledgerline-dev',
  vercelMode: 'create',
  vercelProject: 'ledgerline',
  environments: ['development', 'staging', 'preview'],
  prodPermission: 'operator',
  budget: 400,
  window: 36,
  agents: 6,
  routing: 'balanced',
  security: ['rls', 'pii', 'secrets', 'deps'],
  qualification: ['functional', 'acceptance', 'architecture', 'contracts', 'security', 'ai', 'regression', 'readiness'],
  approvalPolicy: 'standard',
}

type StepProps = { form: IntakeForm; set: <K extends keyof IntakeForm>(k: K, v: IntakeForm[K]) => void }

/* ───────────── Step 1 ───────────── */

function ProductStep({ form, set }: StepProps) {
  return (
    <FormSection title="Product definition" description="What the agents will build, and how it will be judged.">
      <Field label="Project name">
        <input value={form.name} onChange={(e) => set('name', e.target.value)} className={INPUT} />
      </Field>
      <Field label="Product description">
        <textarea rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} className={TEXTAREA} />
      </Field>
      <Field label="Business objectives" hint="One per line">
        <textarea rows={3} value={form.objectives} onChange={(e) => set('objectives', e.target.value)} className={TEXTAREA} />
      </Field>
      <Field label="Approved PRD" hint="Link or upload">
        <SourceInput value={form.prd} onChange={(v) => set('prd', v)} uploadLabel="Upload PDF" />
      </Field>
      <Field label="Acceptance criteria" hint="Qualification evaluates against these">
        <textarea rows={3} value={form.acceptance} onChange={(e) => set('acceptance', e.target.value)} className={`${TEXTAREA} font-mono text-xs`} />
      </Field>
      <Field label="Approved design prototype" hint="Imported through Magic Patterns">
        <SourceInput value={form.prototype} onChange={(v) => set('prototype', v)} uploadLabel="Upload source" />
      </Field>
    </FormSection>
  )
}

/* ───────────── Step 2 ───────────── */

function EnvironmentStep({ form, set }: StepProps) {
  return (
    <FormSection
      title="Technical environment"
      description="Where code, data and deployments live. Connections are simulated in this prototype."
      aside={<SimulatedTag />}
    >
      <ServiceRow
        name="GitHub repository"
        mode={form.githubMode}
        onMode={(m) => set('githubMode', m)}
        value={form.githubRepo}
        onValue={(v) => set('githubRepo', v)}
        existing={['buildsetgrow/ledgerline', 'buildsetgrow/finance-core', 'buildsetgrow/sandbox']}
      />
      <ServiceRow
        name="Supabase project"
        mode={form.supabaseMode}
        onMode={(m) => set('supabaseMode', m)}
        value={form.supabaseProject}
        onValue={(v) => set('supabaseProject', v)}
        existing={['ledgerline-dev', 'bsg-shared-staging']}
      />
      <ServiceRow
        name="Vercel project"
        mode={form.vercelMode}
        onMode={(m) => set('vercelMode', m)}
        value={form.vercelProject}
        onValue={(v) => set('vercelProject', v)}
        existing={['ledgerline', 'bsg-previews']}
      />
      <Field label="Environments">
        <CheckGroup
          value={form.environments}
          onChange={(v) => set('environments', v)}
          options={[
            { id: 'development', label: 'Development', detail: 'Per-assignment branches' },
            { id: 'preview', label: 'Preview per branch', detail: 'Vercel preview URLs' },
            { id: 'staging', label: 'Staging', detail: 'Integrated release candidates' },
          ]}
        />
      </Field>
      <Field label="Production deployment">
        <RadioGroup
          value={form.prodPermission}
          onChange={(v) => set('prodPermission', v as IntakeForm['prodPermission'])}
          options={[
            { id: 'operator', label: 'Operator authorization required', detail: 'Release Engineer prepares; only you can release.' },
            { id: 'release-engineer', label: 'Release Engineer may deploy patches', detail: 'Patch releases with no migrations; anything else needs you.' },
            { id: 'disabled', label: 'No production access', detail: 'Builds stop at staging.' },
          ]}
        />
      </Field>
    </FormSection>
  )
}

/* ───────────── Step 3 ───────────── */

function ParametersStep({ form, set }: StepProps) {
  return (
    <FormSection title="Build parameters" description="Limits the Product Manager plans within. Exceeding any of them comes to your inbox.">
      <div className="grid gap-5 sm:grid-cols-3">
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
        <Field label={`Max concurrent agents · ${form.agents}`}>
          <input type="range" min={1} max={10} value={form.agents} onChange={(e) => set('agents', Number(e.target.value))} className="h-8 w-full accent-[var(--color-accent)]" />
        </Field>
      </div>

      <Field label="Model routing strategy">
        <RadioGroup
          value={form.routing}
          onChange={(v) => set('routing', v as IntakeForm['routing'])}
          options={[
            { id: 'economy', label: 'Cost-optimized', detail: 'Economical models by default; escalate on failure only.' },
            { id: 'balanced', label: 'Balanced', detail: 'Strong models for architecture, security and state; economical elsewhere.' },
            { id: 'quality', label: 'Quality-first', detail: 'Strong models throughout. Roughly 2.3× the spend.' },
          ]}
        />
      </Field>

      <Field label="Security requirements">
        <CheckGroup
          value={form.security}
          onChange={(v) => set('security', v)}
          options={[
            { id: 'rls', label: 'Row-level security on every table' },
            { id: 'pii', label: 'PII encrypted at rest' },
            { id: 'secrets', label: 'Secrets only in managed vault' },
            { id: 'deps', label: 'Dependency vulnerability scan' },
            { id: 'audit', label: 'Audit log on every write' },
          ]}
        />
      </Field>

      <Field label="Required qualification suites" hint="Release is blocked until these pass">
        <CheckGroup
          value={form.qualification}
          onChange={(v) => set('qualification', v)}
          options={[
            { id: 'functional', label: 'Functional requirements' },
            { id: 'acceptance', label: 'Acceptance criteria' },
            { id: 'architecture', label: 'Architecture compliance' },
            { id: 'contracts', label: 'Interface contracts' },
            { id: 'data', label: 'Data integrity' },
            { id: 'security', label: 'Security & authorization' },
            { id: 'ai', label: 'AI intelligence quality' },
            { id: 'browser', label: 'Browser and mobile' },
            { id: 'regression', label: 'Regression' },
            { id: 'readiness', label: 'Production readiness' },
          ]}
        />
      </Field>

      <Field label="Human approval policy">
        <RadioGroup
          value={form.approvalPolicy}
          onChange={(v) => set('approvalPolicy', v as IntakeForm['approvalPolicy'])}
          options={[
            { id: 'standard', label: 'Standard', detail: 'You approve architecture, scope, schema, security exceptions, budget and releases.' },
            { id: 'strict', label: 'Strict', detail: 'Also every design deviation and every corrective assignment.' },
            { id: 'lean', label: 'Lean', detail: 'Only budget increases, security exceptions and production releases.' },
          ]}
        />
      </Field>
      <p className="text-xs text-ink-2">
        Budget {usd(form.budget, 0)} · warning at {usd(form.budget * 0.85, 0)} · hard stop at {usd(form.budget, 0)}
      </p>
    </FormSection>
  )
}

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

function ServiceRow({
  name,
  mode,
  onMode,
  value,
  onValue,
  existing,
}: {
  name: string
  mode: 'connect' | 'create'
  onMode: (m: 'connect' | 'create') => void
  value: string
  onValue: (v: string) => void
  existing: string[]
}) {
  return (
    <Field label={name}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="inline-flex h-8 shrink-0 rounded-md border border-line bg-subtle p-0.5">
          {(['create', 'connect'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onMode(m)}
              className={`rounded px-2.5 text-xs transition-colors duration-150 ${mode === m ? 'bg-surface font-medium text-ink shadow-[0_0_0_1px_var(--color-line)]' : 'text-ink-2 hover:text-ink'}`}
            >
              {m === 'create' ? 'Create new' : 'Connect existing'}
            </button>
          ))}
        </div>
        {mode === 'create' ? (
          <input value={value} onChange={(e) => onValue(e.target.value)} className={`${INPUT} font-mono text-xs`} />
        ) : (
          <select value={existing.includes(value) ? value : existing[0]} onChange={(e) => onValue(e.target.value)} className={`${INPUT} font-mono text-xs`}>
            {existing.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        )}
      </div>
    </Field>
  )
}

function CheckGroup({ value, onChange, options }: { value: string[]; onChange: (v: string[]) => void; options: { id: string; label: string; detail?: string }[] }) {
  return (
    <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
      {options.map((o) => {
        const on = value.includes(o.id)
        return (
          <label key={o.id} className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={on}
              onChange={() => onChange(on ? value.filter((v) => v !== o.id) : [...value, o.id])}
              className="mt-0.5 size-3.5 accent-[var(--color-accent)]"
            />
            <span className="min-w-0">
              <span className="text-[13px] text-ink">{o.label}</span>
              {o.detail && <span className="block text-2xs text-ink-3">{o.detail}</span>}
            </span>
          </label>
        )
      })}
    </div>
  )
}

function RadioGroup({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { id: string; label: string; detail: string }[] }) {
  return (
    <div className="flex flex-col divide-y divide-line rounded-md border border-line bg-surface">
      {options.map((o) => (
        <label key={o.id} className="flex cursor-pointer items-start gap-2.5 px-3 py-2.5">
          <input type="radio" checked={value === o.id} onChange={() => onChange(o.id)} className="mt-0.5 size-3.5 accent-[var(--color-accent)]" />
          <span className="min-w-0">
            <span className="text-[13px] font-medium text-ink">{o.label}</span>
            <span className="block text-xs text-ink-2">{o.detail}</span>
          </span>
        </label>
      ))}
    </div>
  )
}

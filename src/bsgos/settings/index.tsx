import React, { useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'

import { useOperator } from '../OperatorContext'
import { SettingsLayout, DefaultPolicyNote } from '../shared/bsg/ui/SettingsLayout'
import { Button, PageHeader, SimulatedTag } from '../shared/bsg/ui'
import { navigate, type Route } from '../shared/bsg/router'
import { useCost } from '../shared/bsg/cost'
import { pct, usd } from '../shared/bsg/format'

type Props = Partial<typeof args> & { route?: Route }

export default function Settings(props: Props) {
  const operator = useOperator()
  const operatorEmail = operator.email
  const operatorName = operatorEmail.startsWith("jasleen") ? "Jasleen Kals" : "Adam"
  const org = useCost((s) => s.org)
  const [profile, setProfile] = useState({ name: operatorName, email: operatorEmail, timezone: 'America/Los_Angeles (PT)' })
  const [gated, setGated] = useState<Record<string, boolean>>(Object.fromEntries(APPROVAL_CATEGORIES.map((c) => [c.id, c.default])))
  const [autoBelow, setAutoBelow] = useState('25')
  const [sla, setSla] = useState('4 hours')
  const [notify, setNotify] = useState<Record<string, { email: boolean; slack: boolean }>>(
    Object.fromEntries(EVENTS.map((e) => [e.id, { email: e.email, slack: e.slack }])),
  )
  const [quiet, setQuiet] = useState(true)
  const [dirty, setDirty] = useState(false)
  const [saved, setSaved] = useState(false)
  const touch = () => {
    setDirty(true)
    setSaved(false)
  }

  return (
    <SettingsLayout section="settings">
      <PageHeader
        title="General"
        description="Organization defaults for BuildSetGrow. Every new project inherits them; none needs configuring per build."
        actions={
          <>
            {saved && (
              <span className="inline-flex items-center gap-1 text-xs text-ok">
                <Check size={13} /> Saved
              </span>
            )}
            <Button
              variant="primary"
              disabled={!dirty}
              onClick={() => {
                setDirty(false)
                setSaved(true)
              }}
            >
              Save changes
            </Button>
          </>
        }
      />

      <div className="mx-auto flex max-w-[960px] flex-col px-4 py-2 sm:px-6">
        <Section title="Operating mode" description="How much of each build runs without you.">
          <DefaultPolicyNote>
            Agents plan, build, test and qualify every project within the engineering standards and spending limits below. Work only stops for the decisions switched on under Approval defaults.
          </DefaultPolicyNote>
          <ul className="grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-2">
            {AUTONOMOUS_ACTIVITIES.map((a) => (
              <li key={a} className="flex items-start gap-2 text-ink-2">
                <Check size={13} className="mt-0.5 shrink-0 text-ok" />
                {a}
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Operator" description="The human authority for approvals and releases.">
          <Field label="Name">
            <TextInput value={profile.name} onChange={(v) => (setProfile({ ...profile, name: v }), touch())} />
          </Field>
          <Field label="Email">
            <span className="text-[13px] text-ink-2">{operatorEmail}</span>
          </Field>
          <Field label="Role">
            <span className="text-[13px] text-ink-2">Organization owner · release authority</span>
          </Field>
          <Field label="Time zone">
            <select
              value={profile.timezone}
              onChange={(e) => (setProfile({ ...profile, timezone: e.target.value }), touch())}
              className="h-8 w-full max-w-xs rounded-md border border-line bg-surface px-2 text-[13px] focus:border-accent focus:outline-none"
            >
              {['America/New_York (ET)', 'America/Chicago (CT)', 'America/Los_Angeles (PT)', 'Europe/London (GMT)'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
        </Section>

        <Section title="Approval defaults" description="Which decisions stop for a human. Everything else the Product Manager agent resolves and records in the decision register.">
          <div className="flex flex-col divide-y divide-line rounded-lg border border-line bg-surface">
            {APPROVAL_CATEGORIES.map((c) => (
              <label key={c.id} className="flex cursor-pointer items-center justify-between gap-4 px-3 py-2.5">
                <span className="min-w-0">
                  <span className="block text-[13px]">{c.label}</span>
                  <span className="block text-2xs text-ink-3">{c.locked ? 'Always requires human authorization' : gated[c.id] ? 'Requires human authorization' : 'Autonomous, recorded'}</span>
                </span>
                <Switch
                  on={gated[c.id]}
                  disabled={c.locked}
                  onChange={(v) => {
                    setGated({ ...gated, [c.id]: v })
                    touch()
                  }}
                />
              </label>
            ))}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Auto-approve budget increases under" stacked>
              <span className="flex h-8 w-32 items-center rounded-md border border-line bg-surface px-2 focus-within:border-accent">
                <span className="text-xs text-ink-3">$</span>
                <input
                  value={autoBelow}
                  onChange={(e) => (setAutoBelow(e.target.value.replace(/[^0-9]/g, '')), touch())}
                  className="w-full bg-transparent pl-1 text-[13px] tabular-nums focus:outline-none"
                />
              </span>
            </Field>
            <Field label="Escalate unanswered approvals after" stacked>
              <select
                value={sla}
                onChange={(e) => (setSla(e.target.value), touch())}
                className="h-8 w-40 rounded-md border border-line bg-surface px-2 text-[13px] focus:border-accent focus:outline-none"
              >
                {['1 hour', '2 hours', '4 hours', '8 hours', '24 hours'].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
          </div>
        </Section>

        <Section title="Notifications" description="Only exceptions reach you. Routine agent activity stays in each project's activity log.">
          <div className="overflow-hidden rounded-lg border border-line bg-surface">
            <div className="grid grid-cols-[minmax(0,1fr)_4rem_4rem] bg-subtle px-3 py-2 text-2xs font-medium text-ink-2">
              <span>Event</span>
              <span className="text-center">Email</span>
              <span className="flex items-center justify-center gap-1">
                Slack <SimulatedTag />
              </span>
            </div>
            {EVENTS.map((e) => (
              <div key={e.id} className="grid grid-cols-[minmax(0,1fr)_4rem_4rem] items-center border-t border-line px-3 py-2.5">
                <span className="text-[13px]">{e.label}</span>
                {(['email', 'slack'] as const).map((ch) => (
                  <span key={ch} className="flex justify-center">
                    <input
                      type="checkbox"
                      checked={notify[e.id][ch]}
                      onChange={(ev) => {
                        setNotify({ ...notify, [e.id]: { ...notify[e.id], [ch]: ev.target.checked } })
                        touch()
                      }}
                      className="size-3.5 accent-[var(--color-accent)]"
                    />
                  </span>
                ))}
              </div>
            ))}
          </div>
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-[13px]">
            <Switch on={quiet} onChange={(v) => (setQuiet(v), touch())} />
            Quiet hours 10 pm – 7 am, except hard stops and failed production releases
          </label>
        </Section>

        <Section title="Spending limits" description="Managed with the cost data they act on.">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-3">
            <div className="text-[13px]">
              Organization limit <span className="font-medium tabular-nums">{usd(org.limitUsd)}</span> per month
              <span className="text-ink-3">
                {' '}
                · warn at {pct(org.warnAt)}
                {org.hardStop ? ` · hard stop at ${pct(org.stopAt)}` : ' · no hard stop'}
              </span>
            </div>
            <Button size="sm" iconRight={ArrowRight} onClick={() => navigate({ name: 'cost', tab: 'limits' })}>
              Manage limits
            </Button>
          </div>
        </Section>
      </div>
    </SettingsLayout>
  )
}

export const args = {
  operatorName: 'Operator',
  operatorEmail: '',
}

export const argTypes = {
  operatorName: { control: 'text' },
  operatorEmail: { control: 'text' },
}

const AUTONOMOUS_ACTIVITIES = [
  'Cross-referencing each PRD against the package registry',
  'Splitting work into parallel workstreams',
  'Routing each task to a model by policy',
  'Retrying and correcting failed assignments',
  'Running qualification suites before release',
  'Packaging new reusable capabilities for qualification',
]

const APPROVAL_CATEGORIES = [
  { id: 'architecture', label: 'Architecture decisions', default: true },
  { id: 'scope', label: 'Scope changes', default: true },
  { id: 'design', label: 'Design deviations', default: true },
  { id: 'security', label: 'Security exceptions', default: true, locked: true },
  { id: 'budget', label: 'Budget increases', default: true },
  { id: 'qualification', label: 'Failed qualification dispositions', default: true },
  { id: 'database', label: 'Database schema changes', default: false },
  { id: 'release', label: 'Production releases', default: true, locked: true },
]

const EVENTS = [
  { id: 'approval', label: 'Approval required', email: true, slack: true },
  { id: 'warn', label: 'Spend crosses a warning threshold', email: true, slack: false },
  { id: 'stop', label: 'Hard stop reached', email: true, slack: true },
  { id: 'qual', label: 'Qualification failed', email: false, slack: true },
  { id: 'retry', label: 'Repeated failure escalated', email: false, slack: true },
  { id: 'release', label: 'Release candidate ready', email: true, slack: true },
]

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-line py-7 last:border-b-0 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-8">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-1 text-xs leading-5 text-ink-2">{description}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-3">{children}</div>
    </section>
  )
}

function Field({ label, children, stacked }: { label: string; children: React.ReactNode; stacked?: boolean }) {
  return (
    <label className={stacked ? 'flex flex-col gap-1.5' : 'grid items-center gap-1.5 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-4'}>
      <span className="text-xs text-ink-2">{label}</span>
      {children}
    </label>
  )
}

function TextInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 w-full max-w-xs rounded-md border border-line bg-surface px-2 text-[13px] focus:border-accent focus:outline-none"
    />
  )
}

function Switch({ on, onChange, disabled }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={(e) => {
        e.preventDefault()
        onChange(!on)
      }}
      className={`relative h-4 w-7 shrink-0 rounded-full transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 ${on ? 'bg-accent' : 'bg-line-strong'}`}
    >
      <span className={`absolute top-0.5 size-3 rounded-full bg-white transition-transform duration-150 ease-out ${on ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
    </button>
  )
}

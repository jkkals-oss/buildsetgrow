import React, { useState } from 'react'
import { Search } from 'lucide-react'
import { SettingsLayout } from '../shared/bsg/ui/SettingsLayout'
import { PageHeader, Tabs, StatusBadge } from '../shared/bsg/ui'
import { BEES, BLCP, POLICY_MANIFEST } from './registry'

const tabs = [
  { id: 'bees', label: 'Engineering standards', count: BEES.length },
  { id: 'blcp', label: 'LLM coordination', count: BLCP.length },
  { id: 'authority', label: 'Authority' },
  { id: 'templates', label: 'Execution templates' },
  { id: 'activity', label: 'Enforcement activity', count: 0 },
]

export default function Governance() {
  const [tab, setTab] = useState('bees')
  const [query, setQuery] = useState('')
  const rules = tab === 'bees' ? BEES : BLCP
  const visible = rules.filter(rule =>
    [rule.id, rule.title, ...rule.clauses.map(c => c.id + ' ' + c.text)].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  )
  return <SettingsLayout section="standards">
    <PageHeader title="Engineering governance"
      description="Versioned engineering standards and coordination rules from the BSG master build specification."
      actions={<StatusBadge tone="idle" label="Registered · not enforced" />}>
      <Tabs items={tabs} value={tab} onChange={setTab} />
    </PageHeader>
    <div className="flex max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6">
      <div className="rounded-lg border border-line bg-surface p-4">
        <div className="font-medium">BEES &amp; BLCP v{POLICY_MANIFEST.version}</div>
        <p className="mt-1 text-xs text-ink-2">{POLICY_MANIFEST.interpretation}</p>
        <p className="mt-2 text-xs text-ink-3">Registered requirements. Dispatch, CI and budget enforcement have not been implemented.</p>
      </div>
      {(tab === 'bees' || tab === 'blcp') && <>
        <label className="flex h-9 max-w-sm items-center gap-2 rounded-md border border-line bg-surface px-3 text-ink-3">
          <Search size={14} /><input aria-label="Search rules" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search rule, ID or requirement…" className="min-w-0 flex-1 bg-transparent text-ink outline-none" />
        </label>
        <div className="text-xs text-ink-3">{visible.length} of {rules.length} rule groups</div>
        <div className="divide-y divide-line rounded-lg border border-line bg-surface">
          {visible.map(rule => <details key={rule.id} className="group">
            <summary className="cursor-pointer list-none px-4 py-3 hover:bg-subtle">
              <span className="mr-3 font-mono text-xs text-accent-strong">{rule.id}</span>
              <span className="font-medium">{rule.title}</span>
              <span className="float-right text-xs text-ink-3">{rule.clauses.length} clauses</span>
            </summary>
            <div className="flex flex-col gap-4 px-4 pb-4">
              {rule.clauses.map(clause => <div key={clause.id} className="border-l border-line pl-3">
                <div className="mb-1 font-mono text-2xs text-ink-3">{clause.id}</div>
                <div className="whitespace-pre-wrap break-words text-xs leading-relaxed text-ink-2">{clause.text}</div>
              </div>)}
            </div>
          </details>)}
          {!visible.length && <p className="p-4 text-ink-3">No matching rules.</p>}
        </div>
      </>}
      {tab === 'authority' && <>
        <Document title="Coordination organization and lifecycle" text={POLICY_MANIFEST.organization} />
        <Document title="Proposed agent authority and execution contract" note={POLICY_MANIFEST.authorityStatus} text={POLICY_MANIFEST.authority} />
      </>}
      {tab === 'templates' && <Document title="Assignment and policy record templates" text={POLICY_MANIFEST.templates} />}
      {tab === 'activity' && <p className="rounded-lg border border-line bg-surface p-5 text-ink-2">No enforcement events, exceptions or project overrides recorded. Runtime enforcement is not connected.</p>}
      <footer className="break-all text-2xs text-ink-3">{POLICY_MANIFEST.source} · SHA-256 {POLICY_MANIFEST.sourceSha256}</footer>
    </div>
  </SettingsLayout>
}
export function Document({ title, note, text }: {title: string; note?: string; text: string}) {
  return <section className="rounded-lg border border-line bg-surface p-4">
    <h2 className="font-medium">{title}</h2>
    {note && <p className="mt-1 text-xs text-warn">{note}</p>}
    <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-ink-2">{text}</pre>
  </section>
}

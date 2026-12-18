import React from 'react'
import { useOperator } from '../OperatorContext'
import { SettingsLayout } from '../shared/bsg/ui/SettingsLayout'
import { PageHeader, StatusBadge, Metric, Button } from '../shared/bsg/ui'
import { navigate, type Route } from '../shared/bsg/router'
import { POLICY_MANIFEST } from '../governance/registry'
import { Document } from '../governance'
import GitHubConnection from '../integrations/github/GitHubConnection'

const roles = [
  ['Product Manager', 'Scope interpretation, coordination, delegated acceptance and escalation'],
  ['Design Lead', 'Approved experience fidelity and bounded corrections'],
  ['Engineering Manager / Architect', 'Architecture, contracts, dependencies and integration'],
  ['Implementers', 'Scoped frontend, backend, database, intelligence and integration work'],
  ['Security / independent evaluator', 'Independent review of exact candidate and evidence'],
  ['Release engineer', 'Prepare and execute specifically authorized releases'],
  ['Deterministic orchestrator', 'Policy, scheduling, reservations and state transitions'],
]
const tiers = [
  ['0', 'Deterministic', 'Formatting, lint, schema, tests and generation; no LLM'],
  ['1', 'Economical', 'Bounded boilerplate, copy, docs and simple extraction'],
  ['2', 'General', 'Ordinary features and cross-file implementation/debugging'],
  ['3', 'Strong reasoning', 'Architecture, authorization, state/RLS and complex diagnosis'],
  ['4', 'Human', 'Consequential judgment and authority boundaries'],
]
export default function InitialSettings({ route }: {route?: Route}) {
  const operator = useOperator()
  const section = route?.name ?? 'settings'
  const headings: Record<string, [string,string]> = {
    settings: ['General', 'Workspace identity and governance baseline.'],
    agents: ['Agent configuration', 'Logical roles defined by the coordination protocol. No agents are activated.'],
    models: ['Model routing', 'BEES-18 routing tiers. Provider and model assignments are not configured.'],
    integrations: ['Integrations', 'Engineering service connections. Verify each connection before using it.'],
    cost: ['Spending limits', 'No budget authorization or metered engineering activity has been recorded.'],
  }
  const [title, description] = headings[section] ?? headings.settings
  return <SettingsLayout section={section}>
    <PageHeader title={title} description={description} />
    <div className="flex max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6">
      {section === 'settings' && <>
        <Panel title="Operator"><p className="text-ink-2">{operator.email}</p></Panel>
        <Panel title="Governance baseline"><p>BEES / BLCP v{POLICY_MANIFEST.version} · Registered</p><Button className="mt-3" onClick={() => navigate({name:'standards'})}>Review rules</Button></Panel>
      </>}
      {section === 'agents' && <>
        <Panel title="Logical roles">{roles.map(([name, detail]) => <Record key={name} name={name} detail={detail} status="Not activated" />)}</Panel>
        <Document title="Proposed authority matrix" note={POLICY_MANIFEST.authorityStatus} text={POLICY_MANIFEST.authority} />
      </>}
      {section === 'models' && <Panel title="Routing policy">{tiers.map(([id,name,detail]) => <Record key={id} name={`Tier ${id} · ${name}`} detail={detail} status={id === '0' || id === '4' ? 'Policy only' : 'No model configured'} />)}</Panel>}
      {section === 'integrations' && <><GitHubConnection /><Panel title="Other engineering connections">
        {['Supabase (engineering data)', 'Vercel', 'OpenAI / model provider', 'Frontend source import'].map(name => <Record key={name} name={name} detail="No engineering connector verified in bsgOS." status="Not configured" />)}
        <p className="mt-3 text-xs text-ink-3">Operator authentication is separate from these engineering connections.</p>
      </Panel></>}
      {section === 'cost' && <>
        <Panel title="Spend ledger"><div className="grid grid-cols-2 gap-4 sm:grid-cols-3"><Metric label="Recorded spend" value="$0" hint="No receipts" /><Metric label="Reservations" value="$0" /><Metric label="Authorized budget" value="Not set" /></div></Panel>
        <Panel title="Budget controls"><p className="text-ink-2">BEES-19 requires a reservation before dispatch and human approval for cap increases. No dispatcher or metering is connected.</p><Button className="mt-3" onClick={() => navigate({name:'standards'})}>Review governance</Button></Panel>
      </>}
    </div>
  </SettingsLayout>
}
function Panel({ title, children }: {title:string; children:React.ReactNode}) {
  return <section className="rounded-lg border border-line bg-surface p-4"><h2 className="mb-3 font-medium">{title}</h2>{children}</section>
}
function Record({name,detail,status}:{name:string;detail:string;status:string}) {
  return <div className="flex flex-wrap items-start justify-between gap-2 border-t border-line py-3">
    <div><div className="font-medium">{name}</div><p className="mt-1 text-xs text-ink-2">{detail}</p></div>
    <StatusBadge tone="idle" label={status} />
  </div>
}

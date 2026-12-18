import React, { useState } from 'react'
import { AppShell } from '../shared/bsg/ui/AppShell'
import { Button, PageHeader } from '../shared/bsg/ui'
import { navigate } from '../shared/bsg/router'

const stages = ['PRD & prototype', 'Budget & window', 'Package check', 'Plan & approve']
const input = 'w-full rounded-md border border-line bg-surface px-3 py-2 text-ink outline-none focus:border-accent'
export default function Intake() {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [prd, setPrd] = useState('')
  const [source, setSource] = useState('')
  const [prdFile, setPrdFile] = useState<File | null>(null)
  const [sourceFile, setSourceFile] = useState<File | null>(null)
  const [criteria, setCriteria] = useState('')
  const [budget, setBudget] = useState('')
  const [windowHours, setWindowHours] = useState('')
  return <AppShell>
    <PageHeader title="New project" description="Prepare an approved PRD and frontend source for engineering intake."
      crumbs={[{label:'Active',to:{name:'portfolio'}},{label:'New project'}]} />
    <div className="grid gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[200px_minmax(0,1fr)]">
      <ol className="flex gap-2 overflow-x-auto lg:flex-col">{stages.map((label,i) => <li key={label}>
        <button type="button" disabled={i>step} onClick={()=>setStep(i)} className={`flex w-full items-center gap-2 whitespace-nowrap rounded-md px-2.5 py-2 text-left ${step===i?'bg-surface font-medium shadow-[0_0_0_1px_var(--color-line)]':'text-ink-3'}`}>
          <span className="rounded-full border border-line px-2 py-0.5 text-xs">{i+1}</span>{label}
        </button>
      </li>)}</ol>
      <section className="max-w-3xl">
        <h2 className="mb-2 text-base font-semibold">{stages[step]}</h2>
        <p className="mb-5 rounded-md border border-line bg-surface p-3 text-xs text-ink-2">Local draft only. Files are selected locally, not uploaded or inspected. Project persistence and engineering execution are not connected; nothing will start or incur cost.</p>
        {step===0 && <div className="flex flex-col gap-4">
          <Field label="Project name"><input className={input} value={name} onChange={e=>setName(e.target.value)} /></Field>
          <Field label="Product description"><textarea className={input} rows={3} value={description} onChange={e=>setDescription(e.target.value)} /></Field>
          <Field label="Approved PRD link or PDF"><input className={input} value={prd} onChange={e=>setPrd(e.target.value)} /><input type="file" accept=".pdf,.md,.docx" onChange={e=>setPrdFile(e.target.files?.[0]??null)} className="text-xs" />{prdFile&&<span className="text-xs text-ink-2">{prdFile.name}</span>}</Field>
          <Field label="Approved frontend repository or ZIP"><input className={input} value={source} onChange={e=>setSource(e.target.value)} /><input type="file" accept=".zip" onChange={e=>setSourceFile(e.target.files?.[0]??null)} className="text-xs" />{sourceFile&&<span className="text-xs text-ink-2">{sourceFile.name}</span>}</Field>
          <Field label="Acceptance criteria"><textarea className={input} rows={3} value={criteria} onChange={e=>setCriteria(e.target.value)} /></Field>
        </div>}
        {step===1 && <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Maximum budget (USD)"><input type="number" min="0" step=".01" className={input} value={budget} onChange={e=>setBudget(e.target.value)} /></Field>
          <Field label="Target window (hours)"><input type="number" min="1" className={input} value={windowHours} onChange={e=>setWindowHours(e.target.value)} /></Field>
        </div>}
        {step===2 && <div className="rounded-lg border border-line bg-surface p-4">
          <p>No packages registered. PRD/source reconciliation and package matching have not run.</p>
        </div>}
        {step===3 && <div className="rounded-lg border border-line bg-surface p-4">
          <p className="font-medium">{name}</p><p className="mt-2 text-ink-2">No engineering plan generated. Baseline validation, requirement decomposition, contracts, dependency graph and cost estimation must be implemented before approval.</p>
          <p className="mt-2 text-xs text-ink-3">No project has been created or authorized.</p>
        </div>}
        <div className="mt-6 flex justify-between gap-2 border-t border-line pt-4">
          <Button onClick={()=>step===0?navigate({name:'portfolio'}):setStep(step-1)}>{step===0?'Cancel':'Back'}</Button>
          {step<3?<Button variant="primary" disabled={step===0?!(name.trim()&&(prd.trim()||prdFile)&&(source.trim()||sourceFile)):step===1?!(budget!==''&&Number(budget)>=0&&Number(windowHours)>0):false} onClick={()=>setStep(step+1)}>Continue</Button>:<Button variant="primary" disabled>Approve &amp; Start Build</Button>}
        </div>
      </section>
    </div>
  </AppShell>
}
function Field({label,children}:{label:string;children:React.ReactNode}) {
  return <label className="flex flex-col gap-1.5"><span className="text-xs font-medium">{label}</span>{children}</label>
}

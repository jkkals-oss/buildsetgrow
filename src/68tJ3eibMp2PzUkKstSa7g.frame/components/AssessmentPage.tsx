import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Wordmark } from './ui'
import './assessment.css'

import {industries,sizes,questions,growthQuestions,priorities,steps,empty,sample,laborFields} from '../../../shared/assessment/v1/deterministic.mjs'
import {calculate,materialityProjection,band,bands,version,personalizationEligible} from '../../../shared/assessment/v1/ranges.mjs'
import {num as number,usd as money} from './assessmentReportPresentation.mjs'
import {normalizeAnswers,canonicalJSON} from '../../../shared/assessment/v1/contracts.mjs'
import {normalizeCommercial,revenueBands,trajectoryOptions} from '../../../shared/assessment/v1/rc3.mjs'
import {createCoordinator, pressureSummary, reviewCopy, connectedNotice, localNotice} from './assessmentLifecycle.mjs'
import {AssessmentReportDownload} from './AssessmentReportDownload'
import {materialityText,makeReportPresentation,currentReportProjection} from './assessmentReportPresentation.mjs'
import {descriptionQuestion,descriptionPlaceholder,descriptionHelp,useLocalAssessment,observationHeading,observationNotice,observationText,reportedFindingText} from './assessmentCommercialPresentation.mjs'
import {IntelligenceResults, ConsultationSummary} from './AssessmentIntelligence'
export function AssessmentPage({transport,mode}: {mode?:string,transport?: (request: any, signal?:AbortSignal)=>Promise<any>} = {}) {
  const [step,setStep] = useState(0)
  const [answers,setAnswers] = useState({...empty})
  const [error,setError] = useState('')
  const [contextErrors,setContextErrors]=useState<Record<string,string>>({})
  const [isSample,setIsSample] = useState(false)
  const [view,setView] = useState<any>({persistence:'not_stored',intelligence:'not_requested'})
  const controller = useRef<any>(null)
  if (!controller.current) controller.current = createCoordinator({transport, notify:setView})
  const submitted = useRef(false)
  const [snapshot,setSnapshot] = useState<any>(null)
  const previous=useRef<any>(null)
  const resetRequest = () => {controller.current.reset();submitted.current=false;setSnapshot(null);previous.current=null}
  const startOver = () => {resetRequest();setAnswers({...empty});setIsSample(false);go(0)}
  useEffect(()=>{const c=controller.current;const reset=()=>{c.reset();submitted.current=false;setSnapshot(null);previous.current=null;setAnswers({...empty});setIsSample(false);setStep(0)};const restore=(event:PageTransitionEvent)=>{if(event.persisted)reset()};window.addEventListener('pageshow',restore);return ()=>{window.removeEventListener('pageshow',restore);c.reset(false)}},[])
  const formRef=useRef<HTMLFormElement>(null)
  useEffect(()=>{if(error) (formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')||formRef.current?.querySelector<HTMLElement>(':invalid')||formRef.current?.querySelector<HTMLElement>('#ba-form-error'))?.focus()},[error,contextErrors])

  const activeLaborFields = [...laborFields.slice(0,2), answers.basis==='annual'?{key:'salary',label:'Average annual salary ($)',min:0,max:10000000,step:0.01}:{key:'rate',label:'Average hourly labor cost ($)',min:0,max:1000,step:0.01},laborFields[2]]
  const laborError = (f:typeof activeLaborFields[number]) => {
    if(f.key==='hours')return bands.some(([code])=>code===answers.hours)?'':'Choose a weekly hours range.'
    const raw=answers[f.key].trim(), n=Number(raw)
    if (!/^[0-9]+(?:\.[0-9]+)?$/.test(raw) || !Number.isFinite(n)) return `Enter ${f.label.toLowerCase()}.`
    if (n<f.min || n>f.max) return `${f.label}: enter a value from ${f.min} to ${f.max}.`
    const fraction=(raw.split('.')[1]||'').replace(/0+$/,'')
    if ((f.step===1&&fraction!=='')||(f.step===0.5&&fraction!==''&&fraction!=='5')||(f.step===0.01&&fraction.length>2)) return `${f.label}: use increments of ${f.step}.`
    return ''
  }
  const heading = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)
  useEffect(() => {
    const previous = document.title
    document.title = 'Business Growth Assessment | BuildSetGrow'
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex,nofollow'
    document.head.append(robots)
    return () => { document.title = previous; robots.remove() }
  }, [])
  useEffect(() => {
    if (first.current) { first.current = false; return }
    heading.current?.focus({preventScroll:true})
    heading.current?.scrollIntoView({block:'nearest'})
  }, [step])
  const change = (key:string,value:string) => {if(value===answers[key])return;if(previous.current!==null)resetRequest();setAnswers(a=>({...a,[key]:value,...(key==='industry' && value!=='Other'?{industryOther:''}:{})}));setContextErrors(old=>{const next={...old};delete next[key];return next});setError('')}
  const go = (next:number) => {setError('');setContextErrors({});setStep(next)}
  const commercialFields = ['annualRevenueUsdBand','revenueTrajectory12m']
  const contextError = (key:string) => {
    const value=answers[key]
    if(commercialFields.includes(key)){try{normalizeCommercial({[key]:value??''});return ''}catch{return 'Choose a listed option or leave this question unanswered.'}}
    // Validate optional text through the shared normalizer using an otherwise valid fixture.
    try{normalizeAnswers({...sample,[key]:value});return ''}catch{return 'Enter up to 500 characters of text without unsupported characters.'}
  }
  const contextIssues = () => Object.fromEntries(['businessDescription','businessChallenge',...commercialFields].map(key=>[key,contextError(key)]).filter(([,message])=>message))

  const valid = (i:number) => {
    if (i===0) return industries.includes(answers.industry) && sizes.includes(answers.size) && priorities.includes(answers.priority) && (answers.industry!=='Other' || (answers.industryOther.trim().length>0 && answers.industryOther.trim().length<=120 && !/[\u0000-\u001f\u007f-\u009f]/.test(answers.industryOther))) && Object.keys(contextIssues()).length===0
    if (i===1) return activeLaborFields.every(f=>!laborError(f))
    if (i===5) return growthQuestions.every(q=>q.options.some((_,j)=>answers[q.key]===String(j)))
    return questions.slice((i-2)*2,(i-1)*2).every(q=>['0','1','2','3'].includes(answers[q.key]))
  }
  const submit = (e:React.FormEvent, localOnly=false) => {
    e.preventDefault()
    if (!valid(step)) {if(step===0)setContextErrors(contextIssues());setError(step===1?activeLaborFields.map(laborError).filter(Boolean).join(' ') || 'Confirm the average weekly hours per person before continuing.':step===0?'Choose your industry, team size and business priority; specify your industry if you selected Other. Check optional text for unsupported characters.':'Answer all questions before continuing.');return}
    if (step===steps.length-1) {
      const invalid = steps.map((_,i)=>i).find(i=>!valid(i))
      if (invalid!==undefined) {if(invalid===0)setContextErrors(contextIssues());setStep(invalid);setError('Please review your answers.');return}
    }
    if(step===steps.length-1){
      if(submitted.current)return
      submitted.current=true
      let frozen:Record<string,string>
      try{const {annualRevenueUsdBand='',revenueTrajectory12m='',...base}=answers;frozen=Object.freeze({...normalizeAnswers({...base,hours:String(band(base.hours).lower)}),hours:base.hours,...normalizeCommercial({annualRevenueUsdBand,revenueTrajectory12m})})}catch(err:any){submitted.current=false;const field=err?.field;const index=['industry','industryOther','size','priority','businessDescription','businessChallenge',...commercialFields].includes(field)?0:['people','hours','weeks','basis','rate','salary'].includes(field)?1:5;if(index===0)setContextErrors(contextIssues());setStep(index);setError('Please review '+(field||'your answers')+' before continuing.');return}
      const local=useLocalAssessment(frozen,{fictional:isSample,localOnly,transportAvailable:Boolean(transport)})
      const confirmed=false
      const fingerprint=canonicalJSON({answers:frozen,confirmed,local})
      setSnapshot(frozen)
      if(previous.current!==fingerprint){controller.current.reset();previous.current=fingerprint;controller.current.submit(frozen,confirmed,local)}
    }
    go(step+1)
  }
  const current=snapshot||answers
  const results=calculate(snapshot?current:{...current,hours:'none'})
  const {annualHours:annual,hourlyRateUsd:hourlyRate,annualLaborCostUsd:cost,scores,barrierLabel:barrier}=results
  const acceptedAI=view.intelligence==='complete'?view.output:null
  const reportInput=()=>makeReportPresentation({answers:current,results,fictional:isSample,view,context:controller.current.reportContext(current)})

  const diagnostic=snapshot&&!acceptedAI?currentReportProjection({answers:current,results,fictional:isSample,view,context:controller.current.reportContext(current)}).diagnostics:null
  const personal=acceptedAI&&snapshot?reportInput().sections:null
  const detailIndex=personal?.findIndex((section:any)=>section.heading==='Supporting analysis')
  const renderSection=({heading,paragraphs}:any)=><article className="ba-metric ba-personal" key={heading}><h3>{heading}</h3>{paragraphs.map((text:string,i:number)=><p key={i}>{text}</p>)}</article>
  return (
    <div className="bsg-assessment">
      <header className="ba-header"><a href="/" aria-label="BuildSetGrow home"><Wordmark /></a><a href="/">Back to website</a></header>
      <a className="ba-skip" href="#assessment-main">Skip to assessment</a><main id="assessment-main" className="ba-main">
        <section className="ba-hero">
          <p className="ba-kicker">Free business growth assessment</p>
          <h1>Build a stronger business.<br/><em>Find your next growth opportunity.</em></h1>
          <p className="ba-intro">Find where operations are costing time, what could limit your growth, and where new products or customer experiences could unlock revenue. Six short steps. No email required.</p>

        </section>
        <div className="ba-layout">
          <section className="ba-panel" aria-label="Business growth assessment">
            {step<steps.length ? <form autoComplete="off" ref={formRef} onSubmit={submit} noValidate>
              <div className="ba-progressrow"><span className="ba-kicker">Step {step+1} of {steps.length}</span><span>{steps[step].name}</span></div>
              <div className="ba-track" role="progressbar" aria-label="Assessment progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={step+1}><span style={{width:(step+1)/steps.length*100+'%'}}/></div>
              <h2 ref={heading} tabIndex={-1}>{steps[step].title}</h2>
              <p className="ba-intro">{steps[step].intro}</p>{isSample&&<p className="ba-note">You are using fictional sample data. No sample information is sent. <button type="button" className="ba-link" onClick={startOver}>Start a real assessment</button></p>}
              {step===0 && <>
                <div className="ba-fields">
                  <label>Industry<select aria-invalid={Boolean(error&&!industries.includes(answers.industry))} aria-describedby={error&&!industries.includes(answers.industry)?'ba-form-error':undefined} value={answers.industry} onChange={e=>change('industry',e.target.value)} required><option value="">Choose an industry</option>{industries.map(v=><option key={v}>{v}</option>)}</select></label>
                  <label>Team size<select aria-invalid={Boolean(error&&!sizes.includes(answers.size))} aria-describedby={error&&!sizes.includes(answers.size)?'ba-form-error':undefined} value={answers.size} onChange={e=>change('size',e.target.value)} required><option value="">Choose team size</option>{sizes.map(v=><option key={v}>{v}</option>)}</select></label>
                  <label className="ba-industry-other" htmlFor="ba-annualRevenueUsdBand">Estimated annual company revenue (Optional)<select id="ba-annualRevenueUsdBand" name="annualRevenueUsdBand" value={answers.annualRevenueUsdBand??''} onChange={e=>change('annualRevenueUsdBand',e.target.value)} aria-invalid={Boolean(contextErrors.annualRevenueUsdBand)} aria-describedby={'ba-annualRevenueUsdBand-help'+(contextErrors.annualRevenueUsdBand?' ba-annualRevenueUsdBand-error':'')}><option value="">Choose a revenue range (optional)</option>{revenueBands.map(([code,label])=><option key={code} value={code}>{label}</option>)}</select><small id="ba-annualRevenueUsdBand-help">This helps us identify opportunities appropriate to the scale of your business.</small>{contextErrors.annualRevenueUsdBand&&<small id="ba-annualRevenueUsdBand-error" className="ba-field-error">{contextErrors.annualRevenueUsdBand}</small>}</label>
                  <label className="ba-industry-other" htmlFor="ba-revenueTrajectory12m">How has your company revenue changed over the past 12 months? (Optional)<select id="ba-revenueTrajectory12m" name="revenueTrajectory12m" value={answers.revenueTrajectory12m??''} onChange={e=>change('revenueTrajectory12m',e.target.value)} aria-invalid={Boolean(contextErrors.revenueTrajectory12m)} aria-describedby={contextErrors.revenueTrajectory12m?'ba-revenueTrajectory12m-error':undefined}><option value="">Choose a revenue trend (optional)</option>{trajectoryOptions.map(([code,label])=><option key={code} value={code}>{label}</option>)}</select>{contextErrors.revenueTrajectory12m&&<small id="ba-revenueTrajectory12m-error" className="ba-field-error">{contextErrors.revenueTrajectory12m}</small>}</label>
                  {answers.industry==='Other' && <label className="ba-industry-other">Specify your industry<input type="text" aria-invalid={Boolean(error&&(!answers.industryOther.trim()||/[\u0000-\u001f\u007f-\u009f]/.test(answers.industryOther)))} aria-describedby={error?'ba-form-error':undefined} value={answers.industryOther} onChange={e=>change('industryOther',e.target.value)} maxLength={120} placeholder="Enter your industry (no identifying details)" required/></label>}
                </div>
                <div className="ba-fields ba-context">
                  <label className="ba-industry-other">{descriptionQuestion} (Optional)<textarea id="ba-businessDescription" aria-invalid={Boolean(contextErrors.businessDescription)} aria-describedby={'ba-businessDescription-help'+(contextErrors.businessDescription?' ba-businessDescription-error':'')} rows={3} maxLength={500} value={answers.businessDescription} onChange={e=>change('businessDescription',e.target.value)} placeholder={descriptionPlaceholder}/><small id="ba-businessDescription-help">{descriptionHelp}</small>{contextErrors.businessDescription&&<small id="ba-businessDescription-error" className="ba-field-error">{contextErrors.businessDescription}</small>}</label>
                  <label className="ba-industry-other">What is one challenge or opportunity you would like to address? (Optional)<textarea id="ba-businessChallenge" aria-invalid={Boolean(contextErrors.businessChallenge)} aria-describedby={'ba-businessChallenge-help'+(contextErrors.businessChallenge?' ba-businessChallenge-error':'')} rows={3} maxLength={500} value={answers.businessChallenge} onChange={e=>change('businessChallenge',e.target.value)} placeholder="e.g. We want to offer buyers an online ordering experience."/><small id="ba-businessChallenge-help">Do not enter confidential or identifying details.</small>{contextErrors.businessChallenge&&<small id="ba-businessChallenge-error" className="ba-field-error">{contextErrors.businessChallenge}</small>}</label>
                </div>
                <fieldset className="ba-priority"><legend>What is your primary business priority?</legend><div className="ba-choices">{priorities.map(v=><label key={v} className={'ba-choice'+(answers.priority===v?' ba-selected':'')}><input type="radio" name="priority" required aria-invalid={Boolean(error&&!priorities.includes(answers.priority))} aria-describedby={error&&!priorities.includes(answers.priority)?'ba-form-error':undefined} checked={answers.priority===v} onChange={()=>change('priority',v)}/><span>{v}</span></label>)}</div></fieldset>
                <button className="ba-link" type="button" onClick={()=>{resetRequest();setAnswers({...sample,hours:'h1_10'});setIsSample(true);go(1)}}>Try with fictional sample data</button>
              </>}
              {step===1 && <div className="ba-fields">{activeLaborFields.map((f,i)=><React.Fragment key={f.key}>{i===2&&<label className="ba-industry-other">How do you estimate employee costs?<select value={answers.basis} onChange={e=>change('basis',e.target.value)}><option value="annual">Annual salary</option><option value="hourly">Hourly cost</option></select></label>}<label>{f.key==='hours'?<>How many hours per week does each person spend on repetitive operational work?<select id="ba-hours" required value={answers.hours} aria-invalid={Boolean(error&&laborError(f))} onChange={e=>change('hours',e.target.value)}><option value="">Select a range</option>{bands.map(([code,lo,hi])=><option key={code} value={code}>{hi===0?'None — 0 hours':lo+'–'+hi+' hours'}</option>)}</select><small>Estimate the average time spent on repetitive tasks per person, not total working hours across your team.</small></>:<>{f.label}<input type="number"  min={f.min} max={f.max} step={f.step} value={answers[f.key]} required aria-invalid={Boolean(error&&laborError(f))} aria-describedby={error&&laborError(f)?`labor-error-${f.key}`:undefined} onChange={e=>change(f.key,e.target.value)}/></>}{f.key==='people'&&<small>People performing repetitive or manual operational tasks.</small>}{f.key==='salary'&&<small>Per person; converted using 2,080 paid hours per year.</small>}{f.key==='rate'&&<small>Include benefits and overhead if known.</small>}{f.key==='weeks'&&<small>1–52 weeks per year.</small>}{error&&laborError(f)&&<small id={`labor-error-${f.key}`} className="ba-field-error">{laborError(f)}</small>}</label></React.Fragment>)}</div>}
              {step===1 && <>
                {answers.people!==''&&answers.hours!==''&&activeLaborFields.slice(0,2).every(f=>!laborError(f))&&<p className="ba-note">Estimated combined team hours per week: <strong>{number(calculate(answers).weeklyTeamHours)}</strong> ({answers.people} people × {number(band(answers.hours))} hours each).</p>}
              </>}
              {step>=2 && (step===5?growthQuestions:questions.slice((step-2)*2,(step-1)*2)).map(q=><fieldset key={q.key}><legend>{q.label}</legend><div className="ba-choices">{q.options.map((v,i)=><label key={v} className={'ba-choice'+(answers[q.key]===String(i)?' ba-selected':'')}><input type="radio" name={q.key} required aria-invalid={Boolean(error&&!q.options.some((_,j)=>answers[q.key]===String(j)))} aria-describedby={error&&!q.options.some((_,j)=>answers[q.key]===String(j))?'ba-form-error':undefined} value={i} checked={answers[q.key]===String(i)} onChange={e=>change(q.key,e.target.value)}/><span>{v}</span></label>)}</div></fieldset>)}
              {step===5&&<div className="ba-disclosure" aria-label="Assessment privacy"><h3>Before viewing results</h3><p>{useLocalAssessment(answers,{fictional:isSample,transportAvailable:Boolean(transport)})?localNotice:mode==='production'?connectedNotice:reviewCopy}</p><p><a href="/privacy">Privacy Policy</a></p></div>}
              {error&&<p id="ba-form-error" role="alert" tabIndex={-1} className="ba-error">{error}</p>}
              <div className="ba-actions">{step>0&&<button className="ba-btn ba-secondary" type="button" onClick={()=>go(step-1)}>Back</button>}<button className="ba-btn" type="submit">{step===steps.length-1?(mode==='production'&&!useLocalAssessment(answers,{fictional:isSample,transportAvailable:Boolean(transport)})?'Submit and see results':'See my results'):'Continue'} <ArrowRight size={16}/></button>{step===5&&transport&&!isSample&&personalizationEligible(answers)&&<button type="button" className="ba-btn ba-secondary" onClick={e=>submit(e,true)}>View results without submitting</button>}</div>
            </form> : <section aria-label="Assessment results">
              <p className="ba-kicker">Your assessment{isSample?' · Sample data':''}</p><h2 ref={heading} tabIndex={-1}>{personal?'Business assessment':'Your business assessment'}</h2>
              <p className="ba-note">Your stated priority: {current.priority==='Both'?'Reduce operating costs and grow revenue':current.priority}</p>
              <p role="status" aria-live="polite" className="ba-note">{isSample?'Fictional sample · not submitted':view.persistence==='stored'?(mode==='fixture'?'Fixture reports assessment saved (no real storage)':'Assessment saved'):view.persistence==='pending'?'Saving assessment…':view.persistence==='unknown'?'Assessment storage could not be confirmed':'Assessment not submitted or stored by this experience.'}</p>
              {['pending','generating'].includes(view.intelligence)&&<p role="status" className="ba-note">Your assessment is ready to download. We’re preparing personalized recommendations. Keep this page open for up to three minutes. <a href="#ba-report-heading"><u>Download current results</u></a></p>}
              {personal?<section className="ba-solutions" aria-label="Personalized recommendations">
                <p role="status">Your personalized recommendations are ready. Review the AI analysis and verify assumptions before investing.</p>
                {personal.slice(0,detailIndex).map(renderSection)}
                <details className="ba-support"><summary className="ba-btn ba-secondary">View supporting analysis, workflows and assumptions</summary>{personal.slice(detailIndex,-1).map(renderSection)}</details>
                {renderSection(personal.at(-1))}
              </section>:<>
              <h3>Reported business findings</h3>{diagnostic&&reportedFindingText(diagnostic).map((text:string,index:number)=><p key={index}>{text}</p>)}
              <p className="ba-note">Reported information and modeled estimates, not a verified business diagnosis.</p>
              <h3>01 · Financial findings</h3>
              <div className="ba-fields ba-metrics ba-ranges"><div className="ba-metric"><span>Annual repetitive operational hours</span><strong>{number(annual)} hrs</strong></div><div className="ba-metric"><span>Annual labor-cost equivalent</span><strong>{money(cost)}</strong><small>Value of reported time, not cash savings.</small></div></div>
              <div className="ba-metric"><span>Hypothetical 25% time reduction</span><strong>{money(results.hypotheticalScenario.annualLaborValueUsd)}</strong><small>{number(results.hypotheticalScenario.annualHoursAvailable)} potentially available hours annually. Not a measured gain or guaranteed outcome.</small></div>
              <p className="ba-note">{current.people} people × {number(band(current.hours))} hours per person/week × {current.weeks} weeks × {new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(hourlyRate)}/hour{current.basis==='annual'?' (annual salary ÷ 2,080 paid hours)':''}.</p>
              {snapshot&&!isSample&&<p className="ba-note">{materialityText(materialityProjection({request:{contractVersion:version,answers:current},results}))}</p>}
              <h3>02 · Operational pressure</h3><p>{pressureSummary(scores)}</p><small>Scores reflect reported answers, not industry benchmarks.</small>
              <div className="ba-bars">{scores.map(d=><div key={d.id}><div className="ba-progressrow"><span>{d.title}</span><span>{d.score}/100</span></div><div className="ba-track" aria-hidden="true"><span style={{width:d.score+'%'}}/></div></div>)}</div>
              <h3>03 · {observationHeading}</h3><p className="ba-note">{observationNotice}</p><p>Reported revenue: {revenueBands.find(([code])=>code===current.annualRevenueUsdBand)?.[1]??'Not answered'} · Revenue trajectory: {trajectoryOptions.find(([code])=>code===current.revenueTrajectory12m)?.[1]??'Not answered'}</p>
              <ul>{observationText(diagnostic).map((text:string)=><li key={text}>{text}</li>)}</ul>
              <p className="ba-note">Reported growth barrier: {barrier}</p>
              <section className="ba-solutions" aria-label="Conditional areas to explore">
                <IntelligenceResults descriptionMissing={!isSample&&!personalizationEligible(current)} view={view} output={acceptedAI} diagnostics={diagnostic} fixture={mode==='fixture'} onRecover={()=>controller.current.recover()}/>
                <p className="ba-note">These are possible starting points, not prescribed investments or guaranteed outcomes.</p>
              </section></>}
              <section className="ba-solutions">
                {!personal&&<><h3>07 · How BuildSetGrow can help</h3>

                <p className="ba-intro">Choose how much support you need, from designing and building a solution to embedding it in your operations and evolving it as you grow.</p>
                <div className="ba-engagements">
                  <article className="ba-metric"><h4>Build</h4><p>Design and build the solution your business needs, then hand it over to your team.</p></article>
                  <article className="ba-metric"><h4>Set</h4><p>Build, launch and embed the solution into your everyday operations.</p></article>
                  <article className="ba-metric"><h4>Grow</h4><p>Continuously evolve your technology and products as your business grows.</p></article>
                </div>
                </>}{!isSample&&<ConsultationSummary answers={current} results={results}/>}
                <div className="ba-actions ba-consult"><a className="ba-btn" href="/#contact">Explore your opportunities with BuildSetGrow <ArrowRight size={16}/></a></div>
                <small>No commitment. Start with a conversation about your business.</small>
              </section>
              <AssessmentReportDownload projection={reportInput}/>
              <div className="ba-actions"><button className="ba-btn ba-secondary" onClick={()=>{controller.current.suspend();submitted.current=false;setSnapshot(null);go(0)}}>Edit answers</button><button className="ba-btn ba-secondary" onClick={startOver}>{isSample?'Start a real assessment':'Start over'}</button></div>
            </section>}
          </section>
          <aside className="ba-panel ba-sidebar"><p className="ba-kicker">What you'll get</p><h3>A clearer picture of where to invest your time.</h3><p>01 · An estimate of repetitive operational time and its labor-cost equivalent.</p><p>02 · A view of owner dependency, system friction and growth readiness.</p><p>03 · Reported commercial observations and possible areas to explore, with personalized recommendations when available.</p><p className="ba-note">Approximate answers are fine. Do not enter confidential business information.</p></aside>
        </div>
      </main>
      <footer className="ba-header"><span>BuildSetGrow · Built for independent businesses.</span><a href="/privacy">Privacy</a></footer>
    </div>
  )
}

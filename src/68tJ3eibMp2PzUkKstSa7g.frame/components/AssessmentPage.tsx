import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Wordmark } from './ui'
import './assessment.css'

const industries = ["Accounting & financial services","Agriculture & farming","Automotive & repair","Construction & trades","Consumer goods","Distribution & wholesale","Education & training","Energy & utilities","Events & entertainment","Food & beverage","Healthcare & wellness","Hospitality & tourism","Insurance","Legal services","Manufacturing","Marketing & advertising","Media & publishing","Nonprofit organizations","Professional & business services","Real estate & property management","Retail & e-commerce","Technology & software","Transportation & logistics","Wine & spirits","Other"]
const sizes = ['1–9','10–25','26–50','51–100','101+']
const questions = [
  {key:'owner', label:'Could your business run for two weeks without your involvement?', options:['Yes, with minimal disruption','Mostly, with a few check-ins','Only with frequent involvement','No, work would regularly stall']},
  {key:'decisions', label:'How consistently can employees handle routine decisions without escalation?', options:['Almost always','Usually','Sometimes','Rarely']},
  {key:'systems', label:'How often does information have to be copied or reconciled between systems?', options:['Rarely or never','A few times a month','Several times a week','Every day']},
  {key:'visibility', label:'How easy is it to see the current state of work, customers and obligations?', options:['One reliable view','Usually easy to find','Requires checking several sources','Often unclear until someone investigates']},
  {key:'growth', label:'Could your current processes handle significant growth?', options:['Yes, comfortably','With minor changes','Only with substantial effort','No, current processes are already strained']},
  {key:'process', label:'How much of your process is documented and repeatable?', options:['Most processes are documented','Key processes are documented','Only a few are documented','Most knowledge lives in people’s heads']}
]
const growthQuestions = [
  {
    "key": "product",
    "label": "Are there new products or services you would like to offer but lack the technology to deliver?",
    "options": [
      "Yes, a specific opportunity",
      "Possibly, we have ideas",
      "Not currently",
      "Not sure"
    ],
    "rec": "Explore a new digital product or service.",
    "detail": "Define the customer problem, delivery workflow and potential commercial model."
  },
  {
    "key": "customerData",
    "label": "How effectively do you use customer data to identify revenue opportunities?",
    "options": [
      "Consistently",
      "Occasionally",
      "Rarely or never",
      "Not applicable or unsure"
    ],
    "rec": "Build customer and sales intelligence.",
    "detail": "Connect customer and transaction data to identify segments, repeat purchase and expansion opportunities."
  },
  {
    "key": "customerExperience",
    "label": "Could a better digital customer experience increase sales or retention?",
    "options": [
      "Yes, a clear opportunity",
      "Possibly",
      "Not currently",
      "Not sure"
    ],
    "rec": "Improve the customer-facing experience.",
    "detail": "Identify friction in discovery, purchase, booking or ongoing service and prioritize the highest-value improvements."
  },
  {
    "key": "revenueChannels",
    "label": "Are there opportunities to generate revenue beyond your current business model?",
    "options": [
      "Yes, a specific opportunity",
      "Possibly, we have ideas",
      "Not currently",
      "Not sure"
    ],
    "rec": "Explore additional revenue channels.",
    "detail": "Assess adjacent services, digital distribution or recurring revenue models that fit your customers."
  },
  {
    "key": "growthBarrier",
    "label": "What is the biggest barrier to pursuing new growth opportunities?",
    "options": [
      "Technology or development capacity",
      "Time or staffing",
      "Customer insight or market clarity",
      "Funding or budget",
      "No major barrier",
      "Not sure"
    ]
  }
]
const priorities = ['Reduce operating costs','Grow revenue','Both','Not sure yet']
const domains = [
  {title:'Owner dependency',keys:['owner','decisions'],rec:'Reduce the number of decisions that require you.',detail:'Define routine decision rights, escalation rules and a shared operating checklist.'},
  {title:'System friction',keys:['systems','visibility'],rec:'Create one reliable operational view.',detail:'Map the systems your team uses and remove repeated data entry at the most frequent handoff.'},
  {title:'Growth readiness',keys:['growth','process'],rec:'Make your most repeated workflow scalable.',detail:'Document how work moves from request to completion, then address the bottleneck that will grow with demand.'}
]
const steps = [
  {name:'Your business',title:'Tell us about your business.',intro:'Approximate answers are fine.'},
  {name:'Operational efficiency',title:'Where is your team spending its time?',intro:'Think about recurring operational tasks that could be simplified, automated or eliminated — scheduling, coordinating work, managing inventory, updating records, preparing reports, chasing approvals or transferring information between systems.'},
  {name:'Business independence',title:'How much depends on you?',intro:'Think about what happens when you’re away from the business.'},
  {name:'Systems and intelligence',title:'How connected are your systems?',intro:'Consider the tools, spreadsheets and processes your team uses every day.'},
  {name:'Scalability',title:'What happens as you grow?',intro:'Imagine taking on significantly more customers or work over the next year.'},
  {name:'Revenue and growth',title:'Where could your business grow next?',intro:'Think about new products, services, revenue channels and customer experiences — even if you have not started building them.'}
]
const empty: Record<string,string> = {industry:'',industryOther:'',size:'',people:'',hours:'',rate:'',salary:'',basis:'annual',weeks:'48',owner:'',decisions:'',systems:'',visibility:'',growth:'',process:'',priority:'',businessDescription:'',businessChallenge:'',product:'',customerData:'',customerExperience:'',revenueChannels:'',growthBarrier:''}
const sample: Record<string,string> = {industry:'Construction & trades',industryOther:'',size:'10–25',people:'8',hours:'5',rate:'35',salary:'',basis:'hourly',weeks:'48',owner:'3',decisions:'2',systems:'3',visibility:'2',growth:'2',process:'3',priority:'Both',businessDescription:'A small construction contractor coordinating field crews and client projects.',businessChallenge:'Reduce manual scheduling and improve client updates.',product:'0',customerData:'2',customerExperience:'1',revenueChannels:'2',growthBarrier:'0'}
const laborFields = [
  {key:'people',label:'Number of People',min:0,max:10000,step:1},
  {key:'hours',label:'Repetitive operational hours per person per week',min:0,max:168,step:0.5},
  {key:'weeks',label:'Working weeks per year',min:1,max:52,step:1}
]
const money = (n:number) => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n)
const number = (n:number) => new Intl.NumberFormat('en-US',{maximumFractionDigits:1}).format(n)

type IndustryProfile = {operations:string;customers:string;products:string}
const industryProfiles: Record<string,IndustryProfile> = {
  "Accounting & financial services": {
    "operations": "client onboarding, document requests and reporting",
    "customers": "client engagements and service history",
    "products": "client self-service reporting or advisory tools"
  },
  "Agriculture & farming": {
    "operations": "inventory, production schedules, supplier information and order management",
    "customers": "buyer history, purchasing patterns and seasonal demand",
    "products": "buyer ordering portals, direct-to-business marketplaces or digital services"
  },
  "Automotive & repair": {
    "operations": "service scheduling, parts inventory and work orders",
    "customers": "service history and repeat maintenance demand",
    "products": "online service booking or fleet service portals"
  },
  "Construction & trades": {
    "operations": "project schedules, work orders, materials and field updates",
    "customers": "project inquiries, quotes and repeat client work",
    "products": "client project portals or digital estimating services"
  },
  "Consumer goods": {
    "operations": "inventory, fulfillment and supplier workflows",
    "customers": "purchase history and product demand",
    "products": "direct-to-consumer storefronts or subscription offerings"
  },
  "Distribution & wholesale": {
    "operations": "inventory, orders, delivery schedules and supplier records",
    "customers": "account purchasing history and replenishment demand",
    "products": "B2B ordering portals or replenishment services"
  },
  "Education & training": {
    "operations": "enrollment, scheduling and learner records",
    "customers": "course demand and learner engagement",
    "products": "digital learning products or enrollment portals"
  },
  "Energy & utilities": {
    "operations": "asset records, maintenance schedules and service requests",
    "customers": "customer service history and demand patterns",
    "products": "customer self-service or asset monitoring services"
  },
  "Events & entertainment": {
    "operations": "event scheduling, vendors, bookings and staffing",
    "customers": "ticket purchases and audience engagement",
    "products": "digital ticketing, membership or event experiences"
  },
  "Food & beverage": {
    "operations": "stock, production schedules, orders and supplier records",
    "customers": "purchase history and product demand",
    "products": "ordering portals or subscription offerings"
  },
  "Healthcare & wellness": {
    "operations": "appointment scheduling, nonclinical service workflows and resource coordination",
    "customers": "appropriate nonclinical service and engagement data",
    "products": "booking portals or wellness service experiences"
  },
  "Hospitality & tourism": {
    "operations": "reservations, staffing and guest service workflows",
    "customers": "booking patterns and guest preferences",
    "products": "direct booking or guest experience products"
  },
  "Insurance": {
    "operations": "policy servicing, document collection and renewal workflows",
    "customers": "account history and renewal patterns",
    "products": "client service portals or digital quote experiences"
  },
  "Legal services": {
    "operations": "matter intake, scheduling and document workflows",
    "customers": "engagement history and service demand",
    "products": "client intake or matter status portals"
  },
  "Manufacturing": {
    "operations": "production schedules, inventory, work orders and suppliers",
    "customers": "order history and product demand",
    "products": "customer configuration or B2B ordering products"
  },
  "Marketing & advertising": {
    "operations": "campaign workflows, approvals and reporting",
    "customers": "client engagements and campaign performance",
    "products": "client reporting or campaign planning products"
  },
  "Media & publishing": {
    "operations": "content workflows, scheduling and commercial operations",
    "customers": "audience engagement and subscription behavior",
    "products": "membership, content or advertising products"
  },
  "Nonprofit organizations": {
    "operations": "program delivery, volunteer scheduling and reporting",
    "customers": "supporter engagement and program demand",
    "products": "donor or participant service portals"
  },
  "Professional & business services": {
    "operations": "client intake, project delivery and resource scheduling",
    "customers": "client engagement history and service demand",
    "products": "client portals or packaged digital services"
  },
  "Real estate & property management": {
    "operations": "property records, maintenance and tenant requests",
    "customers": "inquiry history and service demand",
    "products": "tenant portals or digital property services"
  },
  "Retail & e-commerce": {
    "operations": "inventory, orders, fulfillment and returns",
    "customers": "purchase history and repeat buying behavior",
    "products": "shopping experiences or subscription products"
  },
  "Technology & software": {
    "operations": "support requests, delivery workflows and product operations",
    "customers": "product usage and account engagement",
    "products": "new product capabilities or self-service experiences"
  },
  "Transportation & logistics": {
    "operations": "dispatch, shipment records and delivery coordination",
    "customers": "account history and shipment demand",
    "products": "shipment tracking or customer booking portals"
  },
  "Wine & spirits": {
    "operations": "production schedules, inventory, distributor orders and supplier records",
    "customers": "buyer history, channel performance and demand",
    "products": "trade ordering portals or direct customer experiences"
  },
  "Other": {
    "operations": "work requests, records, scheduling and handoffs",
    "customers": "customer history and service demand",
    "products": "customer portals or digital services"
  }
}
type Solution = {id:string;title:string;detail:string;reason:string;category:'operations'|'growth';strength:number}
function recommendSolutions(answers:Record<string,string>, scores:{title:string;score:number}[], annual:number):Solution[] {
  const profile = industryProfiles[answers.industry] || industryProfiles.Other
  const pressure = (title:string) => scores.find(s=>s.title===title)?.score || 0
  const candidates:Solution[] = []
  const add = (id:string,title:string,detail:string,reason:string,category:Solution['category'],strength:number) => candidates.push({id,title,detail,reason,category,strength})
  const system=pressure('System friction'), owner=pressure('Owner dependency'), scale=pressure('Growth readiness')
  const reasons=[system>0?'System friction · '+system+'/100':'',owner>0?'Owner dependency · '+owner+'/100':'',scale>0?'Growth readiness pressure · '+scale+'/100':'',annual>0?'Reported repetitive operational work':''].filter(Boolean)
  if (reasons.length) add('connected',system>0?'Connected operations platform':owner>0?'Intelligent workflow and decision support':scale>0?'Scalable workflow platform':'Operational automation',
    (system>0?'Connect '+profile.operations+' into a shared operational view, integrating existing tools where practical. ':'Streamline recurring work across '+profile.operations+'. ')+(owner>0?'Add task ownership, approval rules and escalation workflows to reduce owner dependency. ':'')+(scale>0?'Standardize repeatable workflows to support increased demand. ':'')+(annual>0?'Identify appropriate repetitive handoffs to automate.':''),reasons.join(' · '),'operations',Math.max(system,owner,scale,annual>0?45:0))
  if (['1','2'].includes(answers.customerData)) add('sales','Customer and sales intelligence','Connect '+profile.customers+' to surface relevant commercial opportunities.','Customer data opportunity','growth',answers.customerData==='2'?90:65)
  if (['0','1'].includes(answers.product)) add('product','New digital products and services','Explore '+profile.products+' as possible offerings, shaped around customer needs.','Reported interest in new products or services','growth',answers.product==='0'?95:60)
  if (['0','1'].includes(answers.customerExperience)) add('experience','Customer-facing digital experiences','Explore improvements to '+profile.products+' to reduce customer friction.','Customer experience opportunity','growth',answers.customerExperience==='0'?85:55)
  if (['0','1'].includes(answers.revenueChannels)) add('channels','New digital revenue channels','Explore '+profile.products+' as potential routes to additional revenue.','Reported interest in new revenue channels','growth',answers.revenueChannels==='0'?90:60)
  const ops=candidates.filter(c=>c.category==='operations').sort((a,b)=>b.strength-a.strength)
  const commercial=candidates.filter(c=>c.category==='growth').sort((a,b)=>b.strength-a.strength)
  const first=answers.priority==='Grow revenue'?commercial:ops
  const second=answers.priority==='Grow revenue'?ops:commercial
  // Preserve representation of both evidenced opportunity areas; avoid repeating near-identical digital product suggestions.
  const picked:Solution[]=[]
  const take=(c:Solution|undefined)=>{if(c&&!picked.some(p=>p.id===c.id||(['product','experience','channels'].includes(p.id)&&['product','experience','channels'].includes(c.id))))picked.push(c)}
  take(first[0]);take(second[0])
  // Reserve a distinct digital-product concept when commercial interest is expressed.
  take(commercial.find(c=>['product','experience','channels'].includes(c.id)))
  const remaining=[...first,...second].filter(c=>!picked.some(p=>p.id===c.id))
  if(answers.priority==='Both'||answers.priority==='Not sure yet') remaining.sort((a,b)=>b.strength-a.strength)
  for(const c of remaining){if(picked.length>=3)break;take(c)}
  return picked
}

export function AssessmentPage() {
  const [step,setStep] = useState(0)
  const [answers,setAnswers] = useState({...empty})
  const [error,setError] = useState('')
  const [isSample,setIsSample] = useState(false)
  const activeLaborFields = [...laborFields.slice(0,2), answers.basis==='annual'?{key:'salary',label:'Average annual salary ($)',min:0,max:10000000,step:0.01}:{key:'rate',label:'Average hourly labor cost ($)',min:0,max:1000,step:0.01},laborFields[2]]
  const laborError = (f:typeof activeLaborFields[number]) => {
    const raw=answers[f.key].trim(), n=Number(raw)
    if (!raw || !Number.isFinite(n)) return `Enter ${f.label.toLowerCase()}.`
    if (n<f.min || n>f.max) return `${f.label}: enter a value from ${f.min} to ${f.max}.`
    if (Math.abs((n-f.min)/f.step-Math.round((n-f.min)/f.step))>0.000001) return `${f.label}: use increments of ${f.step}.`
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
  const change = (key:string,value:string) => {setAnswers(a=>({...a,[key]:value,...(key==='industry' && value!=='Other'?{industryOther:''}:{})}));setError('')}
  const go = (next:number) => {setError('');setStep(next)}
  const valid = (i:number) => {
    if (i===0) return industries.includes(answers.industry) && sizes.includes(answers.size) && priorities.includes(answers.priority) && (answers.industry!=='Other' || (answers.industryOther.trim().length>0 && answers.industryOther.trim().length<=120))
    if (i===1) return activeLaborFields.every(f=>!laborError(f))
    if (i===5) return growthQuestions.every(q=>q.options.some((_,j)=>answers[q.key]===String(j)))
    return questions.slice((i-2)*2,(i-1)*2).every(q=>['0','1','2','3'].includes(answers[q.key]))
  }
  const submit = (e:React.FormEvent) => {
    e.preventDefault()
    if (!valid(step)) {setError(step===1?activeLaborFields.map(laborError).filter(Boolean).join(' '):step===0?'Choose your industry, team size and business priority; specify your industry if you selected Other.':'Answer all questions before continuing.');return}
    if (step===steps.length-1) {
      const invalid = steps.map((_,i)=>i).find(i=>!valid(i))
      if (invalid!==undefined) {setStep(invalid);setError('Please review your answers.');return}
    }
    go(step+1)
  }
  const annual = Number(answers.people)*Number(answers.hours)*Number(answers.weeks)
  const hourlyRate = answers.basis==='annual'?Number(answers.salary)/2080:Number(answers.rate)
  const cost = annual*hourlyRate
  const scores = domains.map((d,i)=>({...d,i,score:Math.round(d.keys.reduce((sum,k)=>sum+Number(answers[k]),0)/6*100)})).sort((a,b)=>b.score-a.score||a.i-b.i)
  const growthOpportunities = growthQuestions.filter(q=>q.rec && (q.key==='customerData'?['1','2'].includes(answers[q.key]):['0','1'].includes(answers[q.key])))
  const solutions = recommendSolutions(answers,scores,annual)
  const highest = scores.filter(d=>d.score===scores[0].score).map(d=>d.title.toLowerCase())
  const approach = [
    'Start with one focused capability that fits your existing systems and available development resources; expand from there.',
    'Prioritize a narrowly scoped solution that reduces manual handoffs and requires minimal ongoing effort from your team.',
    'Start by clarifying the customer problem and commercial opportunity before committing to a larger product build.',
    'Start with a focused, budget-conscious solution addressing the highest-value opportunity. Reuse existing systems where practical and expand only as value is demonstrated.',
    'Choose a focused first release with a clear business outcome, then expand as needed.',
    'Clarify the main constraint and select a manageable first release before committing to broader implementation.'
  ][Number(answers.growthBarrier)]
  const barrier = growthQuestions.find(q=>q.key==='growthBarrier')?.options[Number(answers.growthBarrier)]
  return (
    <div className="bsg-assessment">
      <header className="ba-header"><a href="/" aria-label="BuildSetGrow home"><Wordmark /></a><a href="/">Back to website</a></header>
      <main className="ba-main">
        <section className="ba-hero">
          <p className="ba-kicker">Free business growth assessment</p>
          <h1>Build a stronger business.<br/><em>Find your next growth opportunity.</em></h1>
          <p className="ba-intro">Find where operations are costing time, what could limit your growth, and where new products or customer experiences could unlock revenue. Six short steps. No email required.</p>

        </section>
        <div className="ba-layout">
          <section className="ba-panel" aria-label="Business growth assessment">
            {step<steps.length ? <form onSubmit={submit} noValidate>
              <div className="ba-progressrow"><span className="ba-kicker">Step {step+1} of {steps.length}</span><span>{steps[step].name}</span></div>
              <div className="ba-track" role="progressbar" aria-label="Assessment progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={step+1}><span style={{width:(step+1)/steps.length*100+'%'}}/></div>
              <h2 ref={heading} tabIndex={-1}>{steps[step].title}</h2>
              <p className="ba-intro">{steps[step].intro}</p>{isSample&&<p className="ba-note">You are using fictional sample data. Start over to enter your own information.</p>}
              {step===0 && <>
                <div className="ba-fields">
                  <label>Industry<select value={answers.industry} onChange={e=>change('industry',e.target.value)} required><option value="">Choose an industry</option>{industries.map(v=><option key={v}>{v}</option>)}</select></label>
                  <label>Team size<select value={answers.size} onChange={e=>change('size',e.target.value)} required><option value="">Choose team size</option>{sizes.map(v=><option key={v}>{v}</option>)}</select></label>
                  {answers.industry==='Other' && <label className="ba-industry-other">Specify your industry<input type="text" value={answers.industryOther} onChange={e=>change('industryOther',e.target.value)} maxLength={120} placeholder="Enter your industry" required/></label>}
                </div>
                <div className="ba-fields ba-context">
                  <label className="ba-industry-other">What does your business do? (Optional)<textarea rows={3} maxLength={500} value={answers.businessDescription} onChange={e=>change('businessDescription',e.target.value)} placeholder="e.g. We grow and distribute specialty grapes to wineries."/><small>Describe your products, services or customers. Do not include confidential or identifying information.</small></label>
                  <label className="ba-industry-other">What is one challenge or opportunity you would like to address? (Optional)<textarea rows={3} maxLength={500} value={answers.businessChallenge} onChange={e=>change('businessChallenge',e.target.value)} placeholder="e.g. We want to offer buyers an online ordering experience."/></label>
                </div>
                <fieldset className="ba-priority"><legend>What is your primary business priority?</legend><div className="ba-choices">{priorities.map(v=><label key={v} className={'ba-choice'+(answers.priority===v?' ba-selected':'')}><input type="radio" name="priority" checked={answers.priority===v} onChange={()=>change('priority',v)}/><span>{v}</span></label>)}</div></fieldset>
                <button className="ba-link" type="button" onClick={()=>{setAnswers({...sample});setIsSample(true);go(1)}}>Try with fictional sample data</button>
              </>}
              {step===1 && <div className="ba-fields">{activeLaborFields.map((f,i)=><React.Fragment key={f.key}>{i===2&&<label className="ba-industry-other">How do you estimate employee costs?<select value={answers.basis} onChange={e=>change('basis',e.target.value)}><option value="annual">Annual salary</option><option value="hourly">Hourly cost</option></select></label>}<label>{f.label}<input type="number" min={f.min} max={f.max} step={f.step} value={answers[f.key]} required aria-invalid={Boolean(error&&laborError(f))} onChange={e=>change(f.key,e.target.value)}/>{f.key==='people'&&<small>People performing repetitive or manual operational tasks.</small>}{f.key==='hours'&&<small>Time spent specifically on these tasks.</small>}{f.key==='salary'&&<small>Per person; converted using 2,080 paid hours per year.</small>}{f.key==='rate'&&<small>Include benefits and overhead if known.</small>}{f.key==='weeks'&&<small>1–52 weeks per year.</small>}{error&&laborError(f)&&<small className="ba-field-error">{laborError(f)}</small>}</label></React.Fragment>)}</div>}
              {step>=2 && (step===5?growthQuestions:questions.slice((step-2)*2,(step-1)*2)).map(q=><fieldset key={q.key}><legend>{q.label}</legend><div className="ba-choices">{q.options.map((v,i)=><label key={v} className={'ba-choice'+(answers[q.key]===String(i)?' ba-selected':'')}><input type="radio" name={q.key} value={i} checked={answers[q.key]===String(i)} onChange={e=>change(q.key,e.target.value)}/><span>{v}</span></label>)}</div></fieldset>)}
              {error&&<p role="alert" className="ba-error">{error}</p>}
              <div className="ba-actions">{step>0&&<button className="ba-btn ba-secondary" type="button" onClick={()=>go(step-1)}>Back</button>}<button className="ba-btn" type="submit">{step===steps.length-1?'See my results':'Continue'} <ArrowRight size={16}/></button></div>
            </form> : <section aria-label="Assessment results">
              <p className="ba-kicker">Your assessment{isSample?' · Sample data':''}</p><h2 ref={heading} tabIndex={-1}>Where to focus first.</h2>
              <p className="ba-intro">{scores[0].score===0?'Your answers indicate low reported pressure across the three operational areas.':'For this '+(answers.industry==='Other'?answers.industryOther.trim():answers.industry).toLowerCase()+' business, '+(highest.length>1?highest.join(' and ')+' are tied for the highest pressure score.':highest[0]+' is the highest-scoring pressure area based on your answers.')}</p>
              <p className="ba-note">Your stated priority: {answers.priority}</p>
              <h3>Reduce costs</h3>
              <div className="ba-fields ba-metrics"><div className="ba-metric"><span>Annual repetitive operational hours</span><strong>{number(annual)} hrs</strong><small>Based on your estimates of repetitive operational work.</small></div><div className="ba-metric"><span>Annual cost of repetitive work</span><strong>{money(cost)}</strong><small>Value of that time, not a forecast of cash savings.</small></div></div>
              <div className="ba-metric"><span>Potential opportunity · 25% time reduction</span><strong>{money(cost*.25)}</strong><small>{number(annual*.25)} hours per year potentially made available in this hypothetical scenario. The 25% assumption is not a measured efficiency gain.</small></div>
              <h3>Grow revenue</h3><p className="ba-intro">Product and commercial opportunities identified from your answers. These are opportunities to investigate, not revenue forecasts.</p>
              {growthOpportunities.length?growthOpportunities.map(q=><article className="ba-rec" key={q.key}><h4>{q.rec}</h4><p>{q.detail}</p></article>):<p>No specific growth opportunities were identified from your responses. Revisit these questions as your business evolves.</p>}
              <p className="ba-note">Reported growth barrier: {barrier}</p>
              <h3>Build capacity</h3><h4>Operational pressure</h4><small>Higher scores indicate more reported friction. Scores reflect your answers, not industry benchmarks.</small>
              <div className="ba-bars">{scores.map(d=><div key={d.title}><div className="ba-progressrow"><span>{d.title}</span><span>{d.score}/100</span></div><div className="ba-track" aria-hidden="true"><span style={{width:d.score+'%'}}/></div></div>)}</div>
              <h3>Your operational priorities</h3>{scores.map(d=><article className="ba-rec" key={d.title}><h4>{d.score===0?'Maintain '+d.title.toLowerCase()+' practices.':d.rec}</h4><p>{d.score===0?'Review this area periodically as the business changes.':d.detail}</p></article>)}
              <p className="ba-note">Calculation: {answers.people} people × {answers.hours} hours/week × {answers.weeks} weeks × {new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(hourlyRate)}/hour{answers.basis==='annual'?' (annual salary ÷ 2,080 paid hours)':''}. Each pressure score combines two answers (0–3 each), scaled to 100.</p>
              <p className="ba-note">Estimates are based on your answers and do not guarantee outcomes. Responses remain in this page's memory and are cleared on reload. Nothing is submitted or saved.</p>
              <section className="ba-solutions" aria-labelledby="ba-solutions-title">
                <p className="ba-kicker">How BuildSetGrow could help</p>
                <h3 id="ba-solutions-title">Turn your opportunities into business solutions.</h3>
                <p className="ba-intro">{solutions.length?'Based on your answers, these are possible solutions we could design and build around your business.':'Your answers did not identify a specific solution to prioritize. We can explore your business goals together if you would like.'}</p>
                {solutions.map((solution,i)=><article className="ba-solution" key={solution.id}><span className="ba-solution-index" aria-hidden="true">0{i+1}</span><div><h4>{solution.title}</h4><p>{solution.detail}</p><small>Addresses: {solution.reason}</small></div></article>)}
                {(answers.businessDescription.trim()||answers.businessChallenge.trim())&&<div className="ba-metric ba-context-summary"><h4>Your business context</h4>{answers.businessDescription.trim()&&<p>{answers.businessDescription.trim()}</p>}{answers.businessChallenge.trim()&&<p>Stated challenge: {answers.businessChallenge.trim()}</p>}<small>These details provide context for a conversation. The recommendations above currently use your industry and structured answers.</small></div>}
                {approach&&<article className="ba-rec"><h4>Recommended implementation approach</h4><p>{approach}</p><small>Based on your reported growth barrier: {barrier}.</small></article>}
                <p className="ba-note">These are possible starting points, not a prescribed implementation or guaranteed outcome. We build around your existing business and systems.</p>
                <h3>We build around your business.</h3>
                <p className="ba-intro">Choose how much support you need, from designing and building a solution to embedding it in your operations and evolving it as you grow.</p>
                <div className="ba-engagements">
                  <article className="ba-metric"><h4>Build</h4><p>Design and build the solution your business needs, then hand it over to your team.</p></article>
                  <article className="ba-metric"><h4>Set</h4><p>Build, launch and embed the solution into your everyday operations.</p></article>
                  <article className="ba-metric"><h4>Grow</h4><p>Continuously evolve your technology and products as your business grows.</p></article>
                </div>
                <div className="ba-actions ba-consult"><a className="ba-btn" href="/#contact">Explore your opportunities with BuildSetGrow <ArrowRight size={16}/></a></div>
                <small>No commitment. Start with a conversation about your business.</small>
              </section>
              <div className="ba-actions"><button className="ba-btn ba-secondary" onClick={()=>go(0)}>Edit answers</button><button className="ba-btn ba-secondary" onClick={()=>{setAnswers({...empty});setIsSample(false);go(0)}}>Start over</button></div>
            </section>}
          </section>
          <aside className="ba-panel ba-sidebar"><p className="ba-kicker">What you'll get</p><h3>A clearer picture of where to invest your time.</h3><p>01 · An estimate of repetitive operational time and its labor-cost equivalent.</p><p>02 · A view of owner dependency, system friction and growth readiness.</p><p>03 · Product, customer experience and revenue opportunities, plus practical priorities for improving operations.</p><p className="ba-note">Approximate answers are fine. Do not enter confidential business information.</p></aside>
        </div>
      </main>
      <footer className="ba-header"><span>BuildSetGrow · Built for independent businesses.</span><a href="/privacy">Privacy</a></footer>
    </div>
  )
}

// Pure baseline extraction; source blob 450840288305a7c031a3872dd4d3fbb6e046dec9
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
const empty = {industry:'',industryOther:'',size:'',people:'',hours:'',rate:'',salary:'',basis:'annual',weeks:'48',owner:'',decisions:'',systems:'',visibility:'',growth:'',process:'',priority:'',businessDescription:'',businessChallenge:'',product:'',customerData:'',customerExperience:'',revenueChannels:'',growthBarrier:''}
const sample = {industry:'Construction & trades',industryOther:'',size:'10–25',people:'8',hours:'5',rate:'35',salary:'',basis:'hourly',weeks:'48',owner:'3',decisions:'2',systems:'3',visibility:'2',growth:'2',process:'3',priority:'Both',businessDescription:'A small construction contractor coordinating field crews and client projects.',businessChallenge:'Reduce manual scheduling and improve client updates.',product:'0',customerData:'2',customerExperience:'1',revenueChannels:'2',growthBarrier:'0'}
const laborFields = [
  {key:'people',label:'Number of People',min:0,max:10000,step:1},
  {key:'hours',label:'Repetitive operational hours per person per week',min:0,max:168,step:0.5},
  {key:'weeks',label:'Working weeks per year',min:1,max:52,step:1}
]
const money = (n) => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n)
const number = (n) => new Intl.NumberFormat('en-US',{maximumFractionDigits:1}).format(n)

const industryProfiles = {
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
function recommendSolutions(answers,scores,annual) {
  const profile = industryProfiles[answers.industry] || industryProfiles.Other
  const pressure = (title:string) => scores.find(s=>s.title===title)?.score || 0
  const candidates = []
  const add = (id,title,detail,reason,category,strength) => candidates.push({id,title,detail,reason,category,strength})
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
  const picked=[]
  const take=(c)=>{if(c&&!picked.some(p=>p.id===c.id||(['product','experience','channels'].includes(p.id)&&['product','experience','channels'].includes(c.id))))picked.push(c)}
  take(first[0]);take(second[0])
  // Reserve a distinct digital-product concept when commercial interest is expressed.
  take(commercial.find(c=>['product','experience','channels'].includes(c.id)))
  const remaining=[...first,...second].filter(c=>!picked.some(p=>p.id===c.id))
  if(answers.priority==='Both'||answers.priority==='Not sure yet') remaining.sort((a,b)=>b.strength-a.strength)
  for(const c of remaining){if(picked.length>=3)break;take(c)}
  return picked
}


export {industries,sizes,questions,growthQuestions,priorities,domains,steps,empty,sample,laborFields,money,number};
export function calculate(answers){
const weeklyTeamHours=Number(answers.people)*Number(answers.hours);
const annualHours=weeklyTeamHours*Number(answers.weeks);
const hourlyRateUsd=answers.basis==='annual'?Number(answers.salary)/2080:Number(answers.rate);
const annualLaborCostUsd=annualHours*hourlyRateUsd;
const ids=['owner_dependency','system_friction','growth_readiness'];
const scores=domains.map((d,i)=>({id:ids[i],title:d.title,score:Math.round(d.keys.reduce((sum,k)=>sum+Number(answers[k]),0)/6*100),rec:d.rec,detail:d.detail})).sort((a,b)=>b.score-a.score||ids.indexOf(a.id)-ids.indexOf(b.id));
const growthOpportunities=growthQuestions.filter(q=>q.rec&&(q.key==='customerData'?['1','2'].includes(answers[q.key]):['0','1'].includes(answers[q.key]))).map(q=>({id:q.key,title:q.rec,detail:q.detail}));
  const approach = [
    'Start with one focused capability that fits your existing systems and available development resources; expand from there.',
    'Prioritize a narrowly scoped solution that reduces manual handoffs and requires minimal ongoing effort from your team.',
    'Start by clarifying the customer problem and commercial opportunity before committing to a larger product build.',
    'Start with a focused, budget-conscious solution addressing the highest-value opportunity. Reuse existing systems where practical and expand only as value is demonstrated.',
    'Choose a focused first release with a clear business outcome, then expand as needed.',
    'Clarify the main constraint and select a manageable first release before committing to broader implementation.'
  ][Number(answers.growthBarrier)]

return {weeklyTeamHours,annualHours,hourlyRateUsd,annualLaborCostUsd,hypotheticalScenario:{reductionFraction:0.25,annualHoursAvailable:annualHours*.25,annualLaborValueUsd:annualLaborCostUsd*.25},scores,highestDomainIds:scores.filter(d=>d.score===scores[0].score).map(d=>d.id),growthOpportunities,solutions:recommendSolutions(answers,scores,annualHours),implementationApproach:approach,barrierLabel:growthQuestions.find(q=>q.key==='growthBarrier').options[Number(answers.growthBarrier)]};
}

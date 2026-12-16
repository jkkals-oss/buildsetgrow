// Presentation mapping only. Report data and materiality arithmetic are owned by Thread 1.
import {reportProjection} from '../../../shared/assessment/v1/report.mjs';
import {canonicalJSON} from '../../../shared/assessment/v1/contracts.mjs';
import {intelligenceInput} from '../../../shared/assessment/v1/rc3.mjs';
import {validOutput} from './assessmentLifecycle.mjs';
const num=v=>new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(v);
const usd=v=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(v);
// Outward rounding, with open/inclusive semantics explicitly identified as approximations.
export function materialityText(m){
 const prefix='Modeled annual labor-cost equivalent relative to reported revenue (not savings or actual loss): ';
 if(!m?.bounds)return prefix+'Unavailable — positive revenue interval not established.';
 const b=m.bounds;const lo=Math.floor(b.lowerRatio*10000)/100,hi=Math.ceil(b.upperRatio*10000)/100;
 if(b.lowerRatio===0&&b.upperRatio===0)return prefix+'0% for the reported positive revenue interval.'+(m.status==='conditional'?' Conditional on the reported band applying.':'');
 return prefix+'approximately '+num(lo)+'% to '+num(hi)+'% (outward-rounded; underlying lower bound '+(b.lowerInclusive?'inclusive':'exclusive')+', upper bound '+(b.upperInclusive?'inclusive':'exclusive')+').'+(m.status==='conditional'?' Conditional on the reported band applying to this pre-revenue / newly established business.':'');
}
export function makeReportPresentation({answers,results,fictional=false,view={},context=null}){
 // Local diagnostic projection requires no capability or hash generation. Connected AI requires the exact prepared snapshot.
 const prepared=context?.prepared??{request:{contractVersion:'0.1.3',answers},results};
 if(context&&canonicalJSON(prepared.request.answers)!==canonicalJSON(answers))throw Error('Superseded report snapshot');
 const response=!fictional&&view.intelligence==='complete'?context?.response??null:null;
 if(view.intelligence==='complete'&&!fictional&&!response)throw Error('Current personalized snapshot unavailable');
 const r=reportProjection({prepared,response,fictional,unavailable:['unavailable','disabled','rejected'].includes(view.intelligence),validator:x=>validOutput(x,intelligenceInput(prepared).evidence)});
 const sections=[];
 const add=(heading,paragraphs)=>sections.push({heading,paragraphs:paragraphs.filter(x=>typeof x==='string'&&x.length)});
 add('Business context',[r.business.industry+' | '+r.business.size+' | '+r.business.priority,'Reported revenue: '+(r.business.commercial.annualRevenueLabel??'Not answered'),'Revenue trajectory: '+(r.business.commercial.revenueTrajectoryLabel??'Not answered'),materialityText(r.business.commercial.materiality)]);
 const x=r.diagnostics;
 add('Financial findings',['Weekly team hours: '+num(x.weeklyTeamHours),'Annual repetitive operational hours: '+num(x.annualHours),'Modeled annual labor-cost equivalent: '+usd(x.annualLaborCostUsd),'Hypothetical 25% reduction: '+num(x.hypotheticalScenario.annualHoursAvailable)+' hours; '+usd(x.hypotheticalScenario.annualLaborValueUsd)+' modeled value.']);
 add('Operational pressure',x.scores.map(s=>s.title+': '+s.score+'/100'));
 add('Commercial opportunities',[...x.growthOpportunities.map(g=>[g.title,g.detail].filter(Boolean).join(' — ')),'Reported growth barrier: '+x.barrierLabel]);
 if(r.diagnosis)add('Business interpretation',[r.diagnosis.summary,...r.diagnosis.findings.map(f=>f.status+': '+f.statement),...r.diagnosis.unknowns.map(u=>u.question+' — '+u.whyItMatters),...r.diagnosis.conflicts.map(c=>c.description+' — '+c.implication)]);
 for(const s of r.recommendations)add(s.title,s.capabilities?[s.problem,...s.capabilities,...s.workflow.map(w=>w.actor+': '+w.action+' — '+w.outcome),...s.value.map(v=>v.mechanism+': '+v.explanation),s.implementation,s.readiness,s.priorityRationale,s.existingTechnologyConsideration,...s.prerequisites,...s.dependencies,...s.assumptions.map(a=>a.statement+' — '+a.consequenceIfFalse),...s.unlocks]:[s.detail,s.reason]);
 if(r.restraintRationale)add('No immediate investment recommended',[r.restraintRationale]);
 if(r.state!=='personalized'||r.sequence)add('Implementation sequence',r.sequence?[r.sequence.initialFocus,r.sequence.growthBarrierResponse,...r.sequence.expansionConditions]:r.state==='personalized'?[]:[x.implementationApproach]);
 add('Methodology',[r.methodology]);
 return {title:r.label,stateLabel:r.state==='sample'?'Fictional sample':r.guidanceLabel,stateNotice:'Exported findings may contain commercially sensitive information. Review before sharing. '+(r.state==='diagnostic'?'Personalized analysis not included in this report.':''),sections};
}

import {sha256} from '@noble/hashes/sha2.js';
import {bytesToHex} from '@noble/hashes/utils.js';
import {version,normalizeRequest,calculate as rangeCalculate,band} from './ranges.mjs';
import {validatedResponse} from './authority.mjs';
// Pure allowlisted export projection; no I/O, no rendering or transport.
import {materialityProjection} from './ranges.mjs';import {revenueBands,trajectoryOptions,commercialState} from './rc3.mjs';
import {calculate} from './deterministic.mjs';
import {commercialAssessment} from './commercial.mjs';
import {normalizeAnswers,canonicalJSON,ContractError} from './contracts.mjs';
import {normalizeCommercial} from './rc3.mjs';
const text=x=>typeof x==='string'?x:'';
const labels={diagnostic:'Business Growth Assessment — Diagnostic Report',personalized:'Business Growth Assessment — Personalized Recommendations',unavailable:'Business Growth Assessment — Diagnostic Findings (Personalization Unavailable)',sample:'Fictional Sample — Illustrative Assessment'};
export function reportProjection({prepared,response=null,fictional=false,unavailable=false}){
 if(!prepared?.request?.answers)throw new ContractError('INVALID_REQUEST');
 const {annualRevenueUsdBand,revenueTrajectory12m,...base}=prepared.request.answers;
 const ranged=prepared.request.contractVersion===version;
 const a={...normalizeAnswers(ranged?{...base,hours:String(band(base.hours).lower)}:base),...(ranged?{hours:base.hours}:{} ),...normalizeCommercial(Object.fromEntries(Object.entries({annualRevenueUsdBand,revenueTrajectory12m}).filter(([,v])=>v!==undefined)))};
 const r=ranged?rangeCalculate(a):calculate(a);
 if(canonicalJSON(r)!==canonicalJSON(prepared.results))throw new ContractError('INVALID_RESPONSE');
 if(fictional&&response!==null)throw new ContractError('INVALID_RESPONSE');
 if(![version,'0.1.3','0.1.2'].includes(prepared.request.contractVersion)|| (prepared.request.contractVersion==='0.1.2' && (annualRevenueUsdBand!==undefined||revenueTrajectory12m!==undefined)))throw new ContractError('INVALID_REQUEST');
 if(response!==null){
  const {intent,idempotencyKey,...immutable}=normalizeRequest(prepared.request);
  const snapshot=canonicalJSON({...immutable,questionnaireVersion:'1',results:r});
  const expected=bytesToHex(sha256(new TextEncoder().encode(snapshot)));
  if(expected!==prepared.snapshotDigest)throw new ContractError('INVALID_RESPONSE');
  validatedResponse(response,{...prepared,request:normalizeRequest(prepared.request),results:r});
 }
 const ai=!fictional&&response?.generationStatus==='complete'?response.intelligence:null;
 const state=fictional?'sample':ai?'personalized':unavailable||response?.generationStatus==='failed'?'unavailable':'diagnostic';
 const commercial={annualRevenueState:commercialState(a.annualRevenueUsdBand),annualRevenueLabel:revenueBands.find(x=>x[0]===a.annualRevenueUsdBand)?.[1]??null,revenueTrajectoryState:commercialState(a.revenueTrajectory12m),revenueTrajectoryLabel:trajectoryOptions.find(x=>x[0]===a.revenueTrajectory12m)?.[1]??null,materiality:materialityProjection({request:{contractVersion:prepared.request.contractVersion,answers:a},results:r})};
 const interpretation=commercialAssessment(a,r);
 const recommendations=ai?ai.solutions.slice().sort((x,y)=>ai.sequence.orderedSolutionIds.indexOf(x.id)-ai.sequence.orderedSolutionIds.indexOf(y.id)).map(s=>({title:s.title,problem:s.problem,capabilities:[...s.capabilities],workflow:s.workflow.map(w=>({actor:w.actor,action:w.action,outcome:w.outcome})),value:s.value.map(v=>({mechanism:v.mechanism,explanation:v.explanation})),implementation:s.implementation,readiness:s.readiness,priorityRationale:s.priorityRationale,existingTechnologyConsideration:s.existingTechnologyConsideration,prerequisites:s.prerequisites.map(p=>p.description),dependencies:s.dependsOn.map(id=>ai.solutions.find(x=>x.id===id).title),assumptions:s.assumptions.map(x=>({statement:x.statement,consequenceIfFalse:x.consequenceIfFalse})),unlocks:[...s.unlocks]})):[];
 return {reportVersion:'1',state,label:labels[state],business:{industry:a.industry,size:a.size,priority:a.priority,commercial},diagnostics:{weeklyTeamHours:r.weeklyTeamHours,annualHours:r.annualHours,hourlyRateUsd:r.hourlyRateUsd,annualLaborCostUsd:r.annualLaborCostUsd,hypotheticalScenario:{...r.hypotheticalScenario},scores:r.scores.map(s=>({title:s.title,score:s.score,rec:s.rec,detail:s.detail})),reportedFindings:interpretation.reportedFindings,commercialObservations:interpretation.commercialObservations,growthOpportunities:[],conditionalConsiderations:ai?[]:interpretation.conditionalConsiderations,implementationApproach:ai?null:interpretation.implementationApproach,barrierLabel:r.barrierLabel},guidanceLabel:ai?'Personalized recommendations':fictional?'Illustrative diagnostic findings':'Diagnostic findings (not personalized)',diagnosis:ai?{summary:ai.diagnosis.summary,findings:ai.diagnosis.findings.map(f=>({statement:f.statement,status:f.status})),unknowns:ai.diagnosis.unknowns.map(u=>({question:u.question,whyItMatters:u.whyItMatters})),conflicts:ai.diagnosis.conflicts.map(c=>({description:c.description,implication:c.implication}))}:null,recommendations,sequence:ai?.sequence?{initialFocus:ai.sequence.initialFocus,growthBarrierResponse:ai.sequence.growthBarrierResponse,expansionConditions:[...ai.sequence.expansionConditions]}:null,restraintRationale:ai?.restraintRationale??null,methodology:'Reported estimates and modeled annual labor-cost equivalents, not realized savings or actual financial loss. Revenue is a reported band, not a verified amount. Materiality is conditional on positive revenue within the reported band. No inference of profit, liquidity, purchasing authority or technology budget.'};
}

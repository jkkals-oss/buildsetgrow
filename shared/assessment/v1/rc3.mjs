// BSG-07 RC3 additive shared contract; frozen v1 modules remain unchanged.
import {validateRequest as legacyValidate, canonicalJSON,digest,ContractError,validateResponse as legacyResponse} from '../v1/contracts.mjs';
import {calculate} from '../v1/deterministic.mjs';
import {intelligenceInput as legacyInput} from '../v1/intelligence.mjs';
export const version='0.1.3';
export const revenueBands=Object.freeze([
 ['under_500k','Under $500K',0,500000],
 ['500k_under_1m','$500K – under $1M',500000,1000000],
 ['1m_under_5m','$1M – under $5M',1000000,5000000],
 ['5m_under_10m','$5M – under $10M',5000000,10000000],
 ['10m_under_25m','$10M – under $25M',10000000,25000000],
 ['25m_under_50m','$25M – under $50M',25000000,50000000],
 ['50m_under_100m','$50M – under $100M',50000000,100000000],
 ['100m_plus','$100M+',100000000,null],
 ['not_sure','Not sure',null,null],
 ['prefer_not_to_disclose','Prefer not to disclose',null,null]
].map(Object.freeze));
export const trajectoryOptions=Object.freeze([
 ['growing_significantly','Growing significantly'],['growing_steadily','Growing steadily'],
 ['relatively_stable','Relatively stable'],['declining','Declining'],
 ['pre_revenue_newly_established','Pre-revenue / newly established'],
 ['not_sure','Not sure'],['prefer_not_to_disclose','Prefer not to disclose']
].map(Object.freeze));
const fields={annualRevenueUsdBand:revenueBands,revenueTrajectory12m:trajectoryOptions};
export function normalizeCommercial(raw={}){
 if(raw===null||typeof raw!=='object'||Array.isArray(raw))throw new ContractError('INVALID_ANSWERS');
 const out={};
 for(const k of Object.keys(raw)){
  if(!Object.hasOwn(fields,k)||typeof raw[k]!=='string')throw new ContractError('INVALID_ANSWERS',k);
  if(raw[k].length>16384||/[\x00-\x1f\x7f-\x9f]/.test(raw[k]))throw new ContractError('INVALID_ANSWERS',k);
  const v=raw[k].trim();
  if(!v)continue;
  if(!fields[k].some(x=>x[0]===v))throw new ContractError('INVALID_ANSWERS',k);
  out[k]=v;
 }
 return out;
}
export function normalizeRequest(raw){
 if(raw?.contractVersion!=='0.1.3')return legacyValidate(raw);
 if(!raw.answers||typeof raw.answers!=='object'||Array.isArray(raw.answers))throw new ContractError('INVALID_ANSWERS');
 const {annualRevenueUsdBand,revenueTrajectory12m,...base}=raw.answers;
 const optional={};
 for(const k of Object.keys(fields))if(Object.hasOwn(raw.answers,k))optional[k]=raw.answers[k];
 const validated=legacyValidate({...raw,contractVersion:'0.1.2',answers:base});
 return {...validated,contractVersion:version,answers:{...validated.answers,...normalizeCommercial(optional)}};
}
// Associate accepted snapshots with immutable preparation bytes, including optional answers.
const snapshots=new WeakMap();
export async function prepare(raw){
 const request=normalizeRequest(raw);
 const {intent,idempotencyKey,...immutable}=request,results=calculate(request.answers);
 const prepared={request,results,capabilityDigest:await digest(idempotencyKey),requestFingerprint:await digest(canonicalJSON(immutable)),snapshotDigest:await digest(canonicalJSON({...immutable,questionnaireVersion:'1',results}))};
 snapshots.set(prepared,canonicalJSON(prepared));
 return prepared;
}
// State codes are descriptive, never affirmative evidence.
export function commercialState(value){
 return value===undefined?'omitted':value==='not_sure'?'unknown':value==='prefer_not_to_disclose'?'declined':'reported';
}
export function materiality(annualLaborCostUsd,band,trajectory){
 if(!Number.isFinite(annualLaborCostUsd)||annualLaborCostUsd<0)throw new ContractError('INVALID_ANSWERS');
 const row=revenueBands.find(x=>x[0]===band);
 if(!row||row[2]===null||row[2]===0)return null;
 const [, ,lower,upper]=row;
 if(annualLaborCostUsd===0)return {lowerRatio:0,upperRatio:0,lowerInclusive:true,upperInclusive:true};
 return {lowerRatio:upper===null?0:annualLaborCostUsd/upper,upperRatio:annualLaborCostUsd/lower,lowerInclusive:false,upperInclusive:true};
}
export function materialityProjection(prepared){
 const a=prepared.request.answers;
 const bounds=materiality(prepared.results.annualLaborCostUsd,a.annualRevenueUsdBand,a.revenueTrajectory12m);
 const combined=a.revenueTrajectory12m==='pre_revenue_newly_established';
 // Combined option does not establish zero revenue or a contradiction.
 // A positive reported band supports conditional arithmetic, not verified revenue.
 const reason=bounds?(combined?'conditional_combined_trajectory':'reported_positive_band'):
  a.annualRevenueUsdBand==='under_500k'?'positive_denominator_not_established':
  commercialState(a.annualRevenueUsdBand)==='reported'?'positive_denominator_not_established':'revenue_'+commercialState(a.annualRevenueUsdBand);
 return {status:bounds?(combined?'conditional':'available'):'unavailable',reason,bounds};
}
export function intelligenceInput(prepared){
 const input=legacyInput(prepared);
 if(prepared.request.contractVersion!==version)return input;
 const a=prepared.request.answers;
 const row=revenueBands.find(x=>x[0]===a.annualRevenueUsdBand);
 const trajectory=trajectoryOptions.find(x=>x[0]===a.revenueTrajectory12m);
 const commercialContext={
  annualRevenueState:commercialState(a.annualRevenueUsdBand),
  revenueTrajectoryState:commercialState(a.revenueTrajectory12m),
  annualRevenueUsdBand:null,revenueTrajectory12m:null,
  materiality:materialityProjection(prepared)
 };
 if(row&&row[2]!==null){
  commercialContext.annualRevenueUsdBand={code:row[0],label:row[1],lowerInclusiveUsd:row[2],upperExclusiveUsd:row[3]};
  input.evidence.push({id:'context.annual_revenue_usd_band',kind:'reported',value:row[1]});
 }
 if(trajectory&&!['not_sure','prefer_not_to_disclose'].includes(trajectory[0])){
  commercialContext.revenueTrajectory12m=trajectory[1];
  input.evidence.push({id:'context.revenue_trajectory_12m',kind:'reported',value:trajectory[1]});
 }
 // Conditional bounds are a diagnostic only, not affirmative evidence.
 if(commercialContext.materiality.status==='available'){
  const b=commercialContext.materiality.bounds;
  input.evidence.push({id:'metric.labor_cost_revenue_ratio',kind:'deterministic',value:JSON.stringify(b)});
 }
 return {...input,intelligenceVersion:version,context:{...input.context,commercialContext}};
}
import schema3 from '../../intelligence/v0.1.3/output.schema.json' with {type:'json'};
import schema2 from '../../intelligence/v0.1.2/output.schema.json' with {type:'json'};
import {validate as check3} from '../../intelligence/v0.1.3/validate.mjs';
import {validate as check2} from '../../intelligence/v0.1.2/validate.mjs';
export function validateResponse(response,prepared){
 if(!snapshots.has(prepared)||snapshots.get(prepared)!==canonicalJSON(prepared))throw new ContractError('INVALID_RESPONSE');
 const [check,schema]=prepared.request.contractVersion===version?[check3,schema3]:[check2,schema2];
 const validator=value=>check(value,schema,intelligenceInput(prepared).evidence).length===0;
 if(response?.contractVersion!==prepared.request.contractVersion)throw new ContractError('INVALID_RESPONSE');
 legacyResponse({...response,contractVersion:'0.1.2'},prepared.results,prepared.snapshotDigest,validator);
 return response;
}

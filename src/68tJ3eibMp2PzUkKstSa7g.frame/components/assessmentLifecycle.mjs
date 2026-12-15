// BSG-04: presentation-only controller. No production transport is bound by default.
import schema from '../../../shared/intelligence/v0.1.2/output.schema.json' with {type:'json'};
import {strictParse,validate} from '../../../shared/intelligence/v0.1.2/validate.mjs';
import {questions,growthQuestions} from '../../../shared/assessment/v1/deterministic.mjs';
export const localNotice='Your results are calculated on this device. In this local-only experience, assessment answers are not sent or stored by BuildSetGrow or processed by AI. No email or account is needed. Avoid confidential or identifying information. Estimates are indicative, not guarantees.';
export const reviewCopy='This controlled integration preview uses a test transport, not a live assessment service. For the connected service, submitting sends answers to BuildSetGrow for storage with server-calculated results; relevant context, reported answers, annual hours and scores may be processed by OpenAI. Compensation and labor-cost fields are excluded from structured AI input. Avoid confidential or identifying information, including in free text. No email or account is required; this does not guarantee anonymity. Approved retention is 90 days for assessment and usage records, 24 hours for abuse counters; provider and backup retention may differ. See the Privacy Policy for deletion requests. Estimates are indicative, not guarantees.';
export function pressureSummary(scores){if(!scores[0]?.score)return 'Your answers indicate low reported pressure across all three operational areas.';const names=scores.filter(s=>s.score===scores[0].score).map(s=>s.title.toLowerCase());names[0]=names[0][0].toUpperCase()+names[0].slice(1);return names.length===1?names[0]+' is your highest-scoring pressure area.':(names.length===2?names.join(' and '):names.slice(0,-1).join(', ')+', and '+names.at(-1))+' are tied for your highest pressure score.'}
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
// UI-side registry projection for the shared validator; replace with the BSG-02 shared registry when published.
export function evidenceForValidation(answers,local){const ev=[];const add=(id,value,kind='reported')=>ev.push({id,value,kind});const context={industry:'industry',industryOther:'industry_other',businessDescription:'description',businessChallenge:'challenge',size:'team_size',priority:'priority'};for(const [key,id] of Object.entries(context)){const value=answers[key]?.trim().normalize('NFC');if(value&&(key!=='industryOther'||answers.industry==='Other'))add('context.'+id,value)}const aliases={customerData:'customer_data',customerExperience:'customer_experience',revenueChannels:'revenue_channels',growthBarrier:'growth_barrier'};for(const q of [...questions,...growthQuestions])add('answer.'+(aliases[q.key]||q.key),q.options[Number(answers[q.key])]);add('metric.annual_hours',local.annualHours,'deterministic');for(const s of local.scores)add('score.'+s.id,s.score,'deterministic');return ev}
export function validOutput(x,evidence){try{return validate(x,schema,evidence).length===0}catch{return false}}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const acceptedKeys=['contractVersion','assessmentVersion','requestId','snapshotId','snapshotDigest','persistenceStatus','generationStatus','intelligenceStatus','results','intelligence','mode','failureCode','retryAfterSeconds'];
export function classify(response,local,evidence){const x=response?.body;if(!x||x.contractVersion!=='0.1.2')return {persistence:'unknown',intelligence:'unavailable'};
if(response.status===429&&x.error?.code==='RATE_LIMITED'){const body=Number(x.error.retryAfterSeconds);const raw=response.retryAfterSeconds;const header=raw==null?0:/^[0-9]+$/.test(String(raw))?Number(raw):Math.ceil((Date.parse(raw)-Date.now())/1000);return {persistence:'unknown',intelligence:'unavailable',limited:true,retryAfter:Math.max(2,Number.isFinite(body)?body:0,Number.isFinite(header)?header:0)}}
if(response.status===404&&x.error?.code==='RECOVERY_UNAVAILABLE')return {persistence:'unknown',intelligence:'unavailable',recoveryUnavailable:true};
if(response.status===409&&['IDEMPOTENCY_CONFLICT','ASSESSMENT_EXPIRED'].includes(x.error?.code))return {persistence:'unknown',intelligence:'unavailable',recoveryUnavailable:true};
if(response.status!==200&&response.status!==202)return {persistence:'unknown',intelligence:'unavailable'};
if(Object.keys(x).length!==acceptedKeys.length||!acceptedKeys.every(k=>Object.hasOwn(x,k))||x.assessmentVersion!=='1'||x.persistenceStatus!=='stored'||!uuid.test(x.requestId)||x.snapshotId!==x.requestId||!(/^[a-f0-9]{64}$/).test(x.snapshotDigest))return {persistence:'unknown',intelligence:'unavailable'};
const p={persistence:'stored',requestId:x.requestId,digest:x.snapshotDigest};if(!same(x.results,local))return {...p,intelligence:'rejected'};
if(response.status===202&&['pending','generating'].includes(x.generationStatus)&&x.intelligenceStatus===x.generationStatus&&x.mode==='deterministic'&&x.intelligence===null&&x.failureCode===null&&x.retryAfterSeconds===2)return {...p,intelligence:x.intelligenceStatus};
if(response.status===200&&x.generationStatus==='complete'&&x.intelligenceStatus==='complete'&&x.mode==='ai'&&x.failureCode===null&&x.retryAfterSeconds===null&&validOutput(x.intelligence,evidence))return {...p,intelligence:'complete',output:x.intelligence};
if(response.status===200&&x.generationStatus==='failed'&&x.mode==='deterministic'&&x.intelligence===null&&x.retryAfterSeconds===null){const expected=x.failureCode==='AI_DISABLED'?'disabled':x.failureCode==='INVALID_OUTPUT'?'rejected':['AI_UNCONFIGURED','PROVIDER_ERROR','PROVIDER_TIMEOUT','GENERATION_EXPIRED','PERSISTENCE_ERROR'].includes(x.failureCode)?'unavailable':null;if(expected===x.intelligenceStatus)return {...p,intelligence:expected}}
return {...p,intelligence:'rejected'}}
export function capability(){const bytes=crypto.getRandomValues(new Uint8Array(32));return btoa(String.fromCharCode(...bytes)).split('+').join('-').split('/').join('_').replace(/=+$/,'')}
export function createCoordinator({transport,notify,windowMs=30000,pollMs=2000,now=()=>Date.now(),makeCapability=capability,schedule=setTimeout,cancel=clearTimeout}){
 let revision=0,operation=0,request=null,local=null,busy=false,timer=null,expiry=null,deadline=0,abort=null,state={persistence:'not_stored',intelligence:'not_requested'},nextRecovery=0;
 const publish=v=>{state=v;notify(v)};
 const clear=()=>{if(timer!==null)cancel(timer);if(expiry!==null)cancel(expiry);timer=null;expiry=null};
 const detach=()=>{operation++;abort?.abort();abort=null;busy=false};
 const reset=(tell=true)=>{revision++;clear();detach();request=null;local=null;nextRecovery=0;state={persistence:'not_stored',intelligence:'not_requested'};if(tell)notify(state)};
 const expire=()=>{clear();detach();if(request)publish({...state,persistence:state.persistence==='pending'?'unknown':state.persistence,intelligence:'unavailable',recoverable:true,expired:true})};
 const arm=()=>{deadline=now()+windowMs;if(expiry!==null)cancel(expiry);expiry=schedule(expire,windowMs)};
 async function send(intent){
  if(!request||busy||now()<nextRecovery)return;
  const rev=revision,op=++operation;busy=true;abort=new AbortController();
  try{
   const result=await transport({...request,intent},abort.signal);
   if(rev!==revision||op!==operation)return;
   let v=classify(result,local,evidenceForValidation(request.answers,local));
   if(state.requestId&&v.requestId&&(state.requestId!==v.requestId||state.digest!==v.digest))v={persistence:state.persistence,requestId:state.requestId,digest:state.digest,intelligence:'rejected'};
   if(state.persistence==='stored'&&v.persistence==='unknown')v={...v,persistence:'stored',requestId:state.requestId,digest:state.digest};
   if(v.limited){nextRecovery=now()+v.retryAfter*1000;v.retryAt=nextRecovery}
   if(now()>=deadline){expire();return}
   const pending=['pending','generating'].includes(v.intelligence);
   publish({...v,recoverable:!v.recoveryUnavailable&&(v.persistence==='unknown'||Boolean(v.limited))});
   if(pending)timer=schedule(()=>send('recover'),pollMs);else clear();
  }catch{if(rev===revision&&op===operation){clear();publish({...state,persistence:state.persistence==='stored'?'stored':'unknown',intelligence:'unavailable',recoverable:true})}}
  finally{if(rev===revision&&op===operation){busy=false;abort=null}}
 }
 return {reset,suspend(){clear();detach();if(request&&['pending','generating'].includes(state.intelligence))publish({...state,persistence:state.persistence==='pending'?'unknown':state.persistence,intelligence:'unavailable',recoverable:true,expired:true})},
 submit(answers,confirmed,localOnly,results){
  if(request||busy)return;
  if(localOnly||!transport){publish({persistence:'not_stored',intelligence:'not_requested'});return}
  try{request=Object.freeze({contractVersion:'0.1.2',assessmentVersion:'1',intent:'submit',idempotencyKey:makeCapability(),isSample:false,highHoursConfirmed:confirmed,answers:Object.freeze({...answers})})}catch{publish({persistence:'not_stored',intelligence:'unavailable'});return}
  local=results;publish({persistence:'pending',intelligence:'pending'});arm();void send('submit')
 },
 recover(){if(!request||busy||!state.recoverable||now()<nextRecovery)return;arm();publish({...state,intelligence:'pending',recoverable:false});void send('recover')}
 }
}
export function createTransport(endpoint,fetchImpl){if(typeof fetchImpl!=='function')throw Error('Explicit approved transport required');return async (request,signal)=>{const bodyText=JSON.stringify(request);if(request.isSample!==false||new TextEncoder().encode(bodyText).byteLength>16*1024)throw Error('Request is not eligible');const r=await fetchImpl(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:bodyText,cache:'no-store',credentials:'omit',redirect:'error',signal});const reader=r.body?.getReader();if(!reader)throw Error('Missing response stream');let count=0;const decoder=new TextDecoder('utf-8',{fatal:true});let body='';try{while(true){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>96*1024)throw Error('Response too large');body+=decoder.decode(value,{stream:true})}body+=decoder.decode();return {status:r.status,retryAfterSeconds:r.headers?.get('Retry-After'),body:strictParse(body,96*1024)}}finally{await reader.cancel().catch(()=>{})}}}

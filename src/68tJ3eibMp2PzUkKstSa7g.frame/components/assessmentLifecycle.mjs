// BSG-04: presentation-only controller. No production transport is bound by default.
import schema from '../../../shared/intelligence/v0.1.3/output.schema.json' with {type:'json'};
import {strictParse,validate} from '../../../shared/intelligence/v0.1.3/validate.mjs';
import {newCapability,canonicalJSON} from '../../../shared/assessment/v1/contracts.mjs';
import {prepare,validateResponse,intelligenceInput,version} from '../../../shared/assessment/v1/rc3.mjs';
export const localNotice='Your results are calculated on this device. In this local-only experience, assessment answers are not sent or stored by BuildSetGrow or processed by AI. No email or account is needed. Avoid confidential or identifying information. Estimates are indicative, not guarantees.';
export const connectedNotice='Submit to send all answers, including pay and optional text, to BuildSetGrow for storage with calculated results and to assess business opportunities. Consultation is optional and separate. OpenAI may process business context, reported answers, annual hours and scores to suggest opportunities. Structured AI input excludes compensation and labor costs. Keep confidential and identifying details out of free text. No account or email is required. Anonymity is not guaranteed. Retention targets are 90 days for assessments and usage, 24 hours for abuse counters. Provider and backup retention may differ. Starting over does not delete submissions. See the Privacy Policy to request deletion. Estimates are indicative. You can view local results without sending answers. Status checks resend the same answers to recover this request.'
export const reviewCopy='This controlled integration preview sends answers only to a local test fixture. Use synthetic data only. For the connected service, submitting sends answers to BuildSetGrow for storage with server-calculated results; relevant context, reported answers, annual hours and scores may be processed by OpenAI. Compensation and labor-cost fields are excluded from structured AI input. Avoid confidential or identifying information, including in free text. No email or account is required; this does not guarantee anonymity. Approved retention is 90 days for assessment and usage records, 24 hours for abuse counters; provider and backup retention may differ. See the Privacy Policy for deletion requests. Estimates are indicative, not guarantees.';
export function pressureSummary(scores){if(!scores[0]?.score)return 'Your answers indicate low reported pressure across all three operational areas.';const names=scores.filter(s=>s.score===scores[0].score).map(s=>s.title.toLowerCase());names[0]=names[0][0].toUpperCase()+names[0].slice(1);return names.length===1?names[0]+' is your highest-scoring pressure area.':(names.length===2?names.join(' and '):names.slice(0,-1).join(', ')+', and '+names.at(-1))+' are tied for your highest pressure score.'}
export function validOutput(x,evidence){try{return validate(x,schema,evidence).length===0}catch{return false}}
export function classify(response,prepared){const x=response?.body;if(!x||x.contractVersion!==prepared.request.contractVersion)return {persistence:'unknown',intelligence:'unavailable'};
if(response.status===429&&x.error?.code==='RATE_LIMITED'){const body=Number(x.error.retryAfterSeconds);const raw=response.retryAfterSeconds;const header=raw==null?0:/^[0-9]+$/.test(String(raw))?Number(raw):Math.ceil((Date.parse(raw)-Date.now())/1000);return {persistence:'unknown',intelligence:'unavailable',limited:true,retryAfter:Math.max(2,Number.isFinite(body)?body:0,Number.isFinite(header)?header:0)}}
if(response.status===404&&x.error?.code==='RECOVERY_UNAVAILABLE')return {persistence:'unknown',intelligence:'unavailable',recoveryUnavailable:true};
if(response.status===409&&['IDEMPOTENCY_CONFLICT','ASSESSMENT_EXPIRED'].includes(x.error?.code))return {persistence:'unknown',intelligence:'unavailable',recoveryUnavailable:true};
if(response.status!==200&&response.status!==202)return {persistence:'unknown',intelligence:'unavailable'};
try{
 const accepted=validateResponse(x,prepared,value=>validOutput(value,intelligenceInput(prepared).evidence));
 const active=['pending','generating'].includes(accepted.generationStatus);
 if(response.status!==(active?202:200))throw Error('status mismatch');
 return {persistence:'stored',requestId:accepted.requestId,digest:accepted.snapshotDigest,intelligence:accepted.intelligenceStatus,...(accepted.intelligenceStatus==='complete'?{output:accepted.intelligence,acceptedResponse:structuredClone(accepted)}:{})};
}catch{return {persistence:'unknown',intelligence:'rejected'}}
}
export function createCoordinator({transport,notify,windowMs=30000,pollMs=2000,now=()=>Date.now(),makeCapability=newCapability,schedule=setTimeout,cancel=clearTimeout}){
 let revision=0,operation=0,request=null,prepared=null,busy=false,timer=null,expiry=null,deadline=0,abort=null,state={persistence:'not_stored',intelligence:'not_requested'},nextRecovery=0;
 const publish=v=>{state=v;notify(v)};
 const clear=()=>{if(timer!==null)cancel(timer);if(expiry!==null)cancel(expiry);timer=null;expiry=null};
 const detach=()=>{operation++;abort?.abort();abort=null;busy=false};
 const reset=(tell=true)=>{revision++;clear();detach();request=null;prepared=null;nextRecovery=0;state={persistence:'not_stored',intelligence:'not_requested'};if(tell)notify(state)};
 const expire=()=>{clear();detach();if(request)publish({...state,persistence:state.persistence==='pending'?'unknown':state.persistence,intelligence:'unavailable',recoverable:true,expired:true})};
 const arm=()=>{deadline=now()+windowMs;if(expiry!==null)cancel(expiry);expiry=schedule(expire,windowMs)};
 async function send(intent){
  if(!request||busy||now()<nextRecovery)return;
  const rev=revision,op=++operation;busy=true;abort=new AbortController();
  try{
   if(!prepared){
    const candidate=await prepare(request);
    if(rev!==revision||op!==operation)return;
    prepared=candidate;
    request=Object.freeze({...candidate.request,answers:Object.freeze({...candidate.request.answers})});
   }
   const result=await transport(Object.freeze({...request,intent}),abort.signal);
   if(rev!==revision||op!==operation)return;
   let v=classify(result,prepared);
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
 return {reset,reportContext(answers){if(!prepared||!request||canonicalJSON(request.answers)!==canonicalJSON(answers))return null;return {prepared,response:state.intelligence==='complete'?state.acceptedResponse:null}},suspend(){clear();detach();if(request&&['pending','generating'].includes(state.intelligence))publish({...state,persistence:state.persistence==='pending'?'unknown':state.persistence,intelligence:'unavailable',recoverable:true,expired:true})},
 submit(answers,confirmed,localOnly){
  if(request||busy)return;
  if(localOnly||!transport){publish({persistence:'not_stored',intelligence:'not_requested'});return}
  try{request=Object.freeze({contractVersion:version,assessmentVersion:'1',intent:'submit',idempotencyKey:makeCapability(),isSample:false,highHoursConfirmed:confirmed,answers:Object.freeze({...answers})})}catch{publish({persistence:'not_stored',intelligence:'unavailable'});return}
  publish({persistence:'pending',intelligence:'pending'});arm();void send('submit')
 },
 recover(){if(!request||busy||!state.recoverable||now()<nextRecovery)return;arm();publish({...state,intelligence:'pending',recoverable:false});void send('recover')}
 }
}
export function createTransport(endpoint,fetchImpl){if(typeof fetchImpl!=='function')throw Error('Explicit approved transport required');return async (request,signal)=>{const bodyText=JSON.stringify(request);if(request.isSample!==false||new TextEncoder().encode(bodyText).byteLength>16*1024)throw Error('Request is not eligible');const r=await fetchImpl(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:bodyText,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal});if(r.redirected)throw Error('Unexpected redirect');const reader=r.body?.getReader();if(!reader)throw Error('Missing response stream');let count=0;const decoder=new TextDecoder('utf-8',{fatal:true});let body='';try{while(true){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>96*1024)throw Error('Response too large');body+=decoder.decode(value,{stream:true})}body+=decoder.decode();return {status:r.status,retryAfterSeconds:r.headers?.get('Retry-After'),body:strictParse(body,96*1024)}}finally{await reader.cancel().catch(()=>{})}}}

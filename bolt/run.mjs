import {view} from './view.mjs'
import request from './request.json' with {type:'json'}
import identity from './identity.json' with {type:'json'}
import assessment from './assessment.json' with {type:'json'}
import {prepare,intelligenceInput} from '../shared/assessment/v1/rc3.mjs'
import * as v from '../shared/intelligence/v0.1.3/validate.mjs'
import {makeReportPresentation} from '../src/68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentReportPresentation.mjs'
import {buildAssessmentPdf} from '../src/68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentPdf.mjs'
import {explain} from './diagnose.mjs'

const encode=s=>new TextEncoder().encode(s)
export async function digest(bytes){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
}
const schema=request.text.format.schema
export async function run(save,send){
 const body=encode(JSON.stringify(request))
 const prepared=await prepare(assessment)
 const input=intelligenceInput(prepared)
 if(await digest(body)!==identity.request || await digest(encode(JSON.stringify(assessment)))!==identity.assessment ||
    prepared.snapshotDigest!==identity.snapshot || JSON.stringify(input)!==request.input) throw Error('identity mismatch')
 const record=(name,x)=>save(name,encode(JSON.stringify(x)),'application/json')
 const id=crypto.randomUUID()
 // Exclusive insertion of the exact request IS the permanent assignment lock.
 await save('request.json',body,'application/json')
 await record('claim.json',{...identity,id,started:new Date().toISOString()})
 const start=Date.now()
 let response,raw,stage='transport',meta={},partial=false
 try {
  response=await send(body)
  const chunks=[]
  try {
   for await(const chunk of response.body) chunks.push(chunk)
  } catch { partial=true }
  raw=new Uint8Array(await new Blob(chunks).arrayBuffer())
 } catch {
  await record('result.json',{stage,outcome:'uncertain',elapsedMs:Date.now()-start})
  return 'uncertain'
 }
 // Persist even malformed UTF-8, non-2xx, truncated and oversized entities.
 const elapsedMs=Date.now()-start
 await save('response.bin',raw,'application/octet-stream')
 meta={status:response.status,requestId:response.headers.get('x-request-id'),
  contentType:response.headers.get('content-type'),elapsedMs,partial,bytes:raw.length,sha256:await digest(raw)}
 await record('receipt.json',meta)
 let text,report,pdf,intelligence
 try {
  stage='transport'
  if(partial || response.status!==200) throw Error(partial?'partial body':'HTTP '+response.status)
  stage='utf8'
  text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw)
  stage='decoder'
  const envelope=v.strictParse(text,262144)
  meta.model=envelope?.model??null
  meta.usage=envelope?.usage??null
  intelligence=v.decodeProvider(text,schema,input.evidence)
  stage='report'
  const accepted={contractVersion:'0.1.3',assessmentVersion:'1',requestId:id,snapshotId:id,
   snapshotDigest:prepared.snapshotDigest,persistenceStatus:'stored',generationStatus:'complete',
   intelligenceStatus:'complete',results:prepared.results,intelligence,mode:'ai',failureCode:null,retryAfterSeconds:null}
  report=makeReportPresentation({answers:prepared.request.answers,results:prepared.results,
   view:{intelligence:'complete'},context:{prepared,response:accepted}})
  stage='pdf'
  pdf=buildAssessmentPdf(report)
 } catch(error){
  let diagnostics=[]
  if(stage==='decoder'){
   try { diagnostics=explain(text,{v,schema},input.evidence,error.message) } catch {}
  }
  await record('result.json',{...meta,outcome:'rejected',stage,condition:error.message,diagnostics})
  return 'rejected'
 }
 await record('intelligence.json',intelligence)
 await record('presentation.json',report)
 await save('assessment.pdf',pdf,'application/pdf')
 await save('report.html',view(report,pdf),'text/html')
 await record('result.json',{...meta,outcome:'accepted',disposition:intelligence.disposition,pdf:await digest(pdf)})
 return 'accepted'
}

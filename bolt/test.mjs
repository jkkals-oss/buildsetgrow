import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import identity from './identity.json' with {type:'json'}
import request from './request.json' with {type:'json'}
import {validate} from '../shared/intelligence/v0.1.3/validate.mjs'
import './prepare.mjs'
const source=readFileSync('shared/intelligence/v0.1.3/validate.mjs','utf8')
const [,strings,arrays]=source.match(/stringLimits=(.*),arrayLimits=(.*);/)
for(const [name,max] of Object.entries({...JSON.parse(strings),...JSON.parse(arrays.replace(/(\w+):/g,'"$1":'))}))
 assert(request.instructions.split(/[,\n] */).includes(name+'='+max),name)
const zero={contractVersion:'0.1.3',diagnosis:{summary:'Check capacity.',primaryConstraint:'none_identified',
 constraintEvidenceRefs:[],findings:[],unknowns:[],conflicts:[]},disposition:'no_immediate_investment',
 solutions:[],sequence:null,restraintRationale:'Confirm the constraint.'}
 const copy=x=>JSON.parse(JSON.stringify(x)),pos=copy(zero);pos.diagnosis.primaryConstraint="decision";pos.diagnosis.constraintEvidenceRefs=["context.challenge"];pos.diagnosis.findings=[{id:"f1",dimension:"decision_bottlenecks",status:"hypothesis",statement:"Prioritization may help.",evidenceRefs:["context.challenge"]}];pos.disposition="conditional_opportunities";pos.restraintRationale=null;pos.solutions=[{id:"s1",title:"Build intake",primaryFamily:"decision_intelligence",supportingFamilies:[],findingIds:["f1"],problem:"Backlog",capabilities:["Rank requests"],workflow:[{actor:"Owner",action:"Review",outcome:"Select"}],value:[{mechanism:"commercial_yield",explanation:"Select suitable work"}],implementation:"evaluate_first",existingTechnologyConsideration:"Review tools",readiness:"conditional",priorityRationale:"Direct challenge",prerequisites:[{id:"p1",description:"Criteria"}],dependsOn:[],assumptions:[],unlocks:[]}];pos.sequence={orderedSolutionIds:["s1"],initialFocus:"Intake",growthBarrierResponse:"Bound scope",expansionConditions:[]};
const errors=o=>validate(o,request.text.format.schema,JSON.parse(request.input).evidence)
assert.deepEqual(errors(pos),[])
assert.deepEqual(errors(zero),[])
for(const [field,max] of Object.entries(JSON.parse(strings))){
 const [parent,attr]=field.split('.')
 const s=pos.solutions[0]
 const target={diagnosis:pos.diagnosis,findings:pos.diagnosis.findings[0],solutions:s,
  workflow:s.workflow[0],value:s.value[0],prerequisites:s.prerequisites[0],sequence:pos.sequence}[parent]
 if(!target)continue
 const old=target[attr]
 for(const n of [max,max+1]){
  const str='x'.repeat(n)
  target[attr]=Array.isArray(old)?[str]:str
  assert.equal(errors(pos).length===0,n===max,field)
 }
 target[attr]=old
}
const envelope=o=>Buffer.from(JSON.stringify({status:'completed',output:[{type:'message',status:'completed',
 content:[{type:'output_text',text:JSON.stringify(o)}]}]})+'\n')
const over=copy(pos)
over.diagnosis.summary='a'.repeat(1201)
const missing=copy(pos)
missing.diagnosis.constraintEvidenceRefs=[]
const conflict=copy(pos)
conflict.diagnosis.conflicts=[{id:'c1',description:'Conflict',implication:'Check',evidenceRefs:['context.challenge']}]
const env={SUPABASE_SERVICE_ROLE_KEY:'stub',SUPABASE_URL:'https://example.invalid',OPENAI_API_KEY:'mock'}
let handler,files,body,calls,fail,status,publicBucket
globalThis.Deno={env:{get:k=>env[k]},serve:f=>handler=f}
globalThis.fetch=async(url,options)=>{
 if(url==='https://api.openai.com/v1/responses'){
  calls++
  assert.deepEqual(files.get('request.json'),readFileSync('bolt/request.json'))
  assert.deepEqual(Buffer.from(options.body),files.get('request.json'))
  if(fail==='timeout')throw Error()
  return new Response(body,{status})
 }
 assert(url.startsWith('https://example.invalid/storage/v1/'))
 if(url.includes('/bucket/'))return Response.json({id:'bsg-rc3-private',public:publicBucket})
 const name=url.split('/').pop()
 if(options.method==='POST'){
  assert.equal(options.headers['x-upsert'],'false')
  if(files.has(name)||name===fail)return new Response(null,{status:409})
  files.set(name,Buffer.from(options.body))
 }
 return new Response(files.get(name))
}
const bundle=execFileSync('unzip',['-p','bolt/private.zip','runtime.mjs'])
await import('data:text/javascript;base64,'+bundle.toString('base64'))
const action='execute '+identity.assignment+' '+identity.request
const invoke=(a=action,token='stub')=>handler(new Request('https://example.invalid',{method:'POST',
 headers:{authorization:'Bearer '+token,'x-bsg-action':a}}))
function reset(){files=new Map();calls=0;fail=null;status=200;publicBucket=false}
reset()
assert.equal((await invoke(action,'bad')).status,403)
assert.equal((await invoke('execute QF-01#1')).status,403)
assert.equal((await invoke('check')).status,200)
publicBucket=true
assert.equal((await invoke()).status,409)
assert.equal(calls,0)
for(const [data,outcome,condition,http=200] of [
 [envelope(pos),'accepted'],[envelope(zero),'accepted'],[envelope(over),'rejected','string bound'],
 [envelope(missing),'rejected','evidence required'],[envelope(conflict),'rejected','conflict needs two refs'],
 [Buffer.from('{'),'rejected','key'],[Buffer.from([255]),'rejected','utf-8'],
 [Buffer.alloc(262145),'rejected','JSON size'],[Buffer.from('denied'),'rejected','HTTP 429',429]]){
 reset();body=data;status=http
 const responses=await Promise.all([invoke(),invoke()])
 assert.equal(calls,1)
 assert.equal(responses.filter(r=>r.status===409).length,1)
 assert.deepEqual(files.get('response.bin'),body)
 const result=JSON.parse(files.get('result.json'))
 assert.equal(result.outcome,outcome,JSON.stringify(result))
 if(condition)assert(result.condition.includes(condition),result.condition)
 if(condition?.includes('bound'))assert.equal(result.diagnostics[0].path,'$.diagnosis.summary')
 if(outcome==='accepted'){
  const pdf=files.get('assessment.pdf')
  const html=files.get('report.html').toString()
  assert(!html.includes('<script'))
  assert.deepEqual(Buffer.from(html.match(/base64,([^"]+)/)[1],'base64'),pdf)
  const text=execFileSync('pdftotext',['-','-'],{input:pdf}).toString()
  assert(text.includes(result.disposition==='conditional_opportunities'?'Build intake':'Confirm the constraint'))
  assert.equal((await invoke()).status,409)
  assert.equal(calls,1)
 }else assert(!files.has('assessment.pdf'))
}
for(const name of ['request.json','response.bin','receipt.json','timeout']){
 reset();fail=name;body=envelope(pos)
 await invoke()
 assert.equal(calls,name==='request.json'?0:1)
 assert(!files.has('assessment.pdf'))
 if(name!=='request.json'){await invoke();assert.equal(calls,1)}
}
console.log('PASS: bound inventory, personalized and restraint PDFs, rejection diagnostics, private access, concurrent claims, checkpoint failures and timeout')

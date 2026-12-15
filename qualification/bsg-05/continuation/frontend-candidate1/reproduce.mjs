// Historical candidate. Preserve failing expected behavior; no browser or live transport.
export async function reproduce(src){
const code=src.lifecycle.replace(/^import .*$/gm,"").replace(/^export /gm,"");
const dict=src.questionnaire.slice(src.questionnaire.indexOf("const questions ="),src.questionnaire.indexOf("const priorities ="));
const mod=new Function("schema","AbortController",src.validator.replace(/^export /gm,"")+"\n"+dict+"\n"+code+"\nreturn {classify,createCoordinator};")(JSON.parse(src.schema),class{constructor(){this.signal={}}abort(){this.signal.aborted=true}});
const local={annualHours:10,scores:[{id:"owner_dependency",score:0}]};
const zero={contractVersion:"0.1.2",diagnosis:{summary:"No investment.",primaryConstraint:"none_identified",constraintEvidenceRefs:[],findings:[],unknowns:[],conflicts:[]},disposition:"no_immediate_investment",solutions:[],sequence:null,restraintRationale:"No opportunity."};
const envelope={contractVersion:"0.1.2",assessmentVersion:"1",requestId:"11111111-1111-4111-8111-111111111111",snapshotId:"11111111-1111-4111-8111-111111111111",snapshotDigest:"a".repeat(64),persistenceStatus:"stored",generationStatus:"complete",intelligenceStatus:"complete",results:local,intelligence:zero,mode:"ai",failureCode:null,retryAfterSeconds:null};
const answers={industry:"Other",industryOther:"Test",owner:"0",decisions:"0",systems:"0",visibility:"0",growth:"0",process:"0",product:"2",customerData:"0",customerExperience:"2",revenueChannels:"2",growthBarrier:"4"};
const results=[];const check=(name,pass,observed)=>results.push({name,pass,observed});
const x=mod.classify({status:200,body:envelope},local,[]);check("valid zero",x.intelligence==="complete",x.intelligence);
const y=mod.classify({status:200,body:{...envelope,snapshotDigest:"b".repeat(64)}},local,[]);check("wrong initial digest rejected",y.intelligence!=="complete",y.intelligence);
const z=mod.classify({status:200,body:{...envelope,results:{...local,annualHours:11}}},local,[]);check("mismatch results",z.intelligence==="rejected",z.intelligence);
const pending={...envelope,generationStatus:"generating",intelligenceStatus:"generating",mode:"deterministic",intelligence:null,retryAfterSeconds:2};let calls=[],states=[],jobs=[];
const c=mod.createCoordinator({transport:r=>new Promise(resolve=>calls.push({r,resolve})),notify:v=>states.push(v),makeCapability:()=>"A".repeat(43),now:()=>0,schedule:(fn,ms)=>{jobs.push({fn,ms});return jobs.length},cancel:()=>{}});
c.submit(answers,false,false,local);c.submit(answers,false,false,local);check("duplicate",calls.length===1,calls.length);
c.reset();calls[0].resolve({status:200,body:envelope});await Promise.resolve();await Promise.resolve();check("stale after reset",states.at(-1).intelligence==="not_requested",states.at(-1));
c.submit(answers,false,true,local);check("sample local",calls.length===1,calls.length);
c.submit(answers,false,false,local);calls[1].resolve({status:202,body:pending});await Promise.resolve();await Promise.resolve();jobs.filter(j=>j.ms===2000).at(-1).fn();check("recovery intent",calls[2]?.r.intent==="recover"&&calls[2].r.idempotencyKey===calls[1].r.idempotencyKey,calls[2]?.r.intent);
calls[2].resolve({status:200,body:{...envelope,snapshotDigest:"b".repeat(64)}});await Promise.resolve();await Promise.resolve();check("subsequent digest mismatch",states.at(-1).intelligence==="rejected",states.at(-1).intelligence);
return {results,passed:results.filter(x=>x.pass).length,total:results.length,integratedControlsClosed:0,liveCalls:0};
}

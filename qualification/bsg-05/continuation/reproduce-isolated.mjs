// Independent source-only reproduction. No model dispatch, database or production build.
export function run(sources){
 const body=s=>s.replace(/^export /gm,"");
 const ar=new Function(body(sources.arithmetic)+"\nreturn {arithmetic,numberOf};")();
 const pr=new Function(body(sources.pressure)+"\nreturn pressure;")();
 const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
 const eq=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
 const results={arithmetic:[],pressure:[],historical:[],validator:[],campaign:[],comparisonDesign:[]};
 const check=(group,name,fn)=>{try{const x=fn();results[group].push({name,pass:x===true, ...(x===true?{}:{observed:x})});}catch(e){results[group].push({name,pass:false,error:String(e)});}};
 const read=JSON.parse;const schema=read(sources.schema);const appendix=sources.contract.split("## Appendix A")[1].split("```json")[1].split("```")[0];
 const schemaExactText=sources.schema.trim()===appendix.trim(),schemaStructural=eq(schema,read(appendix));
 const testCode=sources.developerTests.slice(sources.developerTests.indexOf("function runTests"),sources.developerTests.indexOf("const result=runTests"));
 const developer=new Function("schema",body(sources.validator)+"\n"+testCode+"\nreturn runTests(schema);")(schema);
 const testFixture=sources.developerTests.slice(sources.developerTests.indexOf(" const ev="),sources.developerTests.indexOf(" const valid="));
 const {validate,strictParse,pos,zero,ev,copy}=new Function(body(sources.validator)+"\n"+testFixture+"\nreturn {validate,strictParse,pos,zero,ev,copy};")();
 const valid=(o,e=ev)=>validate(o,schema,e).length===0;
 const dict=new Function(sources.baseline.slice(sources.baseline.indexOf("const questions ="),sources.baseline.indexOf("const priorities ="))+"return [...questions,...growthQuestions];")();
 const ids=["owner","decisions","systems","visibility","growth","process","product","customer_data","customer_experience","revenue_channels","growth_barrier"];
 const ks=["owner","decisions","systems","visibility","growth","process"];
 const ref=a=>Object.fromEntries(Object.entries(ar.arithmetic(a)).map(([k,[n,d]])=>[k,n+"/"+d]));
 const mk=(p,h,w,basis,comp)=>({people:String(p),hours:String(h),weeks:String(w),basis,salary:basis==="annual"?String(comp):"",rate:basis==="hourly"?String(comp):""});
 const calc=[
 ["CAL-01",mk(8,5,48,"hourly",35),"1920/1","67200/1","480/1","16800/1"],
 ["CAL-02",mk(10,8,48,"annual",83200),"3840/1","153600/1","960/1","38400/1"],
 ["CAL-03",mk(4,80,48,"hourly",40),"15360/1","614400/1","3840/1","153600/1"],
 ["CAL-04",mk(0,10,48,"hourly",50),"0/1","0/1","0/1","0/1"],
 ["CAL-05",mk(5,0,48,"hourly",50),"0/1","0/1","0/1","0/1"],
 ["CAL-06",mk(5,10,48,"hourly",0),"2400/1","0/1","600/1","0/1"],
 ["CAL-07",mk(1,0.5,1,"hourly",1.01),"1/2","101/200","1/8","101/800"],
 ["CAL-08",mk(10000,168,52,"hourly",1000),"87360000/1","87360000000/1","21840000/1","21840000000/1"],
 ["CAL-09",mk(1,40,52,"annual",50000),"2080/1","50000/1","520/1","12500/1"],
 ["CAL-10",mk(10000,168,52,"annual",10000000),"87360000/1","420000000000/1","21840000/1","105000000000/1"]];
 for(const [id,a,h,c,h25,c25] of calc)check("arithmetic",id,()=>{const r=ref(a);return eq([r.annualHours,r.annualLaborCostUsd,r.annualHoursAvailable,r.annualLaborValueUsd],[h,c,h25,c25])||r;});
 for(const [field,value] of [["people","-1"],["people","1.5"],["people","10001"],["hours","168.5"],["hours","1.1"],["hours","1e2"],["weeks","0"],["weeks","53"],["weeks","1.5"],["rate","1000.01"],["rate","0.001"],["rate","NaN"],["rate",""],["rate",1],["basis","invalid"]])check("arithmetic","reject "+field+"="+value,()=>{try{ref({...mk(1,10,48,"hourly",40),[field]:value});return false}catch{return true}});
 for(let k=0;k<4096;k++){const a=Object.fromEntries(ks.map((key,j)=>[key,String((k>>(j*2))&3)]));const e=[[+a.owner+ +a.decisions,0],[+a.systems+ +a.visibility,1],[+a.growth+ +a.process,2]].sort((a,b)=>b[0]-a[0]||a[1]-b[1]).map(([sum,j])=>({id:["owner_dependency","system_friction","growth_readiness"][j],score:Math.round(sum*100/6)}));const x=pr(a);check("pressure","combination-"+k,()=>eq(x.scores,e)&&eq(x.highestDomainIds,e.filter(s=>s.score===e[0].score).map(s=>s.id)));}
 const histories=[["agriculture",read(sources.historicalAgriculture),["3840/1","2400000/13","960/1","600000/13"],[83,83,67]],["automotive",read(sources.historicalAutomotive),["15360/1","614400/1","3840/1","153600/1"],[100,100,100]]];
 const historicalValues={};for(const [id,f,expected,scores] of histories){const r=ref(f.syntheticAnswers);const p=pr(f.syntheticAnswers).scores.map(s=>s.score);historicalValues[id]={...r,scores:p};check("historical",id,()=>eq([r.annualHours,r.annualLaborCostUsd,r.annualHoursAvailable,r.annualLaborValueUsd],expected)&&eq(p,scores));}
 for(let k=6;k<11;k++)for(let j=0;j<dict[k].options.length;j++){const e={id:"answer."+ids[k],kind:"reported",value:dict[k].options[j]},o=copy(pos);o.diagnosis.findings[0].evidenceRefs=[e.id];const expected=j!==(k===10?5:3);check("validator","uncertainty "+e.id+" "+j+" "+e.value,()=>valid(o,[...ev.filter(x=>x.id!==e.id),e])===expected);}
 for(const [name,mut,expected] of [["zero sequence object",o=>o.sequence=pos.sequence,false],["zero blank restraint",o=>o.restraintRationale=" ",false],["zero valid",o=>{},true],["zero 1200 summary",o=>o.diagnosis.summary="x".repeat(1200),true],["zero 1201 summary",o=>o.diagnosis.summary="x".repeat(1201),false],["paired unicode",o=>o.diagnosis.summary="😀",true],["unpaired low surrogate",o=>o.diagnosis.summary="\udc00",false]]){const o=copy(zero);mut(o);check("validator",name,()=>valid(o)===expected);}
 for(const [name,mut,expected] of [["dependency forward",o=>{const s=copy(o.solutions[0]);s.id="s2";s.dependsOn=["s1"];o.solutions.push(s);o.sequence.orderedSolutionIds=["s1","s2"]},true],["dependency reversed",o=>{const s=copy(o.solutions[0]);s.id="s2";s.dependsOn=["s1"];o.solutions.push(s);o.sequence.orderedSolutionIds=["s2","s1"]},false],["null required field",o=>o.solutions[0].problem=null,false],["capabilities exactly eight",o=>o.solutions[0].capabilities=Array(8).fill("x"),true],["capability 241",o=>o.solutions[0].capabilities=["x".repeat(241)],false]]){const o=copy(pos);mut(o);check("validator",name,()=>valid(o)===expected);}
 for(const raw of ['{"x":{"a":1,"\\u0061":2}}','{"a":1} trailing','[1,]','{"x":01}','{"x":1e400}'])check("validator","strict reject "+raw,()=>{try{strictParse(raw);return false}catch{return true}});
 const payload=a=>{const context={industry:a.industry,industryOther:a.industryOther||null,businessDescription:a.businessDescription||null,businessChallenge:a.businessChallenge||null,teamSize:a.size,priority:a.priority};const labeledAnswers=dict.slice(0,10).map((d,k)=>({id:"answer."+ids[k],label:d.label,optionIndex:+a[d.key],optionLabel:d.options[+a[d.key]]}));const growthBarrier={id:"answer.growth_barrier",optionIndex:+a.growthBarrier,optionLabel:dict[10].options[+a.growthBarrier]};const signals={annualHours:ar.numberOf(ar.arithmetic(a).annualHours),pressureScores:pr(a).scores,commercialOpportunityIds:["product","customerData","customerExperience","revenueChannels"].filter(k=>(k==="customerData"?["1","2"]:["0","1"]).includes(a[k]))};const evidence=[];for(const [key,id] of [["industry","industry"],["industryOther","industry_other"],["businessDescription","description"],["businessChallenge","challenge"],["teamSize","team_size"],["priority","priority"]])if(context[key]!==null)evidence.push({id:"context."+id,kind:"reported",value:context[key]});for(const l of [...labeledAnswers,growthBarrier])evidence.push({id:l.id,kind:"reported",value:l.optionLabel});evidence.push({id:"metric.annual_hours",kind:"deterministic",value:signals.annualHours});for(const s of signals.pressureScores)evidence.push({id:"score."+s.id,kind:"deterministic",value:s.score});return {intelligenceVersion:"0.1.2",questionnaireVersion:"1",assessmentVersion:"1",isSample:false,context,labeledAnswers,growthBarrier,signals,evidence};};
 const camp=read(sources.campaign),groups={};for(const f of camp.fixtures){groups[f.group]=(groups[f.group]||0)+f.generations;check("campaign",f.id,()=>{const expected=payload(f.answers);const actual=copy(f.payload);expected.evidence.sort((a,b)=>a.id.localeCompare(b.id));actual.evidence.sort((a,b)=>a.id.localeCompare(b.id));return eq(expected,actual)&&f.highHoursConfirmed===(+f.answers.hours>40);});}
 const omit=(a,keys)=>stable(Object.fromEntries(Object.entries(a).filter(([k])=>!keys.includes(k))));
 const group=g=>camp.fixtures.filter(f=>f.group===g);
 const variants=(g,keys)=>new Set(group(g).map(f=>JSON.stringify(omit(f.answers,keys)))).size;
 check("comparisonDesign","same-industry controls hold non-context answers fixed",()=>variants("same_industry",["businessDescription","businessChallenge"])===1);
 check("comparisonDesign","same-industry covers agriculture, automotive and construction",()=>new Set(group("same_industry").map(f=>f.answers.industry)).size===3);
 check("comparisonDesign","same-business challenge isolated",()=>variants("challenge",["businessChallenge"])===1);
 check("comparisonDesign","growth barrier isolated",()=>variants("barrier",["growthBarrier"])===1);
 const summary=Object.fromEntries(Object.entries(results).map(([k,a])=>[k,{passed:a.filter(x=>x.pass).length,total:a.length,failures:a.filter(x=>!x.pass)}]));
 return {environment:"Isolated V8 module-body execution; no production component, database, browser or provider",schemaExactText,schemaStructural,developer,historicalValues,campaignAllocation:groups,summary,results,productionControlsPassed:0,liveCalls:0};
}

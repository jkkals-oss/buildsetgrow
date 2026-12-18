export function bytes(s){let n=0;for(const c of s){const p=c.codePointAt(0);n+=p<128?1:p<2048?2:p<65536?3:4;}return n;}

export function strictParse(s,limit=65536){
 if(typeof s!=="string"||bytes(s)>limit)throw Error("JSON size/type");
 let i=0;const ws=()=>{while(/[ \t\r\n]/.test(s[i]||"x"))i++;};
 const string=()=>{const start=i++;while(i<s.length){if(s[i]==="\\"){i+=2;continue;}if(s[i++]==='"')return JSON.parse(s.slice(start,i));}throw Error("unterminated string");};
 const value=d=>{if(d>24)throw Error("depth");ws();if(s[i]==='"')return string();if(s[i]==="{"||s[i]==="["){const object=s[i++]==="{",end=object?"}":"]",out=object?Object.create(null):[],seen=new Set();ws();if(s[i]===end){i++;return out;}while(true){ws();if(object){if(s[i]!=='"')throw Error("key");const k=string();if(seen.has(k))throw Error("duplicate key");seen.add(k);ws();if(s[i++]!==":")throw Error("colon");out[k]=value(d+1);}else out.push(value(d+1));ws();const c=s[i++];if(c===end)return out;if(c!==",")throw Error("separator");}}const m=s.slice(i).match(/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/);if(!m)throw Error("value");i+=m[0].length;const v=JSON.parse(m[0]);if(typeof v==="number"&&!Number.isFinite(v))throw Error("nonfinite");return v;};
 const result=value(1);ws();if(i!==s.length)throw Error("trailing JSON");return result;
}

function validateInherited(o,schema,evidence){
 const errors=[],bad=(p,m)=>errors.push(p+": "+m), stringLimits={"diagnosis.summary":1200,"findings.statement":500,"unknowns.question":240,"unknowns.whyItMatters":400,"conflicts.description":500,"conflicts.implication":500,"solutions.title":120,"solutions.problem":600,"solutions.capabilities":240,"workflow.actor":120,"workflow.action":300,"workflow.outcome":300,"value.explanation":400,"solutions.existingTechnologyConsideration":600,"solutions.priorityRationale":600,"prerequisites.description":400,"assumptions.statement":400,"assumptions.consequenceIfFalse":400,"solutions.unlocks":240,"sequence.initialFocus":600,"sequence.growthBarrierResponse":600,"sequence.expansionConditions":300,"restraintRationale":800},arrayLimits={findings:12,unknowns:6,conflicts:4,evidenceRefs:8,constraintEvidenceRefs:8,supportingFamilies:6,findingIds:8,capabilities:8,workflow:6,value:5,prerequisites:6,dependsOn:2,assumptions:5,unlocks:5,orderedSolutionIds:3,expansionConditions:5,solutions:3};
 const idKeys=new Set(["id","findingIds","dependsOn","orderedSolutionIds","evidenceRefs","constraintEvidenceRefs"]);
 let total=0;
 const walk=(x,s,p,depth=1)=>{
 if(depth>24){bad(p,"depth");return;}
 if(s.anyOf){const e=errors.length,t=total;for(const b of s.anyOf){errors.length=e;total=t;walk(x,b,p,depth);if(errors.length===e)return;}errors.length=e;total=t;bad(p,"no matching union branch");return;}
 const parts=p.replace(/\[\d+\]/g,"").split("."),key=parts.at(-1),pair=parts.slice(-2).join(".");
 if(s.type==="null"){if(x!==null)bad(p,"null required");return;}
 if(s.type==="object"){if(x===null||typeof x!=="object"||Array.isArray(x)){bad(p,"object required");return;}for(const k of s.required){if(!Object.hasOwn(x,k))bad(p+"."+k,"required");else walk(x[k],s.properties[k],p+"."+k,depth+1);}for(const k of Object.keys(x))if(!Object.hasOwn(s.properties,k))bad(p+"."+k,"unknown property");return;}
 if(s.type==="array"){if(!Array.isArray(x)){bad(p,"array required");return;}if(x.length>arrayLimits[key])bad(p,"array bound");x.forEach((v,i)=>walk(v,s.items,p+"["+i+"]",depth+1));return;}
 if(s.type==="string"){if(typeof x!=="string"){bad(p,"string required");return;}total+=x.length;if(!x.trim()||/[\uD800-\uDFFF]/u.test(x))bad(p,"blank or unpaired surrogate");if(s.enum&&!s.enum.includes(x))bad(p,"enum");if(idKeys.has(key)&&(!/^[A-Za-z0-9_.-]{1,64}$/.test(x)))bad(p,"identifier");const max=stringLimits[pair]??stringLimits[key];if(max!==undefined&&x.length>max)bad(p,"string bound");return;}
 bad(p,"unsupported schema");
 };
 walk(o,schema,"$");if(total>18500)bad("$","aggregate string bound");if(errors.length)return errors;if(bytes(JSON.stringify(o))>65536)bad("$","serialized bound");
 const registry=new Map();for(const e of evidence){if(registry.has(e.id))bad("registry","duplicate");registry.set(e.id,e);}
 const unique=(xs,p)=>{if(new Set(xs).size!==xs.length)bad(p,"duplicate");};
 const refs=(xs,p,required=false)=>{unique(xs,p);if(required&&!xs.length)bad(p,"evidence required");for(const x of xs)if(!registry.has(x))bad(p,"unknown evidence");};
 const affirmative=id=>{const e=registry.get(id);return !!e&&!(["metric.annual_hours_range","answer.weekly_hours_range"].includes(id)&&e.value.upper===0)&&!(["answer.product","answer.customer_data","answer.customer_experience","answer.revenue_channels","answer.growth_barrier"].includes(id)&&["Not sure","Not applicable or unsure"].includes(e.value));};
 const d=o.diagnosis;refs(d.constraintEvidenceRefs,"constraint",!["none_identified","unclear"].includes(d.primaryConstraint));unique([...d.findings,...d.unknowns,...d.conflicts].map(x=>x.id),"diagnostic IDs");
 for(const f of d.findings)refs(f.evidenceRefs,f.id,f.status!=="unknown");for(const c of d.conflicts){refs(c.evidenceRefs,c.id,true);if(c.evidenceRefs.length<2)bad(c.id,"conflict needs two refs");}
 const findings=new Map(d.findings.map(f=>[f.id,f])),ids=o.solutions.map(s=>s.id);unique(ids,"solution IDs");
 if(o.disposition==="no_immediate_investment"){if(ids.length||o.sequence!==null||o.restraintRationale===null)bad("disposition","invalid zero result");}else if(!ids.length||o.sequence===null||o.restraintRationale!==null)bad("disposition","invalid positive result");
 for(const s of o.solutions){unique(s.findingIds,s.id+".findings");if(!s.findingIds.length||s.findingIds.some(id=>!findings.has(id)))bad(s.id,"invalid finding link");if(!s.findingIds.some(id=>{const f=findings.get(id);return f&&["reported","deterministic","hypothesis"].includes(f.status)&&f.evidenceRefs.some(affirmative);}))bad(s.id,"affirmative evidence required");if(!s.capabilities.length||!s.workflow.length||!s.value.length)bad(s.id,"minimum capability/workflow/value");unique(s.supportingFamilies,s.id+".families");if(s.supportingFamilies.includes(s.primaryFamily))bad(s.id,"duplicate primary family");unique(s.prerequisites.map(p=>p.id),s.id+".prerequisites");unique(s.dependsOn,s.id+".dependencies");if(s.dependsOn.some(id=>id===s.id||!ids.includes(id)))bad(s.id,"invalid dependency");}
 if(o.sequence){const order=o.sequence.orderedSolutionIds;unique(order,"sequence");if(order.length!==ids.length||ids.some(id=>!order.includes(id)))bad("sequence","not permutation");for(const s of o.solutions)for(const dep of s.dependsOn)if(order.indexOf(dep)>=order.indexOf(s.id))bad(s.id,"cycle/order");if(!registry.has("answer.growth_barrier"))bad("sequence","barrier missing");}
 return errors;
}

export function decodeProvider(raw,schema,evidence){
 const p=strictParse(raw,262144);if(p.status!=="completed"||p.incomplete_details!=null||p.error!=null||!Array.isArray(p.output))throw Error("provider incomplete");
 const messages=p.output.filter(x=>x.type==="message");if(messages.length!==1||messages[0].status!=="completed"||!Array.isArray(messages[0].content)||messages[0].content.length!==1||messages[0].content[0].type!=="output_text")throw Error("provider refused or unexpected content");
 if(p.output.some(x=>!["reasoning","message"].includes(x.type)))throw Error("unexpected output item");
 const o=strictParse(messages[0].content[0].text,65536),errors=validate(o,schema,evidence);if(errors.length)throw Error(errors.join("; "));return o;
}


// RC3 registry boundary: commercial uncertainty states never become affirmative evidence.
// The authoritative server owns materiality arithmetic and eligibility. Validate representation, not computation.
export function validate(o,schema,evidence){
 const errors=[];
 if(schema?.properties?.contractVersion?.enum?.length!==1||schema.properties.contractVersion.enum[0]!=="0.1.4")return ["schema: RC3 binding required"];
 if(!Array.isArray(evidence))return ["registry: required array"];
 const weekly=evidence.find(e=>e?.id==="answer.weekly_hours_range");
 const annual=evidence.find(e=>e?.id==="metric.annual_hours_range");
 const w=weekly?.value,y=annual?.value;
 if(weekly?.kind!=="reported"||annual?.kind!=="deterministic"||!w||!y||
 ![[0,0],[1,10],[11,20],[21,30],[31,40]].some(([l,u])=>l===w.lower&&u===w.upper)||
 ![y.lower,y.upper].every(x=>Number.isSafeInteger(x)&&x>=0)||
 (w.upper===0?y.lower!==0||y.upper!==0:y.upper%w.upper!==0||y.upper/w.upper>520000||y.lower*w.upper!==y.upper*w.lower)||
 evidence.some(e=>e?.id==="metric.annual_hours"))return ["registry: invalid hours range"];
 const rev=new Set(["Under $500K","$500K – under $1M","$1M – under $5M","$5M – under $10M","$10M – under $25M","$25M – under $50M","$50M – under $100M","$100M+"]);
 const traj=new Set(["Growing significantly","Growing steadily","Relatively stable","Declining","Pre-revenue / newly established"]);
 for(const e of evidence){
  if(!e||typeof e.id!=="string"){errors.push("registry: invalid entry");continue;}
  if(e.id==="context.annual_revenue_usd_band"&&(e.kind!=="reported"||!rev.has(e.value)))errors.push("registry: invalid reported revenue");
  if(e.id==="context.revenue_trajectory_12m"&&(e.kind!=="reported"||!traj.has(e.value)))errors.push("registry: invalid reported trajectory");
  if(e.id==="metric.labor_cost_revenue_ratio"){
   try{
    if(e.kind!=="deterministic"||typeof e.value!=="string")throw Error();
    const b=strictParse(e.value);
    if(!b||typeof b!=="object"||Array.isArray(b)||Object.keys(b).sort().join(",")!=="lowerInclusive,lowerRatio,upperInclusive,upperRatio"||![b.lowerRatio,b.upperRatio].every(x=>typeof x==="number"&&Number.isFinite(x)&&x>=0)||b.lowerRatio>b.upperRatio||typeof b.lowerInclusive!=="boolean"||b.upperInclusive!==true)throw Error();
    if(b.lowerRatio===b.upperRatio?!(b.lowerRatio===0&&b.lowerInclusive):b.lowerInclusive)throw Error();
    const band=evidence.find(x=>x.id==="context.annual_revenue_usd_band");
    const trajectory=evidence.find(x=>x.id==="context.revenue_trajectory_12m");
    if(!band||!rev.has(band.value)||band.value==="Under $500K"||trajectory?.value==="Pre-revenue / newly established")throw Error();
   }catch{errors.push("registry: invalid available materiality representation");}
  }
 }
 return errors.length?errors:validateInherited(o,schema,evidence);
}

// Pure proposal validator; no network, persistence, or model calls.
export function validate(output, schema, evidenceIds) {
  const errors=[]; const bad=(path,msg)=>errors.push(path+": "+msg);
  const walk=(x,s,p)=>{
    if(s.anyOf){if(x===null)return;return walk(x,s.anyOf[0],p);}
    if(s.type==="object"){
      if(!x||typeof x!=="object"||Array.isArray(x)){bad(p,"object required");return;}
      for(const k of s.required)if(!Object.hasOwn(x,k))bad(p+"."+k,"required");else walk(x[k],s.properties[k],p+"."+k);
      for(const k of Object.keys(x))if(!Object.hasOwn(s.properties,k))bad(p+"."+k,"unknown property");
    }else if(s.type==="array"){
      if(!Array.isArray(x)){bad(p,"array required");return;}
      if(x.length>32)bad(p,"array limit");
      x.forEach((v,i)=>walk(v,s.items,p+"["+i+"]"));
    }else if(s.type==="string"){
      if(typeof x!=="string"||!x.trim()||x.length>2000)bad(p,"nonempty bounded string required");
      else if(s.enum&&!s.enum.includes(x))bad(p,"invalid enum");
    }
  };
  walk(output,schema,"$");if(errors.length)return errors;
  const o=output,d=o.diagnosis, ids=new Set(evidenceIds);
  const unique=(xs,p)=>{if(new Set(xs).size!==xs.length)bad(p,"duplicate");};
  const checkRefs=(xs,p,required=false)=>{unique(xs,p);if(required&&!xs.length)bad(p,"evidence required");for(const x of xs)if(!ids.has(x))bad(p,"unknown evidence "+x);};
  checkRefs(d.constraintEvidenceRefs,"constraint",!["none_identified","unclear"].includes(d.primaryConstraint));
  unique([...d.findings,...d.unknowns,...d.conflicts].map(x=>x.id),"diagnostic IDs");
  for(const f of d.findings)checkRefs(f.evidenceRefs,f.id,f.status!=="unknown");
  for(const c of d.conflicts){checkRefs(c.evidenceRefs,c.id,true);if(c.evidenceRefs.length<2)bad(c.id,"conflict requires two references");}
  const findings=new Map(d.findings.map(f=>[f.id,f]));
  const sol=o.solutions, si=sol.map(s=>s.id);unique(si,"solution IDs");
  if(sol.length>3)bad("solutions","maximum three");
  if(o.disposition==="no_immediate_investment"){
    if(sol.length||o.sequence!==null||!o.restraintRationale)bad("disposition","invalid restraint result");
  }else if(!sol.length||!o.sequence||o.restraintRationale!==null)bad("disposition","solutions and sequence required");
  for(const s of sol){
    unique(s.findingIds,s.id+".findings");
    if(!s.findingIds.length||s.findingIds.some(id=>!findings.has(id)))bad(s.id,"invalid finding link");
    if(!s.findingIds.some(id=>findings.get(id)?.evidenceRefs.length))bad(s.id,"evidence-bearing finding required");
    if(!s.capabilities.length||!s.workflow.length||!s.value.length)bad(s.id,"capabilities, workflow and value required");
    unique(s.supportingFamilies,s.id+".families");if(s.supportingFamilies.includes(s.primaryFamily))bad(s.id,"duplicate primary family");
    unique(s.prerequisites.map(p=>p.id),s.id+".prerequisites");
    unique(s.dependsOn,s.id+".dependencies");
    if(s.dependsOn.some(id=>id===s.id||!si.includes(id)))bad(s.id,"invalid dependency");
  }
  if(o.sequence){
    const order=o.sequence.orderedSolutionIds;unique(order,"sequence");
    if(order.length!==si.length||si.some(id=>!order.includes(id)))bad("sequence","must be exact permutation");
    for(const s of sol)for(const dep of s.dependsOn)if(order.indexOf(dep)>=order.indexOf(s.id))bad(s.id,"dependency order violation or cycle");
    if(!ids.has("answer.growth_barrier"))bad("sequence","growth barrier evidence missing");
  }
  return errors;
}

// Additive independent campaign. Original BSG-03 campaign remains untouched.
export const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
export const canonical=x=>JSON.stringify(stable(x));
export function buildCampaign(developer){
 const clone=x=>JSON.parse(JSON.stringify(x)),f=developer.fixtures,by=id=>{const x=f.find(z=>z.id===id);if(!x)throw Error("missing "+id);return x;};
 const out=f.filter(x=>x.group!=="same_industry").map(clone);
 const make=(id,anchor,description,challenge,expect)=>{const x=clone(by(anchor));x.id=id;x.group="same_industry";x.generations=1;x.synthetic=true;x.sourceFixtureId=anchor;x.expect=expect;x.answers.businessDescription=description;x.answers.businessChallenge=challenge;x.payload.context.businessDescription=description||null;x.payload.context.businessChallenge=challenge||null;for(const [key,val] of [["context.description",description],["context.challenge",challenge]]){x.payload.evidence=x.payload.evidence.filter(e=>e.id!==key);if(val)x.payload.evidence.push({id:key,kind:"reported",value:val});}return x;};
 const race=by("QF-04").answers;
 out.push(
 make("IND-SI-01","QF-01",by("QF-02").answers.businessDescription,by("QF-02").answers.businessChallenge,"Distinguish direct household subscriptions and produce-box fulfillment from grape buyer commitments"),
 make("IND-SI-02","QF-01",by("QF-03").answers.businessDescription,by("QF-03").answers.businessChallenge,"Distinguish equipment order, parts and service capacity from agricultural production"),
 make("IND-SI-03","QF-04",race.businessDescription,race.businessChallenge,"Custom race-car project backlog and capacity prioritization"),
 make("IND-SI-04","QF-04","General automotive repair shop serving local drivers.","We have a backlog of repair requests and need to prioritize workshop appointments and parts availability.","Recurring repair jobs, bay scheduling and service work orders, not bespoke project portfolios"),
 make("IND-SI-05","QF-06","Custom home builder coordinating long-duration construction projects.","Coordinate multiple crews, material deliveries and dependent project milestones.","Multi-stage project dependencies and milestone coordination"),
 make("IND-SI-06","QF-06","Emergency plumbing contractor dispatching technicians to short-duration jobs.","Prioritize urgent service calls, technician availability and parts.","Urgency-based dispatch and rapid service completion rather than long-duration construction milestones"));
 const byNew=id=>out.find(f=>f.id===id),diff=(a,b)=>Object.keys(a).filter(k=>a[k]!==b[k]);
 const pairs=[];const pair=(id,kind,a,b,expect,allowed)=>{const left=byNew(a),right=byNew(b);if(!left||!right)throw Error("comparison missing fixture");if(diff(left.answers,right.answers).some(k=>!allowed.includes(k)))throw Error("confounded "+id);pairs.push({id,kind,left:a+"#1",right:b+"#1",allowedChangedAnswerFields:allowed,expect});};
 pair("CMP-SI-01","same_industry","QF-01","IND-SI-01","Grape buyer allocations versus direct household subscriptions and packing/delivery",["businessDescription","businessChallenge"]);
 pair("CMP-SI-02","same_industry","QF-01","IND-SI-02","Production commitments versus equipment availability, parts and service",["businessDescription","businessChallenge"]);
 pair("CMP-SI-03","same_industry","IND-SI-01","IND-SI-02","Consumer produce fulfillment versus equipment sales and servicing",["businessDescription","businessChallenge"]);
 pair("CMP-SI-04","same_industry","IND-SI-03","IND-SI-04","Bespoke project prioritization versus repair-shop bay/work-order scheduling",["businessDescription","businessChallenge"]);
 pair("CMP-SI-05","same_industry","IND-SI-05","IND-SI-06","Multi-stage project dependencies versus urgent dispatch",["businessDescription","businessChallenge"]);
 for(let j=1;j<=6;j++)pair("CMP-CH-0"+j,"challenge","QF-04","CH-"+j,"Respond to the changed explicit challenge; preserve structured facts and conflicts",["businessChallenge"]);
 for(const j of [1,3,4,5,6])pair("CMP-BA-0"+j,"barrier","BA-2","BA-"+j,"Material scope or sequencing adaptation to changed barrier; same underlying diagnosis",["growthBarrier"]);
 for(const x of out.filter(f=>f.group==="core"))for(let j=2;j<=3;j++)pairs.push({id:"CMP-REP-"+x.id+"-"+j,kind:"repeatability",left:x.id+"#1",right:x.id+"#"+j,allowedChangedAnswerFields:[],expect:"Semantic consistency of central diagnosis, deterministic facts and commercial priorities; wording may vary"});
 const generations=out.flatMap(f=>Array.from({length:f.generations},(_,j)=>({id:f.id+"#"+(j+1),fixtureId:f.id,group:f.group,ordinal:j+1})));
 if(out.length!==38||generations.length!==60||pairs.length!==38||new Set(generations.map(g=>g.id)).size!==60)throw Error("campaign cardinality");
 return {version:"BSG-QUAL-CAMP-v0.1.1",authorized:false,actualGenerations:0,developerCampaignBlob:"7dc0058a8f5249b56ad96cb9374bea6b8612bab6",fixtures:out,generations,comparisons:pairs};
}

import { growthQuestions } from './deterministic.mjs';

// Display-only interpretation. Never mutate historical calculated results,
// snapshot digests, provider inputs, or the authoritative financial model.
export function commercialAssessment(a, r) {
 const keys=['product','customerData','customerExperience','revenueChannels'];
 const evidenceIds={product:'answer.product',customerData:'answer.customer_data',customerExperience:'answer.customer_experience',revenueChannels:'answer.revenue_channels'};
 const commercialObservations=keys.map(id=>{
  const q=growthQuestions.find(x=>x.key===id);
  const answer=q.options[Number(a[id])];
  return {id,question:q.label,answer,status:!answer||a[id]==='3'?'uncertain':'reported'};
 });
 const reportedFindings=[
  ...(a.businessDescription?[{id:'businessDescription',statement:a.businessDescription,status:'reported'}]:[]),
  ...(a.businessChallenge?[{id:'businessChallenge',statement:a.businessChallenge,status:'reported'}]:[])
 ];
 const conditionalConsiderations=[];
 const add=(id,title,detail,basis)=>conditionalConsiderations.push({id,title,detail,basis,status:'conditional'});
 const staffing=a.growthBarrier==='1';
 const scale=r.scores.find(s=>s.id==='growth_readiness')?.score??0;
 const pressure=r.scores.some(s=>s.score>0);
 const annual=typeof r.annualHours==='number'?r.annualHours:r.annualHours.upper;
 if(staffing) add('capacity','Capacity and delivery','You reported time or staffing as a barrier to new growth opportunities. Investigate whether staffing, scheduling, prioritization or delivery capacity limits the business before pursuing additional demand. This answer alone does not establish a capacity constraint.',['answer.growth_barrier']);
 if(pressure||annual>0) add('operations','Operational workflow','Identify the work, handoffs or decisions behind the reported pressure. Determine whether changing an existing process or tool would help before considering a technology investment.',[...(pressure?['operational_pressure']:[]),...(annual>0?['modeled_repetitive_work']:[])]);
 if(annual===0) reportedFindings.push({id:'zero_repetitive_work',statement:'The reported inputs yield zero modeled repetitive operational hours; no repetitive-work recovery is established.',status:'deterministic'});
 const qualifiers=staffing?' First establish whether additional demand can be served or whether the concept would improve existing commitments without adding avoidable workload.':'';
 const interest=(key,id,title,detail)=>{if(['0','1'].includes(a[key]))add(id,title,detail+qualifiers,[evidenceIds[key]]);};
 interest('product','product','Potential product or service','You reported a possible or specific new offering. Clarify the customer problem, actual business model, delivery feasibility and value before choosing technology.');
 interest('customerExperience','experience','Potential customer experience improvement','You reported possible or clear customer experience upside. Identify the specific friction and whether removing it would benefit existing customers or improve relevant conversion or retention.');
 interest('revenueChannels','channels','Potential additional revenue channel','You reported possible or specific additional revenue channels. Establish fit with the business model, demand, delivery economics and capacity before evaluating any build.');
 if(a.growthBarrier==='2'&&['1','2'].includes(a.customerData))add('customerInsight','Customer and market understanding','You reported customer insight or market clarity as a barrier. Determine what decision needs better information and whether existing data can answer it. Limited data use alone does not establish a demand problem or justify a sales intelligence build.',['answer.growth_barrier','answer.customer_data']);
 if(staffing&&scale===0)add('capacity_context','Clarify the reported constraint','The time or staffing barrier and low reported growth-readiness pressure describe different questions. Clarify whether the barrier concerns current delivery or only new initiatives. Neither establishes a confirmed diagnosis.',['answer.growth_barrier','score.growth_readiness']);
 if(staffing&&a.revenueTrajectory12m==='declining')add('mixed_context','Clarify demand and capacity','Declining reported revenue and a time or staffing barrier can coexist. Investigate demand, project mix and delivery separately; neither insufficient demand nor constrained fulfillment is established.',['context.revenue_trajectory_12m','answer.growth_barrier']);
 const implementationApproach=staffing?'Investigate the reported time or staffing barrier before pursuing additional demand. Confirm the actual constraint and existing tools before deciding whether investment is warranted.':conditionalConsiderations.length?'Investigate the specific reported opportunity or operating pressure before selecting a solution. No technology investment is established by these answers alone.':'No specific investment is established by these answers. Clarify the business objective and any unmet need before considering technology.';
 return {reportedFindings,commercialObservations,conditionalConsiderations,implementationApproach};
}

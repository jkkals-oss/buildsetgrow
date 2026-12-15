import {questions,growthQuestions} from './deterministic.mjs';
const ids={customerData:'customer_data',customerExperience:'customer_experience',revenueChannels:'revenue_channels',growthBarrier:'growth_barrier'};
export function intelligenceInput(prepared){
 const a=prepared.request.answers,r=prepared.results;
 const context={industry:a.industry,industryOther:a.industryOther||null,businessDescription:a.businessDescription||null,businessChallenge:a.businessChallenge||null,teamSize:a.size,priority:a.priority};
 const labels=[...questions,...growthQuestions].map(q=>({id:'answer.'+(ids[q.key]||q.key),label:q.label,optionIndex:Number(a[q.key]),optionLabel:q.options[Number(a[q.key])]}));
 const {id,optionIndex,optionLabel}=labels.pop();
 const growthBarrier={id,optionIndex,optionLabel};
 const evidence=[];
 const add=(id,kind,value)=>{if(value!==null)evidence.push({id,kind,value})};
 for(const [id,value] of Object.entries({'context.industry':context.industry,'context.industry_other':context.industryOther,'context.description':context.businessDescription,'context.challenge':context.businessChallenge,'context.team_size':context.teamSize,'context.priority':context.priority}))add(id,'reported',value);
 for(const q of [...labels,growthBarrier])add(q.id,'reported',q.optionLabel);
 add('metric.annual_hours','deterministic',r.annualHours);
 for(const s of r.scores)add('score.'+s.id,'deterministic',s.score);
 return {intelligenceVersion:'0.1.2',questionnaireVersion:'1',assessmentVersion:'1',isSample:false,context,labeledAnswers:labels,growthBarrier,signals:{annualHours:r.annualHours,pressureScores:r.scores.map(({id,score})=>({id,score})),commercialOpportunityIds:r.growthOpportunities.map(q=>q.id)},evidence};
}

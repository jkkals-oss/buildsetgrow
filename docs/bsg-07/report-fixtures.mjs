// Synthetic presentation fixtures ONLY. Labels are illustrative, not normative report-state identifiers.
const base={title:'Your business growth assessment',sections:[{heading:'Financial findings',paragraphs:['Annual repetitive operational hours: 1,920 hours.','Modeled annual labor-cost equivalent: $67,200. This is not realized savings or actual financial loss.']},{heading:'Operational pressure',paragraphs:['Owner dependency: 83/100. System friction: 83/100. Growth readiness: 83/100.']}]};
export const reportFixtures=[
 {...base,stateLabel:'Fictional sample',stateNotice:'Synthetic example. No assessment was submitted.',sections:[...base.sections,{heading:'Illustrative next steps',paragraphs:['Review recurring operational tasks.']}]},
 {...base,stateLabel:'Local deterministic assessment',stateNotice:'Calculated locally; no personalized analysis requested.',sections:[...base.sections,{heading:'Industry-based guidance',paragraphs:['Explore a connected operations workflow.']}]},
 {...base,stateLabel:'Personalization unavailable',stateNotice:'Deterministic findings remain available. Personalized analysis is unavailable.',sections:[...base.sections,{heading:'Industry-based fallback',paragraphs:['Review scheduling and approval handoffs.']}]},
 {...base,stateLabel:'Personalized assessment',stateNotice:'Synthetic example of completed personalization; no live model invocation.',sections:[...base.sections,{heading:'Implementation sequence',paragraphs:['Start with a shared operating record.','Confirm dependencies before expansion.']}]}
];

// Frontend presentation and conservative submission gate only.
// Server eligibility and deterministic recommendation selection remain upstream-owned.
export const descriptionQuestion='What does your business do, and who are your customers?';
export const descriptionPlaceholder='We manufacture custom race cars for professional racing teams and private collectors.';
export const descriptionHelp='Optional for your calculated assessment. A business description is needed for personalized AI recommendations. Do not include confidential or identifying information.';
export const missingDescriptionNotice='Your financial and operational findings are ready. Personalized AI recommendations were not requested because you did not provide a business description. You can edit your answers to add one.';
export const explorationHeading='Possible areas to explore';
export const explorationNotice='These are general industry-based concepts, not tailored recommendations. Whether they are relevant depends on your business model, customer relationships, operational constraints and existing systems. A missing technology capability alone does not establish a business need.';
export const observationHeading='Reported commercial observations';
export const observationNotice='These are your reported answers, not verified opportunities or evidence that an investment is needed.';
export const approachHeading='If an area is relevant';
export const approachNotice='Confirm the business need and fit with your existing systems before committing to an investment.';
export function hasBusinessDescription(answers){return typeof answers?.businessDescription==='string'&&answers.businessDescription.trim().length>0}
export function useLocalAssessment(answers,{fictional=false,localOnly=false,transportAvailable=false}={}){return fictional||localOnly||!transportAvailable||!hasBusinessDescription(answers)}
// Display raw questionnaire choices, not inferred commercial opportunity titles.
export function commercialObservations(answers,questions){return questions.filter(q=>q.key!=='growthBarrier').flatMap(q=>{const option=q.options[Number(answers[q.key])];return answers[q.key]!==''&&answers[q.key]!==undefined&&typeof option==='string'?[q.label+' — '+option]:[]})}
// Do not promote legacy prescriptive details/reasons or implementation advice before the accepted upstream contract is available.
export function explorationTitles(concepts){return concepts.map(s=>s.title)}

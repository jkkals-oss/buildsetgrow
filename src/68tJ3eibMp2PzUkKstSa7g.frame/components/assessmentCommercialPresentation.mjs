// Frontend presentation and conservative submission gate only.
// Server eligibility and deterministic recommendation selection remain upstream-owned.
export const descriptionQuestion='What does your business do, and who are your customers?';
export const descriptionPlaceholder='We manufacture custom race cars for professional racing teams and private collectors.';
export const descriptionHelp='Optional for your calculated assessment. A business description is needed for personalized AI recommendations. Do not include confidential or identifying information.';
export const missingDescriptionNotice='Your financial and operational findings are ready. Personalized AI recommendations were not requested because you did not provide a business description. You can edit your answers to add one.';
export const explorationHeading='Areas worth investigating';
export const explorationNotice='These are conditional areas to investigate, not tailored recommendations. Whether they are relevant depends on your business model, customer relationships, operational constraints and existing systems. A missing technology capability alone does not establish a business need.';
export const observationHeading='Reported commercial observations';
export const observationNotice='These are your reported answers, not verified opportunities or evidence that an investment is needed.';
export const approachHeading='Conditional next steps';
export const approachNotice='Confirm the business need and fit with your existing systems before committing to an investment.';
import {personalizationEligible} from '../../../shared/assessment/v1/ranges.mjs';
export function useLocalAssessment(answers,{fictional=false,localOnly=false,transportAvailable=false}={}){return fictional||localOnly||!transportAvailable||!personalizationEligible(answers)}
// Format authoritative display fields only; raw narrative remains excluded from export by default.
// The shared projection includes reported narrative, but historical privacy rules prohibit automatic raw narrative export.
export function reportedFindingText(diagnostics,{exporting=false}={}){return diagnostics.reportedFindings.filter(f=>!exporting||!['businessDescription','businessChallenge'].includes(f.id)).map(f=>f.statement)}
export function observationText(diagnostics){return diagnostics.commercialObservations.map(o=>o.question+' — '+(o.answer??'Not answered')+(o.status==='uncertain'?' (uncertain)':''))}
export function considerationText(diagnostics){return diagnostics.conditionalConsiderations.map(c=>({title:c.title,detail:c.detail}))}

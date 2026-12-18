import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fixture,reply} from '../final/fixture.mjs';
import {calculate,personalizationEligible} from '../../../shared/assessment/v1/ranges.mjs';
import {descriptionQuestion,descriptionPlaceholder,descriptionHelp,useLocalAssessment,observationText,considerationText,explorationNotice,observationNotice,missingDescriptionNotice,observationHeading,explorationHeading} from '../../../src/68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentCommercialPresentation.mjs';
import {createCoordinator,classify} from '../../../src/68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentLifecycle.mjs';
import {makeReportPresentation,currentReportProjection} from '../../../src/68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentReportPresentation.mjs';
import {buildAssessmentPdf} from '../../../src/68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentPdf.mjs';
import {prepare} from '../../../shared/assessment/v1/ranges.mjs';
const checks=[];const check=(name,v)=>{assert.ok(v,name);checks.push(name)};
check('exact question',descriptionQuestion==='What does your business do, and who are your customers?');
check('exact placeholder',descriptionPlaceholder==='We manufacture custom race cars for professional racing teams and private collectors.');
check('optional and privacy guidance',/Optional.*needed.*Do not include confidential or identifying/.test(descriptionHelp));
for(const [name,a,opt,expected] of [
 ['empty',{businessDescription:''},{transportAvailable:true},true],
 ['whitespace',{businessDescription:' \t\n '},{transportAvailable:true},true],
 ['challenge only',{businessChallenge:'Improve scheduling'},{transportAvailable:true},true],
 ['description only',{businessDescription:'Build cars'},{transportAvailable:true},false],
 ['sample',{businessDescription:'Build cars'},{transportAvailable:true,fictional:true},true],
 ['local choice',{businessDescription:'Build cars'},{transportAvailable:true,localOnly:true},true],
 ['no transport',{businessDescription:'Build cars'},{},true]
])check(name,useLocalAssessment(a,opt)===expected);
let calls=0,states=[];
const c=createCoordinator({transport:()=>{calls++;throw Error('unexpected transport')},notify:x=>states.push(x),makeCapability:()=>{throw Error('unexpected capability')},schedule:()=>{throw Error('unexpected timer')}});
for(const a of [{businessDescription:''},{businessDescription:'  '},{businessChallenge:'A challenge'}]){
 c.reset();c.submit(a,false,false);c.recover();
 check('coordinator no submit or recover '+JSON.stringify(a),calls===0&&states.at(-1).intelligence==='not_requested'&&states.at(-1).persistence==='not_stored');
}
check('shared eligibility',!personalizationEligible({})&&!personalizationEligible({businessDescription:' \u00a0 '})&&personalizationEligible({businessDescription:'Build cars'}));
check('conditional copy',explorationNotice.includes('does not establish a business need'));
const source=name=>readFileSync(new URL('../../../src/68tJ3eibMp2PzUkKstSa7g.frame/components/'+name,import.meta.url),'utf8');
check('website and PDF shared projection',source('AssessmentPage.tsx').includes('currentReportProjection(')&&source('assessmentReportPresentation.mjs').includes('currentReportProjection(')&&!source('AssessmentIntelligence.tsx').includes('results.solutions'));
const answers={...fixture.answers,industry:'Automotive & repair',businessDescription:'',businessChallenge:'',growthBarrier:'1',revenueTrajectory12m:'growing_significantly',product:'2',customerData:'2',customerExperience:'2',revenueChannels:'2'};
const results=calculate(answers);
const projection=currentReportProjection({answers,results});
check('capacity first',projection.diagnostics.conditionalConsiderations[0].id==='capacity');
check('no unsupported commercial investment',!projection.diagnostics.conditionalConsiderations.some(c=>['customerInsight','product','experience','channels'].includes(c.id))&&projection.recommendations.length===0);
check('observations match authoritative projection',observationText(projection.diagnostics).length===4);
const diagnostic=makeReportPresentation({answers,results});
check('conditional details match shared projection',considerationText(projection.diagnostics).every(c=>diagnostic.sections.some(s=>s.heading===explorationHeading&&s.paragraphs.includes(c.detail))));
check('conditional approach matches',diagnostic.sections.some(s=>s.paragraphs.includes(projection.diagnostics.implementationApproach)));
check('PDF omission explanation',diagnostic.stateNotice.includes(missingDescriptionNotice));
check('PDF reported and conditional sections',diagnostic.sections.some(s=>s.heading===observationHeading&&s.paragraphs.includes(observationNotice))&&diagnostic.sections.some(s=>s.heading===explorationHeading&&s.paragraphs.includes(explorationNotice)));
check('PDF legacy prescriptive detail absent',results.solutions.every(s=>!diagnostic.sections.some(t=>t.paragraphs.includes(s.detail)||t.paragraphs.includes(s.reason))));
check('range unchanged',results.annualHours.lower===6448&&results.annualHours.upper===8320&&results.annualLaborCostUsd.lower===257920&&results.annualLaborCostUsd.upper===332800);
const pdf=buildAssessmentPdf(diagnostic),pdfText=new TextDecoder().decode(pdf);
check('PDF byte structure',pdfText.startsWith('%PDF-1.4')&&pdfText.endsWith('%%EOF\n'));
check('PDF conditional headings and figures',pdfText.includes(observationHeading)&&pdfText.includes(explorationHeading)&&pdfText.includes('$257,920')&&pdfText.includes('$332,800'));
const connected={...fixture,answers:{...answers,businessDescription:'We manufacture custom race cars for professional racing teams and private collectors.'}};
const prepared=await prepare(connected),response=await reply(connected);
check('valid personalized response',classify({status:200,body:response},prepared).intelligence==='complete');
const personal=makeReportPresentation({answers:prepared.request.answers,results:prepared.results,view:{intelligence:'complete'},context:{prepared,response}});
check('personalized hierarchy preserved',personal.sections[0].heading==='Executive summary'&&personal.sections.some(s=>s.heading==='No immediate investment recommended')&&!personal.sections.some(s=>s.heading===explorationHeading));
check('stale response denied',classify({status:200,body:{...response,snapshotDigest:'0'.repeat(64)}},prepared).intelligence==='rejected');
console.log(JSON.stringify({checks,count:checks.length}));

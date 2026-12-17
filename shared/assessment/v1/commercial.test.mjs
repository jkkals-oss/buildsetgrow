import assert from 'node:assert/strict';
import {commercialAssessment} from './commercial.mjs';
import {calculate,prepare,intelligenceInput} from './ranges.mjs';
import {reportProjection} from './report.mjs';
import {fixture,reply} from '../../../docs/rc3/final/fixture.mjs';

const make=(changes)=>({...fixture,answers:{...fixture.answers,industry:'Automotive & repair',businessDescription:'We build custom race cars.',businessChallenge:'Prioritize a backlog of build requests.',revenueTrajectory12m:'growing_significantly',growthBarrier:'1',product:'2',customerData:'2',customerExperience:'2',revenueChannels:'2',...changes}});
const scenarios=[
 ['automotive',{}, x=>x.conditionalConsiderations[0].id==='capacity'&&!x.conditionalConsiderations.some(c=>['customerInsight','product','experience','channels'].includes(c.id))],
 ['limited data without demand evidence',{growthBarrier:'4'},x=>!x.conditionalConsiderations.some(c=>c.id==='customerInsight')],
 ['explicit expansion',{growthBarrier:'4',product:'0',customerExperience:'0',revenueChannels:'0'},x=>['product','experience','channels'].every(id=>x.conditionalConsiderations.some(c=>c.id===id))],
 ['insufficient information',{businessDescription:'',businessChallenge:'',owner:'0',decisions:'0',systems:'0',visibility:'0',growth:'0',process:'0',hours:'none',product:'3',customerData:'3',customerExperience:'3',revenueChannels:'3',growthBarrier:'5'},x=>x.conditionalConsiderations.length===0&&x.commercialObservations.every(c=>c.status==='uncertain')],
 ['zero repetitive work',{hours:'none'},x=>x.reportedFindings.some(f=>f.id==='zero_repetitive_work')],
 ['conflicting signals',{revenueTrajectory12m:'declining',growth:'0',process:'0'},x=>x.conditionalConsiderations.some(c=>c.id==='mixed_context')&&x.conditionalConsiderations.some(c=>c.id==='capacity_context')]
];
for(const [name,changes,test] of scenarios){
 const p=await prepare(make(changes)), before=JSON.stringify(p.results), input=JSON.stringify(intelligenceInput(p));
 const x=reportProjection({prepared:p});
 assert(test(x.diagnostics),name);
 assert.deepEqual(x.recommendations,[],name);
 assert.equal(x.diagnostics.commercialObservations.length,4);
 for(const k of ['weeklyTeamHours','annualHours','hourlyRateUsd','annualLaborCostUsd','hypotheticalScenario'])assert.deepEqual(x.diagnostics[k],p.results[k],name+' '+k);
 assert.equal(JSON.stringify(p.results),before);
 assert.equal(JSON.stringify(intelligenceInput(p)),input);
 console.log('PASS '+name);
}
const p=await prepare(make({product:'0'})),response=await reply(make({product:'0'}));
const personal=reportProjection({prepared:p,response});
assert.equal(personal.state,'personalized');
assert.deepEqual(personal.recommendations,[]);
assert.deepEqual(personal.diagnostics.conditionalConsiderations,[]);
assert.equal(personal.diagnostics.implementationApproach,null);
assert.equal(personal.restraintRationale,response.intelligence.restraintRationale);
console.log('PASS personalized zero-solution precedence');

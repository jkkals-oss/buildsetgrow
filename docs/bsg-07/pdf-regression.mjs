import assert from 'node:assert/strict';
import {buildAssessmentPdf,downloadAssessmentPdf} from '../../src/68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentPdf.mjs';
import {reportFixtures} from './report-fixtures.mjs';
const checks=[];const check=(name,ok)=>{assert.ok(ok,name);checks.push(name)};
const decode=x=>new TextDecoder().decode(x);
for(const fixture of reportFixtures){const bytes=buildAssessmentPdf(fixture),s=decode(bytes);check(fixture.stateLabel,s.startsWith('%PDF-1.4')&&s.includes(fixture.stateLabel)&&s.endsWith('%%EOF\n'));const xref=Number(s.match(/startxref\n(\d+)/)[1]);check('xref '+fixture.stateLabel,s.slice(xref,xref+4)==='xref')}
const long={...reportFixtures[3],sections:[{heading:'Long content',paragraphs:['W'.repeat(9000)+' (literal) \\ text — café 界']}]};
const s=decode(buildAssessmentPdf(long));check('pagination',Number(s.match(/\/Count (\d+)/)[1])>1);check('literal escaping',s.includes('\\050literal\\051'));check('unicode fallback',s.includes('[U+754C]'));
let denied=false;try{buildAssessmentPdf({...reportFixtures[0],idempotencyKey:'secret'})}catch{denied=true}check('extra internal field rejected',denied);
let clicked=0,revoked=0,removed=0;
const fake={URL:{createObjectURL:b=>{assert.equal(b.type,'application/pdf');return 'blob:fixture'},revokeObjectURL:()=>revoked++},document:{createElement:()=>({click:()=>clicked++,remove:()=>removed++}),body:{append:()=>{}}},setTimeout:f=>f()};
downloadAssessmentPdf(reportFixtures[0],fake);check('local blob download',clicked===1&&revoked===1&&removed===1);
console.log(JSON.stringify({checks}));

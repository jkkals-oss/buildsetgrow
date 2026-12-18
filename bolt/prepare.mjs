import {readFileSync as read, writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {prepare,intelligenceInput} from '../shared/assessment/v1/rc3.mjs'
const hash = s => createHash('sha256').update(s).digest('hex')
const base='qualification/bsg-07/iq06-executable/'
const original=read(base+'first-request.json')
assert.equal(hash(original),'015a360b692ceee8db1e70fafec64d04e2eb4d4a00e0f29938c4532a4c3e33e5')
const campaign=read(base+'normalized-campaign.json')
const fixture=JSON.parse(campaign).fixtures.find(f=>f.id==='QF-01')
assert.equal(fixture.synthetic,true)
const assessment={contractVersion:'0.1.3',assessmentVersion:'1',intent:'submit',
 idempotencyKey:createHash('sha256').update('BSG-RC3-BOLT-01#1').digest('base64url'),
 isSample:false,highHoursConfirmed:fixture.highHoursConfirmed===true,answers:fixture.answers}
const prepared=await prepare(assessment)
const req=JSON.parse(original)
const dir='shared/intelligence/v0.1.3/'
assert.equal(req.input,JSON.stringify(intelligenceInput(prepared)))
assert.deepEqual(JSON.parse(req.input),fixture.payload)
assert.deepEqual(req.text.format.schema,JSON.parse(read(dir+'output.schema.json')))
assert.equal(req.instructions,read(dir+'prompt.md','utf8'))
const prompt=read('bolt/prompt.md','utf8')
assert(prompt.startsWith(req.instructions) && prompt.length>req.instructions.length)
const body=JSON.stringify({...req,instructions:prompt})
const manifest={assignment:'BSG-RC3-BOLT-01#1',base:'274e701b6cf73b5e51e881a5ec1c36200e286d73',
 historicalRequest:hash(original),historicalCampaign:hash(campaign),fixture:fixture.id,
 prompt:hash(prompt),request:hash(body),schema:hash(read(dir+'output.schema.json')),
 validator:hash(read(dir+'validate.mjs')),snapshot:prepared.snapshotDigest,assessment:hash(JSON.stringify(assessment))}
for(const [name,data] of Object.entries({'request.json':body,'assessment.json':JSON.stringify(assessment),'identity.json':JSON.stringify(manifest,null,2)+'\n'})){
 const path='bolt/'+name
 if(process.argv[2]==='--write')write(path,data)
 else assert.equal(read(path,'utf8'),data,path)
}

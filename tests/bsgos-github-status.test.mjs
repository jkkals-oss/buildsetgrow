import test from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync, verify } from 'node:crypto'
import { makeHandler, appJwt } from '../supabase/functions/bsgos-github-status/handler.mjs'

const {privateKey, publicKey} = generateKeyPairSync('rsa', {modulusLength: 2048})
const pem = privateKey.export({type:'pkcs1',format:'pem'})
const values = {
  BSG_GITHUB_APP_ID:'123', BSG_GITHUB_INSTALLATION_ID:'456', BSG_GITHUB_PRIVATE_KEY:pem,
  SUPABASE_URL:'https://auth.example', SUPABASE_ANON_KEY:'synthetic-public-key'
}
const authorized = {email:'jasleen@buildsetgrow.com',email_confirmed_at:'2026-01-01',app_metadata:{bsgos_access:true}}
const token = 'synthetic-installation-secret'
const req = (headers = {}, method = 'POST') => new Request('https://service.example/status', {method,headers:{authorization:'Bearer a.b.c',origin:'https://buildsetgrow.com',...headers}})
const json = (data,status=200)=>new Response(JSON.stringify(data),{status})
function fixture({user=authorized, grant={token,permissions:{metadata:'read'}}, env=values, repos, authStatus=200}={}) {
  const calls = []
  const fetcher = async (url, options) => {
    calls.push([url,options])
    if(url==='https://auth.example/auth/v1/user')return json(user,authStatus)
    if(url==='https://api.github.com/app/installations/456/access_tokens')return json(grant)
    if(url==='https://api.github.com/installation/repositories?per_page=100&page=1')return json(repos??{total_count:1,repositories:[{id:21,full_name:'test/example',private:true,default_branch:'main',secret:'do not disclose'}]})
    throw Error('Unexpected call')
  }
  return {calls,handler:makeHandler({env:n=>env[n],fetcher})}
}
test('app JWT has a bounded lifetime and verifiable RS256 signature',()=>{
  const [h,p,s]=appJwt('123',pem,1700000000000).split('.')
  assert.equal(JSON.parse(Buffer.from(p,'base64url')).iss,'123')
  const claims=JSON.parse(Buffer.from(p,'base64url'))
  assert.ok(claims.exp-claims.iat<=600)
  assert.ok(verify('RSA-SHA256',Buffer.from(h+'.'+p),publicKey,Buffer.from(s,'base64url')))
})
test('metadata-only discovery returns selected fields and never secrets',async()=>{
  const {calls,handler}=fixture()
  const response=await handler(req())
  assert.equal(response.status,200)
  const data=await response.json()
  assert.deepEqual(data,{status:'connected',access:'metadata-read',repositories:[{id:21,fullName:'test/example',private:true,defaultBranch:'main'}],total:1,truncated:false})
  assert.equal(response.headers.get('cache-control'),'no-store')
  assert.deepEqual(JSON.parse(calls[1][1].body),{permissions:{metadata:'read'}})
  assert.equal(calls[2][1].headers.authorization,'Bearer '+token)
  assert.equal(calls.length,3)
  assert.ok(!JSON.stringify(data).includes(token))
})
test('auth and grant checks fail closed before contacting GitHub',async()=>{
  for(const [options,headers,expected,callsExpected] of [
    [{},{authorization:''},401,0],
    [{authStatus:401},{},401,1],
    [{user:{...authorized,email:'outsider@example.com'}},{},403,1],
    [{user:{...authorized,app_metadata:{},user_metadata:{bsgos_access:true}}},{},403,1],
    [{user:{...authorized,email_confirmed_at:undefined}},{},403,1],
    [{env:{...values,BSG_GITHUB_PRIVATE_KEY:undefined}},{},503,1],
    [{},{origin:'https://unapproved.example'},403,0],
  ]){
    const {calls,handler}=fixture(options)
    assert.equal((await handler(req(headers))).status,expected)
    assert.equal(calls.length,callsExpected)
  }
})
test('rejects excessive installation permissions and malformed metadata',async()=>{
  const {calls,handler}=fixture({grant:{token,permissions:{metadata:'read',contents:'write'}}})
  const response=await handler(req())
  assert.equal(response.status,502)
  assert.equal((await response.json()).code,'GITHUB_SCOPE_MISMATCH')
  assert.equal(calls.length,2)
  const malformed=fixture({repos:{total_count:1,repositories:[{id:1,full_name:'https://evil.example',private:true,default_branch:'main'}]}})
  assert.equal((await malformed.handler(req())).status,502)
})
test('only POST can query installation; preflight makes no upstream request',async()=>{
 const {calls,handler}=fixture()
 assert.equal((await handler(req({},'GET'))).status,405)
 assert.equal((await handler(req({},'OPTIONS'))).status,204)
 assert.equal(calls.length,0)
})

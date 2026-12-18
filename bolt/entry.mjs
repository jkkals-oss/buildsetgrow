// Private, temporary Bolt function. Never install as the assessment endpoint.
import {run,digest} from './run.mjs'
import identity from './identity.json' with {type:'json'}
const bucket='bsg-rc3-private'
const prefix='rc3-bolt-01-1/'
const reply=(status,message)=>new Response(message,{status,headers:{'cache-control':'no-store'}})
Deno.serve(async req=>{
 try {
  const role=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if(req.method!=='POST'||!role||req.headers.get('authorization')!=='Bearer '+role)
   return reply(403,'closed')
  const action=req.headers.get('x-bsg-action')
  if(action!=='check' && action!=='execute '+identity.assignment+' '+identity.request)
   return reply(403,'closed')
  const key=Deno.env.get('OPENAI_API_KEY')
  const url=new URL(Deno.env.get('SUPABASE_URL'))
  if(!key || url.protocol!=='https:') throw Error()
  const headers={apikey:role,authorization:'Bearer '+role}
  const storage=(path,options={})=>fetch(url.origin+'/storage/v1/'+path,{
   redirect:'error',...options,headers:{...headers,...options.headers}})
  const info=await storage('bucket/'+bucket)
  if(!info.ok) throw Error()
  const config=await info.json()
  if(config.id!==bucket || config.public!==false) throw Error()
  if(action==='check')return reply(200,'private bucket and secrets present')
  async function save(name,body,type){
   const path=bucket+'/'+prefix+name
   const written=await storage('object/'+path,{method:'POST',body,
    headers:{'content-type':type,'x-upsert':'false'}})
   if(!written.ok) throw Error()
   const copy=await storage('object/authenticated/'+path)
   if(!copy.ok || await digest(await copy.arrayBuffer())!==await digest(body))throw Error()
  }
  const outcome=await run(save,body=>fetch('https://api.openai.com/v1/responses',{
   method:'POST',redirect:'error',headers:{authorization:'Bearer '+key,'content-type':'application/json'},
   body,signal:AbortSignal.timeout(120000)}))
  return reply(200,outcome)
 } catch { return reply(409,'Stopped. Inspect private storage. Do not retry.') }
})

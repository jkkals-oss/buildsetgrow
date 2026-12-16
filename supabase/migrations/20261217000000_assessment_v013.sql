begin;
alter table public.assessment_responses drop constraint assessment_v012,
 add constraint assessment_versioned check (contract_version is null or (
   contract_version in ('0.1.2','0.1.3') and assessment_version='1' and questionnaire_version='1'
   and not is_sample and high_hours_confirmed is not null
   and idempotency_key ~ '^[0-9a-f]{64}$'
   and request_fingerprint ~ '^[0-9a-f]{64}$' and snapshot_digest ~ '^[0-9a-f]{64}$'
   and generation_status in ('pending','generating','complete','failed')
   and (generation_status='complete')=(recommendations is not null)
   and (generation_status='failed')=(failure_code is not null)
   and (generation_status in ('complete','failed'))=(completed_at is not null)
   and (generation_status='failed' or (attempt_id is not null and deadline_at>generation_started_at))
 ) is true);
create index assessment_active_versioned on public.assessment_responses(deadline_at)
 where contract_version in ('0.1.2','0.1.3') and generation_status in ('generating','pending');
create function public.assessment_v013(p jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp set timezone='UTC' as $$
declare
 v text:=p->>'version';
 c public.assessment_ai_config;
 r public.assessment_responses;
 t timestamptz;
 op text:=p->>'op';
 is_new boolean;
 client text:=p->>'client';
 total integer;
 personal integer;
 claim jsonb;
 failure text;
 known boolean;
begin
 if v is null or v not in ('0.1.2','0.1.3') then raise exception 'unsupported version'; end if;
 if op='submit' and (p->>'configured')::boolean and
    p->'artifacts' is distinct from (case v
      when '0.1.3' then '{"schemaVersion": "0.1.3", "validatorVersion": "0.1.3", "schemaBlob": "bff251acd86a5f29101cd51b93d13c5464b004e5", "promptBlob": "54e913dbec0b11b13f51fa0c03415e7e4047f3b2", "validatorBlob": "838ddbacc6b718d3efb17e7789de37ef82e7967e"}'::jsonb
      else '{"schemaVersion": "0.1.2", "validatorVersion": "0.1.2", "schemaBlob": "79f6aeb40584c48d551a2d4af01c18be6e5cada8", "promptBlob": "29752c21d96a513c3d3a13ac2babae79b8aac219", "validatorBlob": "2dc4a8cc41158c59ab09caa2fee2c43eebaf0c95"}'::jsonb end)
    then
   raise exception 'invalid dependencies';
 end if;
 select * into strict c from public.assessment_ai_config where id=1 for update;
 select * into r from public.assessment_responses where idempotency_key=p->>'key' for update;
 t:=clock_timestamp();
 if op in ('submit','recover') then
   is_new:=r.id is null and op='submit';
   select count(*),count(*) filter(where client_hash=client) into total,personal
     from public.assessment_rate_events where happened>t-interval '1 minute'
       and assessment_rate_events.fresh=is_new;
   if total >= (case when is_new then c.global_new else c.global_replay end)
     or (client is not null and personal >= (case when is_new then c.client_new else c.client_replay end)) then
     return '{"error":"RATE_LIMITED"}';
   end if;
   insert into public.assessment_rate_events values(t,is_new,client);
   if not is_new then
     -- Legacy rows cannot prove a matching immutable request.
     if op='submit' and r.contract_version is distinct from v then
       return '{"error":"IDEMPOTENCY_CONFLICT"}';
     end if;
     if r.contract_version is distinct from v or
        (op='recover' and (r.created_at<=t-interval '90 days' or r.request_fingerprint is distinct from p->>'fingerprint')) then
       return '{"error":"RECOVERY_UNAVAILABLE"}';
     elsif r.created_at<=t-interval '90 days' then return '{"error":"ASSESSMENT_EXPIRED"}';
     elsif r.request_fingerprint is distinct from p->>'fingerprint' then return '{"error":"IDEMPOTENCY_CONFLICT"}';
     end if;
   end if;
 elsif op='finish' then
   if r.contract_version is distinct from v or r.created_at<=t-interval '90 days'
      or r.id::text is distinct from p->>'id' or r.attempt_id::text is distinct from p->>'attempt'
      or r.snapshot_digest is distinct from p->>'snapshot' then raise exception 'stale'; end if;
 else raise exception 'invalid operation';
 end if;

 if op='finish' then
   failure:=p->>'failure';
   if failure is not null and failure not in ('INVALID_OUTPUT','PROVIDER_ERROR','PROVIDER_TIMEOUT','PERSISTENCE_ERROR')
     then raise exception 'invalid failure'; end if;
   if failure is null and jsonb_typeof(p->'output') is distinct from 'object' then
     raise exception 'missing output';
   end if;
   t:=clock_timestamp();
   update public.assessment_responses set generation_status=case when failure is null then 'complete' else 'failed' end,
     failure_code=failure,completed_at=t,updated_at=t,recommendations=case when failure is null then p->'output' end
   where id=r.id and generation_status='generating' and attempt_id=r.attempt_id
     and snapshot_digest=r.snapshot_digest and deadline_at>t;
   if found then
     known:=p->'usage' is not null;
     update public.assessment_ai_usage set request_status=coalesce(failure,'complete'),finished_at=t,
       dispatch_status=case when p->>'received'='true' then 'received' else 'unknown' end,
       provider_request_id=p->>'providerId',returned_model=p->>'returnedModel',
       validation_outcome=case when failure is null then 'passed_mechanical'
         when failure='INVALID_OUTPUT' then 'rejected' else 'not_run' end,
       usage_known=known,input_tokens=(p#>>'{usage,input}')::integer,
       output_tokens=(p#>>'{usage,output}')::integer,reasoning_tokens=(p#>>'{usage,reasoning}')::integer
     where attempt_id=r.attempt_id and assessment_id=r.id and request_status='claimed';
     if not found then raise exception 'missing reservation'; end if;
   end if;
 end if;
 -- Reconcile even abandoned attempts. Never assume a timed-out call was free.
 with expired as (
   update public.assessment_responses set generation_status='failed',failure_code='GENERATION_EXPIRED',
    updated_at=t,completed_at=t where contract_version in ('0.1.2','0.1.3')
    and generation_status in ('pending','generating') and deadline_at<=t returning attempt_id
 ) update public.assessment_ai_usage u set request_status='expired',dispatch_status='unknown',
    finished_at=t from expired e where u.attempt_id=e.attempt_id;

 if is_new then
   if not c.ai_enabled then failure:='AI_DISABLED';
   elsif (p->>'configured')::boolean is not true or nullif(trim(c.model),'') is null or c.max_output_tokens<1
      then failure:='AI_UNCONFIGURED';
   elsif (select count(*) from public.assessment_responses where contract_version in ('0.1.2','0.1.3')
     and generation_status in ('pending','generating'))>=c.active_limit then return '{"error":"RATE_LIMITED"}';
   else
     claim:=jsonb_build_object('attempt',gen_random_uuid(),'model',c.model,'effort','medium',
       'tokens',least(c.max_output_tokens,8192),'timeout',c.provider_ms,'lifetime',c.lifetime_ms);
   end if;
   insert into public.assessment_responses(created_at,updated_at,contract_version,assessment_version,
     questionnaire_version,responses,results,idempotency_key,request_fingerprint,snapshot_digest,
     high_hours_confirmed,generation_status,failure_code,completed_at,generation_started_at,
     deadline_at,attempt_id,prompt_version,provenance)
   values(t,t,v,'1','1',p->'answers',p->'results',p->>'key',p->>'fingerprint',p->>'snapshot',
     (p->>'confirmed')::boolean,case when claim is null then 'failed' else 'generating' end,failure,
     case when claim is null then t end,case when claim is not null then t end,
     case when claim is not null then t+c.lifetime_ms*interval '1 ms' end,
     (claim->>'attempt')::uuid,case when claim is not null then v end,claim || (p->'artifacts'))
   returning * into r;
   if claim is not null then
     insert into public.assessment_ai_usage(assessment_id,attempt_id,model,prompt_version,created_at,
       input_tokens,output_tokens,actual_cost_usd,usage_known,cost_known,request_status,dispatch_status,validation_outcome)
     values(r.id,r.attempt_id,c.model,r.prompt_version,t,null,null,null,false,false,'claimed','unknown','not_run');
   end if;
 end if;
 select * into strict r from public.assessment_responses where id=r.id;
 return jsonb_build_object('id',r.id,'snapshot',r.snapshot_digest,'results',r.results,
    'status',r.generation_status,'failure',r.failure_code,'output',r.recommendations,'claim',claim);
end $$;


-- Existing service clients stay on v0.1.2 even if supplied a version field.
create or replace function public.assessment_v012(p jsonb) returns jsonb
language sql security definer set search_path=pg_catalog,pg_temp as $$
 select public.assessment_v013(
   (case when p->'artifacts'='{}'::jsonb then p || jsonb_build_object('artifacts',
      '{"schemaVersion": "0.1.2", "validatorVersion": "0.1.2", "schemaBlob": "79f6aeb40584c48d551a2d4af01c18be6e5cada8", "promptBlob": "29752c21d96a513c3d3a13ac2babae79b8aac219", "validatorBlob": "2dc4a8cc41158c59ab09caa2fee2c43eebaf0c95"}'::jsonb) else p end) || '{"version":"0.1.2"}'::jsonb)
$$;
revoke all on function public.assessment_v013(jsonb) from public,anon,authenticated;
grant execute on function public.assessment_v013(jsonb) to service_role;
commit;

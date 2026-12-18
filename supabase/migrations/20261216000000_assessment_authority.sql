-- Only the RPC owner writes assessment state. No backfill of legacy keys.
alter table public.assessment_responses
 add contract_version text, add questionnaire_version text,
 add request_fingerprint text, add snapshot_digest text, add high_hours_confirmed boolean,
 add generation_started_at timestamptz, add deadline_at timestamptz,
 add attempt_id uuid unique, add failure_code text, add completed_at timestamptz,
 add prompt_version text, add provenance jsonb,
 add constraint assessment_v012 check (contract_version is null or (
   contract_version='0.1.2' and assessment_version='1' and questionnaire_version='1'
   and not is_sample and high_hours_confirmed is not null
   and idempotency_key ~ '^[0-9a-f]{64}$'
   and request_fingerprint ~ '^[0-9a-f]{64}$' and snapshot_digest ~ '^[0-9a-f]{64}$'
   and generation_status in ('pending','generating','complete','failed')
   and (generation_status='complete')=(recommendations is not null)
   and (generation_status='failed')=(failure_code is not null)
   and (generation_status in ('complete','failed'))=(completed_at is not null)
   and (generation_status='failed' or (attempt_id is not null and deadline_at>generation_started_at))
 ) is true);
create index assessment_active on public.assessment_responses(deadline_at)
 where contract_version='0.1.2' and generation_status in ('generating','pending');
create index assessment_retention on public.assessment_responses(created_at);

alter table public.assessment_ai_usage
 alter input_tokens drop not null, alter output_tokens drop not null,
 alter actual_cost_usd drop not null,
 add attempt_id uuid unique references public.assessment_responses(attempt_id),
 add provider_request_id text, add returned_model text, add reasoning_tokens integer,
 add usage_known boolean, add cost_known boolean, add prompt_version text,
 add dispatch_status text, add validation_outcome text, add finished_at timestamptz,
 add constraint usage_v012 check (attempt_id is null or (
   reserved_cost_usd=0 and not cost_known and actual_cost_usd is null
   and ((usage_known and input_tokens>=0 and output_tokens>=0
     and (reasoning_tokens is null or reasoning_tokens between 0 and output_tokens))
    or (not usage_known and input_tokens is null and output_tokens is null and reasoning_tokens is null))
 ) is true);

alter table public.assessment_ai_config
 add global_new integer not null default 30, add global_replay integer not null default 120,
 add client_new integer not null default 10, add client_replay integer not null default 30,
 add active_limit integer not null default 3, add lifetime_ms integer not null default 25000,
 add provider_ms integer not null default 15000,
 add check(provider_ms>0 and lifetime_ms>provider_ms+1000);

create table public.assessment_rate_events (
 happened timestamptz not null, fresh boolean not null,
 client_hash text check(client_hash ~ '^[a-f0-9]{64}$')
);
create index assessment_rate_window on public.assessment_rate_events(happened);
alter table public.assessment_rate_events enable row level security;
revoke all on public.assessment_rate_events,public.assessment_responses,
 public.assessment_ai_usage,public.assessment_ai_config from public,anon,authenticated,service_role;
grant select,update on public.assessment_ai_config to service_role;

-- Serialize short claim, finalization and cleanup transactions on the singleton.
-- No external calls while holding this lock. Claim data is creator-only.
create function public.assessment_v012(p jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp set timezone='UTC' as $$
declare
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
     if op='submit' and r.contract_version is distinct from '0.1.2' then
       return '{"error":"IDEMPOTENCY_CONFLICT"}';
     end if;
     if r.contract_version is distinct from '0.1.2' or
        (op='recover' and (r.created_at<=t-interval '90 days' or r.request_fingerprint is distinct from p->>'fingerprint')) then
       return '{"error":"RECOVERY_UNAVAILABLE"}';
     elsif r.created_at<=t-interval '90 days' then return '{"error":"ASSESSMENT_EXPIRED"}';
     elsif r.request_fingerprint is distinct from p->>'fingerprint' then return '{"error":"IDEMPOTENCY_CONFLICT"}';
     end if;
   end if;
 elsif op='finish' then
   if r.contract_version is distinct from '0.1.2' or r.created_at<=t-interval '90 days'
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
    updated_at=t,completed_at=t where contract_version='0.1.2'
    and generation_status in ('pending','generating') and deadline_at<=t returning attempt_id
 ) update public.assessment_ai_usage u set request_status='expired',dispatch_status='unknown',
    finished_at=t from expired e where u.attempt_id=e.attempt_id;

 if is_new then
   if not c.ai_enabled then failure:='AI_DISABLED';
   elsif (p->>'configured')::boolean is not true or nullif(trim(c.model),'') is null or c.max_output_tokens<1
      then failure:='AI_UNCONFIGURED';
   elsif (select count(*) from public.assessment_responses where contract_version='0.1.2'
     and generation_status in ('pending','generating'))>=c.active_limit then return '{"error":"RATE_LIMITED"}';
   else
     claim:=jsonb_build_object('attempt',gen_random_uuid(),'model',c.model,'effort','medium',
       'tokens',least(c.max_output_tokens,8192),'timeout',c.provider_ms,'lifetime',c.lifetime_ms);
   end if;
   insert into public.assessment_responses(created_at,updated_at,contract_version,assessment_version,
     questionnaire_version,responses,results,idempotency_key,request_fingerprint,snapshot_digest,
     high_hours_confirmed,generation_status,failure_code,completed_at,generation_started_at,
     deadline_at,attempt_id,prompt_version,provenance)
   values(t,t,'0.1.2','1','1',p->'answers',p->'results',p->>'key',p->>'fingerprint',p->>'snapshot',
     (p->>'confirmed')::boolean,case when claim is null then 'failed' else 'generating' end,failure,
     case when claim is null then t end,case when claim is not null then t end,
     case when claim is not null then t+c.lifetime_ms*interval '1 ms' end,
     (claim->>'attempt')::uuid,case when claim is not null then '0.1.2' end,claim || (p->'artifacts'))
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

create function public.assessment_cleanup_v012(target uuid) returns integer
language plpgsql security definer set search_path=pg_catalog,pg_temp set timezone='UTC' as $$
declare n integer; t timestamptz;
begin
 perform 1 from public.assessment_ai_config where id=1 for update;
 t:=clock_timestamp();
 if target is null then
   delete from public.assessment_rate_events where happened<=t-interval '24 hours';
 end if;
 delete from public.assessment_ai_usage u using public.assessment_responses r
   where u.assessment_id=r.id and (r.id=target or (target is null and r.created_at<=t-interval '90 days'));
 delete from public.assessment_responses where id=target or (target is null and created_at<=t-interval '90 days');
 get diagnostics n=row_count;
 return n;
end $$;
revoke all on function public.assessment_v012(jsonb),public.assessment_cleanup_v012(uuid) from public,anon,authenticated;
grant execute on function public.assessment_v012(jsonb),public.assessment_cleanup_v012(uuid) to service_role;

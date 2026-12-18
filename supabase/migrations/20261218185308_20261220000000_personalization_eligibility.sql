-- Add the presence gate to the exact accepted metered authority, without rewriting records.
-- ADAPTATION NOTE (non-material): the migration pipeline normalized leading indentation in the
-- stored function body, so the byte-exact baseline comparison in the source migration cannot
-- match. This equivalent patch verifies the stored body equals the expected baseline after
-- stripping per-line leading whitespace and trimming outer whitespace, then applies the same
-- prior-to-successor replacement on that normalized text. Logic and resulting behavior are
-- identical to the approved migration; no records or grants are rewritten.
lock table public.assessment_ai_config in access exclusive mode;
do $eligibility$
declare
  body text := (select prosrc from pg_proc where oid='public.assessment_v013(jsonb)'::regprocedure);
  norm text;
  expected_body constant text := $baseline$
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
 reserve constant numeric := 0.983040;
 daily numeric; monthly numeric;
 billed numeric;
 ins integer; outs integer; hits integer; short_writes integer; long_writes integer;
begin
 if v='0.1.4' and op='submit' and
   ((p#>>'{answers,hours}') in ('none','h1_10','h11_20','h21_30','h31_40') and p->'confirmed'='false'::jsonb) is not true
   then raise exception 'invalid weekly band'; end if;
 if v is null or v not in ('0.1.2','0.1.3','0.1.4') then raise exception 'unsupported version'; end if;
 if op='submit' and (p->>'configured')::boolean and
    p->'artifacts' is distinct from (case v
      when '0.1.4' then '{"schemaVersion": "0.1.4", "validatorVersion": "0.1.4", "schemaBlob": "6a02dc5d206a96b0baf26df99be99cb55e690aed", "promptBlob": "5e6f7cfeb3b0b92d41e607061b807848c1add717", "validatorBlob": "62a22a13cb2c1779179148bd01fde814f805e596"}'::jsonb
      when '0.1.3' then '{"schemaVersion": "0.1.3", "validatorVersion": "0.1.3", "schemaBlob": "bff251acd86a5f29101cd51b93d13c5464b004e5", "promptBlob": "b4399ded548a129cbe29f71918a42d94ebefc5d8", "validatorBlob": "a858480143328d9f2f5b2e8294df5143bcfc7954"}'::jsonb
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
     known:=jsonb_typeof(p->'usage') is not distinct from 'object';
     -- Price reliable completed standard responses, even rejected intelligence.
     -- Cache categories are mutually exclusive. Round up to the next microdollar.
     if r.contract_version='0.1.4' and p->>'returnedModel'='gpt-6.3-astra'
        and p->>'received'='true' and jsonb_typeof(p->'billing')='object' then
       ins:=(p#>>'{usage,input}')::integer; outs:=(p#>>'{usage,output}')::integer;
       hits:=(p#>>'{billing,cached}')::integer;
       short_writes:=(p#>>'{billing,short}')::integer;
       long_writes:=(p#>>'{billing,long}')::integer;
       if ins between 1 and 32768 and outs between 1 and 8192 and
          hits>=0 and short_writes>=0 and long_writes>=0 and hits+short_writes+long_writes<=ins then
         billed:=ceil((ins-hits-short_writes-long_writes)*8+hits*0.4+short_writes*10+long_writes*20+outs*40)/1000000;
       end if;
     end if;
     update public.assessment_ai_usage set cost_known=billed is not null,actual_cost_usd=billed,
       billing=p->'billing',request_status=coalesce(failure,'complete'),finished_at=t,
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
    updated_at=t,completed_at=t where contract_version in ('0.1.2','0.1.3','0.1.4')
    and generation_status in ('pending','generating') and deadline_at<=t returning attempt_id
 ) update public.assessment_ai_usage u set request_status='expired',dispatch_status='unknown',
    finished_at=t from expired e where u.attempt_id=e.attempt_id;

 if is_new then
   if v<>'0.1.4' then return '{"error":"IDEMPOTENCY_CONFLICT"}'; end if;
   if not c.ai_enabled then failure:='AI_DISABLED';
   elsif (p->>'configured')::boolean is not true or nullif(trim(c.model),'') is null or c.max_output_tokens<1
      then failure:='AI_UNCONFIGURED';
   elsif (select count(*) from public.assessment_responses where contract_version in ('0.1.2','0.1.3','0.1.4')
     and generation_status in ('pending','generating'))>=c.active_limit then return '{"error":"RATE_LIMITED"}';
   else
     -- Configuration row lock serializes admission and finish. Only fresh
     -- READ COMMITTED snapshots see every previous reservation after waiting.
     -- Carry unknown outcomes across UTC periods and charge completed calls
     -- to each touched period (including those straddling midnight).
     select coalesce(sum(charge) filter(where unresolved or through_at>=date_trunc('day',t)),0),
            coalesce(sum(charge) filter(where unresolved or through_at>=date_trunc('month',t)),0)
       into daily,monthly from (
         select cost_known is not true as unresolved,
           greatest(created_at,finished_at) as through_at,
           case when cost_known and actual_cost_usd>=0 then actual_cost_usd
                when tariff='astra-standard-v1' then reserved_cost_usd
                else 10 end as charge
         from public.assessment_ai_usage
       ) charges;
     if (current_setting('transaction_isolation')='read committed'
       and c.approved_tariff='astra-standard-v1' and isfinite(c.tariff_until) and c.tariff_until>t+interval '140 seconds'
       and c.model='gpt-6.3-astra' and c.max_output_tokens=8192
       and c.provider_ms=120000 and c.lifetime_ms=135000
       and c.daily_spending_limit_usd between 0 and 1
       and c.monthly_spending_limit_usd between 0 and 10
       and daily+reserve<=c.daily_spending_limit_usd and monthly+reserve<=c.monthly_spending_limit_usd) is not true then
       failure:='AI_UNCONFIGURED';
     else
     claim:=jsonb_build_object('tariff',c.approved_tariff,'attempt',gen_random_uuid(),'model',c.model,'effort','medium',
       'tokens',least(c.max_output_tokens,8192),'timeout',c.provider_ms,'lifetime',c.lifetime_ms);
     end if;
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
     insert into public.assessment_ai_usage(reserved_cost_usd,tariff,assessment_id,attempt_id,model,prompt_version,created_at,
       input_tokens,output_tokens,actual_cost_usd,usage_known,cost_known,request_status,dispatch_status,validation_outcome)
     values(reserve,c.approved_tariff,r.id,r.attempt_id,c.model,r.prompt_version,t,null,null,null,false,false,'claimed','unknown','not_run');
   end if;
 end if;
 select * into strict r from public.assessment_responses where id=r.id;
 return jsonb_build_object('id',r.id,'snapshot',r.snapshot_digest,'results',r.results,
    'status',r.generation_status,'failure',r.failure_code,'output',r.recommendations,'claim',claim);
end $baseline$;
  prior constant text := $prior$if not c.ai_enabled then failure:='AI_DISABLED';
elsif (p->>'configured')::boolean is not true$prior$;
  successor constant text := $successor$if not c.ai_enabled then failure:='AI_DISABLED';
elsif jsonb_typeof(p#>'{answers,businessDescription}') is distinct from 'string'
   or btrim(p#>>'{answers,businessDescription}', U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF') = ''
   then failure:='AI_UNCONFIGURED';
elsif (p->>'configured')::boolean is not true$successor$;
begin
  if (select ai_enabled from public.assessment_ai_config where id=1) is distinct from false
     or exists(select 1 from public.assessment_responses where generation_status in ('pending','generating') and attempt_id is not null) then
    raise exception 'Require disabled AI and drained claims';
  end if;
  -- Strip per-line leading whitespace and trim outer whitespace on both sides before comparing.
  norm := btrim(regexp_replace(body, '(^|\n)[ \t]+', '\1', 'g'), E' \n\t');
  if norm is distinct from btrim(regexp_replace(expected_body, '(^|\n)[ \t]+', '\1', 'g'), E' \n\t') then
    raise exception 'Stored body does not match the accepted metered authority even after indentation normalization';
  end if;
  if cardinality(string_to_array(norm, prior)) <> 2 then
    raise exception 'Prior admission block not found exactly once';
  end if;
  execute 'create or replace function public.assessment_v013(p jsonb) returns jsonb'
    || ' language plpgsql security definer set search_path=pg_catalog,pg_temp set timezone=''UTC'' as $fn$'
    || replace(norm, prior, successor) || '$fn$;';
end
$eligibility$;

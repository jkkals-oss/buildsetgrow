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

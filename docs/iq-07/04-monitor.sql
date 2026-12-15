-- Aggregate only. Owner visibility required. Run at low frequency on large tables.
begin read only;
set local statement_timeout='10s';
set local timezone='UTC';
select ai_enabled,global_new,global_replay,active_limit,provider_ms,lifetime_ms from public.assessment_ai_config where id=1;
select generation_status,failure_code,count(*) from public.assessment_responses
 where created_at>=now()-interval '1 hour' and contract_version='0.1.2' group by 1,2;
select count(*) filter(where created_at<=now()-interval '90 days') as due_assessments,
 count(*) filter(where generation_status in ('pending','generating') and deadline_at<=now()) as overdue,
 count(*) filter(where generation_status in ('pending','generating') and deadline_at>now()) as active
 from public.assessment_responses;
select count(*) filter(where happened<=now()-interval '24 hours') as due_events,
 count(*) filter(where happened>now()-interval '1 minute' and fresh) as new_last_minute,
 count(*) filter(where happened>now()-interval '1 minute' and not fresh) as replay_last_minute
 from public.assessment_rate_events;
select request_status,usage_known,cost_known,validation_outcome,count(*) from public.assessment_ai_usage
 where created_at>=now()-interval '1 hour' and attempt_id is not null group by 1,2,3,4;
commit;

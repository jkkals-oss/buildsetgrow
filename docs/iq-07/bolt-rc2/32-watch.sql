-- Read only. Check after 03:00 UTC plus the approved runtime tolerance.
begin read only;
set local timezone='UTC';
with expected as (
 select date_trunc('day',now()-interval '3 hours') + interval '3 hours' as due_at
), jobs as (
 select * from cron.job where jobname='bsg-assessment-retention-v012'
)
select current_setting('cron.timezone',true) as scheduler_zone,
 (select count(*) from jobs) as matching_jobs, j.jobid,j.database,j.username,j.schedule,j.active,
 e.due_at, e.due_at + interval '1 day' as next_due,
 max(d.end_time) filter(where d.status='succeeded') as last_success,
 count(*) filter(where d.status='failed' and d.start_time>=e.due_at) as failures_since_due,
 count(*) filter(where d.status='succeeded' and d.start_time>=e.due_at) as successes_since_due
from expected e left join jobs j on true left join cron.job_run_details d using(jobid)
group by e.due_at,j.jobid,j.database,j.username,j.schedule,j.active;
select status,start_time,end_time from cron.job_run_details where jobid in
 (select jobid from cron.job where jobname='bsg-assessment-retention-v012' and database=current_database())
 order by runid desc limit 5;
select count(*) filter(where created_at<=now()-interval '91 days') as assessments_past_normal_window
from public.assessment_responses;
select count(*) filter(where happened<=now()-interval '48 hours') as events_past_normal_window
from public.assessment_rate_events;
commit;

select j.jobid,j.database,j.username,j.schedule,j.active,
 max(d.end_time) filter(where d.status='succeeded') as last_success,
 count(*) filter(where d.status='failed' and d.start_time>now()-interval '1 hour') as failures_1h
from cron.job j left join cron.job_run_details d using(jobid)
where j.jobname='bsg-assessment-retention-v012' and j.database=current_database()
group by j.jobid,j.database,j.username,j.schedule,j.active;
select status,start_time,end_time from cron.job_run_details where jobid in
 (select jobid from cron.job where jobname='bsg-assessment-retention-v012' and database=current_database())
 order by runid desc limit 5;

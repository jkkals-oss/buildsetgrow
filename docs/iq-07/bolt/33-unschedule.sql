-- Unschedule first. Do not remove pg_cron or modify unrelated jobs.
do $stop$
declare id bigint;
begin
 select jobid into strict id from cron.job where jobname='bsg-assessment-retention-v012'
   and database=current_database() and username='bsg_retention_v012';
 if not cron.unschedule(id) then raise exception 'Failed to unschedule'; end if;
end $stop$;

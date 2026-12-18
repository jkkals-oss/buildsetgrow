-- Read only. Availability alone is insufficient.
select current_database(),current_user,version(),current_setting('shared_preload_libraries'),
 current_setting('cron.database_name',true),current_setting('cron.use_background_workers',true),
 current_setting('cron.log_run',true),current_setting('cron.launch_active_jobs',true),
 current_setting('cron.timezone',true),current_setting('max_worker_processes');
select name,default_version,installed_version from pg_available_extensions where name in ('pg_cron','pg_net');
select to_regprocedure('cron.schedule_in_database(text,text,text,text,text,boolean)') as schedule_function;

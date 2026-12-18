-- Optional, separately authorized after pg_cron enablement and legacy deletion approval.
begin;
set local lock_timeout='3s';
do $pre$
begin
 if current_setting('cron.database_name',true) is distinct from current_database()
    or coalesce(current_setting('cron.timezone',true),'') not in ('UTC','GMT','Etc/UTC','Etc/GMT')
    or current_setting('cron.use_background_workers',true) is distinct from 'on'
    or current_setting('cron.log_run',true) is distinct from 'on'
    or current_setting('cron.launch_active_jobs',true) is distinct from 'on'
 then raise exception 'Unverified cron execution environment'; end if;
 if exists(select from cron.job where jobname='bsg-assessment-retention-v012') then raise exception 'Duplicate job'; end if;
end $pre$;
-- A fresh passwordless role for internal workers only. Never grant membership to app roles.
create role bsg_retention_v012 login noinherit;
create schema bsg_retention_private;
revoke all on schema bsg_retention_private from public,anon,authenticated,service_role;
grant usage on schema bsg_retention_private to bsg_retention_v012;
create function bsg_retention_private.sweep() returns integer
language sql security definer set search_path=pg_catalog,pg_temp set timezone='UTC'
as 'select public.assessment_cleanup_v012(null::uuid)';
revoke all on function bsg_retention_private.sweep() from public,anon,authenticated,service_role;
grant execute on function bsg_retention_private.sweep() to bsg_retention_v012;
do $acl$
begin
 if not has_database_privilege('bsg_retention_v012',current_database(),'connect')
    or has_schema_privilege('bsg_retention_v012','public','create')
    or has_function_privilege('bsg_retention_v012','public.assessment_cleanup_v012(uuid)','execute')
    or has_function_privilege('bsg_retention_v012','public.assessment_v012(jsonb)','execute')
    or exists(select from pg_class where relnamespace='public'::regnamespace and relkind='r'
        and (relname like 'assessment%' or relname='contact_submissions')
        and (has_table_privilege('bsg_retention_v012',oid,'select,insert,update,delete,truncate,references,trigger,maintain') or has_any_column_privilege('bsg_retention_v012',oid,'select,insert,update,references')))
 then raise exception 'Unsafe retention worker privileges'; end if;
end $acl$;
select cron.schedule_in_database('bsg-assessment-retention-v012','0 3 * * *',
 'SET lock_timeout=''2s''; SET statement_timeout=''30s''; SELECT bsg_retention_private.sweep();',
 current_database(),'bsg_retention_v012',true);
commit;

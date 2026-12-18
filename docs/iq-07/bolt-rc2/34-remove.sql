-- Only after unscheduling and verifying worker drain. No CASCADE.
begin;
do $safe$
begin
 if exists(select from cron.job where username='bsg_retention_v012')
    or exists(select from pg_stat_activity where usename='bsg_retention_v012')
 then raise exception 'Retention worker still present'; end if;
end $safe$;
drop function bsg_retention_private.sweep();
drop schema bsg_retention_private;
drop role bsg_retention_v012;
commit;

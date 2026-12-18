-- Read only. Run with catalog visibility on the independently identified target.
begin read only;
set local statement_timeout='10s';
select current_database(),current_user,current_setting('server_version_num') as version_num,
 current_setting('TimeZone') as timezone, to_regprocedure('pg_catalog.gen_random_uuid()') as uuid_generator,
 to_regclass('supabase_migrations.schema_migrations') as history;
select rolname,rolbypassrls,rolsuper,has_schema_privilege(rolname,'public','usage') as schema_usage,
 has_schema_privilege(rolname,'public','create') as schema_create
 from pg_roles where rolname in ('anon','authenticated','service_role',current_user);
select c.relname,c.relkind,c.relrowsecurity,c.relforcerowsecurity,c.relowner::regrole as owner_role,
 c.reltuples::bigint as estimated_rows,pg_total_relation_size(c.oid) as bytes
 from pg_class c where c.relnamespace='public'::regnamespace and c.relkind in ('r','p')
 and c.relname like 'assessment%';
select table_name,column_name,data_type,is_nullable,column_default
 from information_schema.columns where table_schema='public' and table_name like 'assessment%'
 order by table_name,ordinal_position;
select conrelid::regclass,conname,pg_get_constraintdef(oid),convalidated from pg_constraint
 where connamespace='public'::regnamespace and (conrelid::regclass::text like '%assessment%' or confrelid::regclass::text like '%assessment%');
select tablename,indexname,indexdef from pg_indexes where schemaname='public' and tablename like 'assessment%';
select tablename,policyname,roles,cmd from pg_policies where schemaname='public' and tablename like 'assessment%';
select event_object_table,trigger_name,event_manipulation from information_schema.triggers
 where event_object_schema='public' and event_object_table like 'assessment%';
select p.oid::regprocedure,p.proowner::regrole,p.prosecdef,p.proconfig,md5(p.prosrc) as body_comparison,
 r.rolname,has_function_privilege(r.oid,p.oid,'execute') as executable
 from pg_proc p cross join pg_roles r where p.pronamespace='public'::regnamespace
 and p.proname like 'assessment%' and r.rolname in ('anon','authenticated','service_role');
select c.relname,r.rolname,privilege,has_table_privilege(r.oid,c.oid,privilege) as allowed
 from pg_class c cross join pg_roles r cross join unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) privilege
 where c.relnamespace='public'::regnamespace and c.relkind in ('r','p') and c.relname like 'assessment%'
 and r.rolname in ('anon','authenticated','service_role') order by 1,2,3;
commit;

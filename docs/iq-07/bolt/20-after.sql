-- Additional postconditions for PostgreSQL 17. Run after ../03-check.sql.
do $post$
declare t regclass; r text; f regprocedure;
begin
 foreach t in array array['public.assessment_responses'::regclass,'public.assessment_ai_usage'::regclass,
   'public.assessment_ai_config'::regclass,'public.assessment_rate_events'::regclass] loop
  if exists(select from pg_policy where polrelid=t) then raise exception 'Unexpected policy on %',t; end if;
  foreach r in array array['anon','authenticated','service_role'] loop
    if has_table_privilege(r,t,'maintain,delete,truncate,references,trigger,insert') or
       has_any_column_privilege(r,t,'insert,references') then raise exception 'Unexpected privileges on %',t; end if;
    if t='public.assessment_ai_config'::regclass and r='service_role' then
     if not has_table_privilege(r,t,'select') or not has_table_privilege(r,t,'update') then raise exception 'Missing configuration access'; end if;
    elsif has_any_column_privilege(r,t,'select,update') then raise exception 'Column exposure on %',t; end if;
  end loop;
 end loop;
 foreach f in array array['public.assessment_v012(jsonb)'::regprocedure,'public.assessment_cleanup_v012(uuid)'::regprocedure] loop
  if exists(select from pg_proc p cross join lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
    where p.oid=f and a.grantee not in (p.proowner,'service_role'::regrole::oid)) then raise exception 'Unexpected RPC grantee'; end if;
 end loop;
end $post$;

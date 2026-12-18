-- Read-only assertions. Can also run inside an operator-managed DDL transaction.
do $check$
declare t regclass; r text; f regprocedure;
begin
 if (select count(*) from public.assessment_ai_config)<>1 or not exists(
   select from public.assessment_ai_config where id=1 and not ai_enabled and
   (global_new,global_replay,client_new,client_replay,active_limit,provider_ms,lifetime_ms)
   =(30,120,10,30,3,15000,25000)) then raise exception 'unexpected release configuration'; end if;
 foreach t in array array['public.assessment_responses'::regclass,'public.assessment_ai_usage'::regclass,
   'public.assessment_ai_config'::regclass,'public.assessment_rate_events'::regclass] loop
   if not (select relrowsecurity from pg_class where oid=t) then raise exception 'RLS missing'; end if;
   foreach r in array array['anon','authenticated'] loop
    if has_table_privilege(r,t,'select,insert,update,delete,truncate,references,trigger')
      or has_any_column_privilege(r,t,'select,insert,update,references') then raise exception 'public table exposure'; end if;
   end loop;
   if t<>'public.assessment_ai_config'::regclass and has_table_privilege('service_role',t,'select,insert,update,delete')
      then raise exception 'unexpected service table access'; end if;
 end loop;
 foreach f in array array['public.assessment_v012(jsonb)'::regprocedure,'public.assessment_cleanup_v012(uuid)'::regprocedure] loop
   if not exists(select from pg_proc where oid=f and prosecdef and 'search_path=pg_catalog, pg_temp'=any(proconfig)
      and 'TimeZone=UTC'=any(proconfig))
    or has_function_privilege('anon',f,'execute') or has_function_privilege('authenticated',f,'execute')
    or not has_function_privilege('service_role',f,'execute') then raise exception 'RPC boundary failed'; end if;
 end loop;
end $check$;

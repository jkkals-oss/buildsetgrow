-- Owner session. Fail closed on mismatch. Run only before the authority migration.
do $guard$
declare t regclass; expected text[]; actual text[]; r text; grants text[];
begin
 if current_setting('server_version_num')::int <> 170012 then raise exception 'Requalify PostgreSQL version against 17.12'; end if;
 if to_regclass('public.assessment_rate_events') is not null or exists(
  select from pg_proc where pronamespace='public'::regnamespace and proname in ('assessment_v012','assessment_cleanup_v012'))
 then raise exception 'Authority footprint already present'; end if;
 if (select count(*) from public.assessment_ai_config)<>1 or not exists(
  select from public.assessment_ai_config where id=1 and ai_enabled is false)
 then raise exception 'Verify disabled singleton'; end if;
 foreach t in array array['public.assessment_responses'::regclass,'public.assessment_ai_usage'::regclass,'public.assessment_ai_config'::regclass] loop
  if not exists(select from pg_class where oid=t and relkind='r' and relrowsecurity and not relforcerowsecurity)
     or exists(select from pg_policy where polrelid=t) then raise exception 'Check RLS and policies on %',t; end if;
  foreach r in array array['anon','authenticated'] loop
    if has_table_privilege(r,t,'select,insert,update,delete,truncate,references,trigger,maintain')
       or has_any_column_privilege(r,t,'select,insert,update,references') then raise exception 'Unexpected client access'; end if;
  end loop;
  select array_agg(p order by p) into grants from unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) p
    where has_table_privilege('service_role',t,p);
  if t='public.assessment_responses'::regclass then
   expected:=array['id:uuid','created_at:timestamp with time zone','updated_at:timestamp with time zone','assessment_version:text','responses:jsonb','results:jsonb','recommendations:jsonb','generation_status:text','is_sample:boolean','idempotency_key:text'];
   if grants is distinct from array['INSERT','SELECT','UPDATE'] then raise exception 'Response ACL drift'; end if;
  elsif t='public.assessment_ai_usage'::regclass then
   expected:=array['id:uuid','assessment_id:uuid','model:text','input_tokens:integer','output_tokens:integer','reserved_cost_usd:numeric(10,6)','actual_cost_usd:numeric(10,6)','request_status:text','created_at:timestamp with time zone'];
   if grants is distinct from array['INSERT','SELECT'] then raise exception 'Usage ACL drift'; end if;
  else
   expected:=array['id:integer','ai_enabled:boolean','model:text','daily_spending_limit_usd:numeric(10,2)','monthly_spending_limit_usd:numeric(10,2)','max_output_tokens:integer','updated_at:timestamp with time zone'];
   if grants is distinct from array['SELECT','UPDATE'] then raise exception 'Config ACL drift'; end if;
  end if;
  select array_agg(attname||':'||format_type(atttypid,atttypmod) order by attnum) into actual
   from pg_attribute where attrelid=t and attnum>0 and not attisdropped;
  if actual is distinct from expected then raise exception 'Column drift on %',t; end if;
 end loop;
 if not exists(select from pg_constraint where conrelid='public.assessment_responses'::regclass and contype='u'
   and pg_get_constraintdef(oid)='UNIQUE (idempotency_key)') then raise exception 'Missing unique capability'; end if;
 if not exists(select from pg_constraint where conrelid='public.assessment_ai_usage'::regclass and contype='f'
   and confrelid='public.assessment_responses'::regclass and convalidated) then raise exception 'Missing usage FK'; end if;
end $guard$;

-- MUTATING. Only after authorization and out-of-band project verification.
begin;
set local lock_timeout='3s';
do $disable$
begin
 update public.assessment_ai_config set ai_enabled=false, updated_at=clock_timestamp() where id=1;
 if not found then raise exception 'missing or inaccessible singleton'; end if;
end $disable$;
select id,ai_enabled from public.assessment_ai_config where id=1;
commit;

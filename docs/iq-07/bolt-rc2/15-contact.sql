-- Read-only baseline and handback. Compare with legitimate concurrent writes in mind.
begin read only;
set local statement_timeout='10s';
select relowner::regrole,relrowsecurity,relforcerowsecurity,relacl
from pg_class where oid='public.contact_submissions'::regclass;
select policyname,permissive,roles,cmd,qual,with_check
from pg_policies where schemaname='public' and tablename='contact_submissions'
order by policyname;
select count(*) as total_contact_rows from public.contact_submissions;
commit;

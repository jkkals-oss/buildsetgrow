-- Close ingress and drain requests first. Restore the legacy Edge entry point.
-- Preserve both versions, retention, and shared expiry accounting.
-- To resume, grant execute on function public.assessment_v013(jsonb) to service_role.
begin;
revoke execute on function public.assessment_v013(jsonb) from service_role;
commit;

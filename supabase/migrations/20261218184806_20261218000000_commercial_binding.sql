-- Rebind only the existing RC3 submission guard. No config writes.
-- Transaction control is provided by the migration runner (Bolt wraps in a transaction).
do $bind$
declare
  definition text := pg_get_functiondef('public.assessment_v013(jsonb)'::regprocedure);
  prior constant text := '{"schemaVersion": "0.1.3", "validatorVersion": "0.1.3", "schemaBlob": "bff251acd86a5f29101cd51b93d13c5464b004e5", "promptBlob": "54e913dbec0b11b13f51fa0c03415e7e4047f3b2", "validatorBlob": "838ddbacc6b718d3efb17e7789de37ef82e7967e"}';
  successor constant text := '{"schemaVersion": "0.1.3", "validatorVersion": "0.1.3", "schemaBlob": "bff251acd86a5f29101cd51b93d13c5464b004e5", "promptBlob": "b4399ded548a129cbe29f71918a42d94ebefc5d8", "validatorBlob": "a858480143328d9f2f5b2e8294df5143bcfc7954"}';
begin
  if (select ai_enabled from public.assessment_ai_config where id=1) is distinct from false
     or cardinality(string_to_array(definition,prior)) <> 2 then
    raise exception 'Expected disabled AI and exact prior RC3 declaration';
  end if;
  execute replace(definition,prior,successor);
end
$bind$;

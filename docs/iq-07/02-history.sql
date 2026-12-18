-- Only where 01 confirmed a readable Supabase ledger with version column.
begin read only;
select version from supabase_migrations.schema_migrations order by version;
commit;

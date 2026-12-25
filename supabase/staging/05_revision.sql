-- Solo consulta metadatos de PostgreSQL. Sin registros de clientes ni claves.
with tablas as (
  select c.oid, c.relname, c.relrowsecurity
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relname in
    ('staff_members','products','product_variants','categories','product_images','orders','order_items','order_status_history')
)
select t.relname as tabla, t.relrowsecurity as rls,
  (select string_agg(a.attname || ' ' || format_type(a.atttypid,a.atttypmod) ||
      case when a.attnotnull then ' NOT NULL' else '' end, ', ' order by a.attnum)
   from pg_attribute a where a.attrelid=t.oid and a.attnum>0 and not a.attisdropped) as columnas,
  (select string_agg(c.conname||' '||pg_get_constraintdef(c.oid), ' / ')
   from pg_constraint c where c.conrelid=t.oid) as restricciones,
  (select string_agg(tgname||' → '||tgfoid::regproc::text, ', ')
   from pg_trigger where tgrelid=t.oid and not tgisinternal) as triggers,
  (select string_agg(policyname||' '||cmd||' '||roles::text, ', ')
   from pg_policies where schemaname='public' and tablename=t.relname) as politicas,
  (select string_agg(grantee||' '||privilege_type, ', ') from information_schema.table_privileges
   where table_schema='public' and table_name=t.relname and grantee in ('anon','authenticated','PUBLIC')) as permisos
from tablas t order by t.relname;

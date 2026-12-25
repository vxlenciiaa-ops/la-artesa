-- Solo metadatos. Sin filas de negocio, cuerpos de función ni claves.
with objetos as (
  select 'politica' tipo, tablename||' / '||policyname nombre,
         concat_ws(' / ',cmd,roles::text,qual,with_check) detalle
  from pg_policies where schemaname='public' and tablename in
  ('orders','order_items','order_status_history','staff_members','product_variants','products','categories')
  union all
  select 'funcion',p.proname,concat_ws(' / ',pg_get_function_identity_arguments(p.oid),
         'definer='||p.prosecdef, 'anon='||has_function_privilege('anon',p.oid,'execute'),
         'authenticated='||has_function_privilege('authenticated',p.oid,'execute'),
         'service_role='||has_function_privilege('service_role',p.oid,'execute'))
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and (p.proname in ('consume_rate_limit','admin_update_order_status','add_initial_order_status_history') or p.proname like 'artesa_%')
  union all
  select 'esquema','public','CREATE anon='||has_schema_privilege('anon','public','CREATE')||
     ', authenticated='||has_schema_privilege('authenticated','public','CREATE')
  union all
  select 'obligatoria sin valor por defecto',table_name,column_name
  from information_schema.columns where table_schema='public' and table_name in
   ('orders','order_items','products','product_variants') and is_nullable='NO' and column_default is null and is_identity='NO'
)
select * from objetos order by tipo,nombre;

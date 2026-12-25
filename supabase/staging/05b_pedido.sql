-- Solo en pruebas, después de 05_inventario.sql. La API pública no puede invocar este RPC.
begin;
-- El trigger de historial puede usar nombres sin prefijo. Solo se admiten esquemas de confianza.
do $$ begin
  if has_schema_privilege('anon','public','CREATE') or has_schema_privilege('authenticated','public','CREATE') then
    raise exception 'Revisa permisos CREATE en public antes de continuar.';
  end if;
end $$;
create table artesa_stock.requests (
  request_id uuid primary key,
  order_id uuid unique references public.orders(id)
);
alter table artesa_stock.requests enable row level security;
revoke all on artesa_stock.requests from public, anon, authenticated;

create function public.artesa_create_order(
  p_request uuid, p_number text, p_hash text, p_customer jsonb, p_items jsonb
) returns text language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  item record;
  line record;
  amount numeric := 0;
  shipping numeric;
  snapshot jsonb := '[]'::jsonb;
  oid uuid;
begin
  if p_request is null or p_number is null or p_hash is null or length(p_hash)<>64
     or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 50
     or exists (select from unnest(array['name','email','phone','address','postalCode','city','province']) k
        where jsonb_typeof(p_customer->k) is distinct from 'string' or trim(p_customer->>k)='')
  then raise sqlstate 'LA400' using message='Datos incompletos'; end if;

  insert into artesa_stock.requests(request_id) values(p_request) on conflict do nothing;
  if not found then raise sqlstate 'LA409' using message='Solicitud ya procesada'; end if;

  -- Un formato por línea. Orden estable para que dos cestas inversas no se bloqueen entre sí.
  if exists (select from jsonb_array_elements(p_items) j group by (j->>'variant_id')::uuid having count(*)>1)
    then raise sqlstate 'LA400' using message='Formato repetido'; end if;
  for item in select * from jsonb_to_recordset(p_items)
    as i(variant_id uuid,quantity numeric,expected_price numeric) order by variant_id
  loop
    if item.quantity is null or item.quantity not between 1 and 99 or item.quantity<>trunc(item.quantity)
      then raise sqlstate 'LA400' using message='Cantidad incorrecta'; end if;
    select v.id,v.name,v.sku,v.price,v.approx_weight_grams,p.name as product_name into line
      from public.product_variants v join public.products p on p.id=v.product_id
      join public.categories c on c.id=p.category_id
      where v.id=item.variant_id and v.active and p.active and c.active
      for share of p,v,c;
    if not found or line.price is null or line.price<0 or line.price='NaN'::numeric
      then raise sqlstate 'LA410' using message='Formato no disponible'; end if;
    if item.expected_price is not null and item.expected_price<>line.price
      then raise sqlstate 'LA412' using message='Precio actualizado'; end if;
    amount:=amount+line.price*item.quantity;
    snapshot:=snapshot||jsonb_build_object('variant_id',line.id,'product_name',line.product_name,
      'variant_name',line.name,'sku',line.sku,'unit_price',line.price,'quantity',item.quantity,
      'approx_weight_grams',line.approx_weight_grams,'line_total',line.price*item.quantity);
  end loop;
  shipping:=case when amount=0 or amount>=60 then 0 else 5.90 end;
  insert into public.orders(order_number,tracking_token_hash,user_id,status,payment_status,
    customer_name,customer_email,customer_phone,shipping_address,subtotal,shipping_cost,total,currency)
    values(p_number,p_hash,null,'pending','pending',trim(p_customer->>'name'),lower(trim(p_customer->>'email')),
      trim(p_customer->>'phone'),jsonb_build_object('address',trim(p_customer->>'address'),
      'postal_code',trim(p_customer->>'postalCode'),'city',trim(p_customer->>'city'),
      'province',trim(p_customer->>'province'),'notes',case when jsonb_typeof(p_customer->'notes')='string'
        then trim(p_customer->>'notes') else '' end),amount,shipping,amount+shipping,'EUR') returning id into oid;

  -- El trigger artesa_hold reserva cada línea. Cualquier excepción revierte también pedido e historial.
  insert into public.order_items(order_id,variant_id,product_name,variant_name,sku,quantity,unit_price,approx_weight_grams,line_total)
    select oid,r.variant_id,r.product_name,r.variant_name,r.sku,r.quantity,r.unit_price,r.approx_weight_grams,r.line_total
    from jsonb_to_recordset(snapshot) as r(variant_id uuid,product_name text,variant_name text,sku text,
       quantity numeric,unit_price numeric,approx_weight_grams integer,line_total numeric) order by r.variant_id;
  update artesa_stock.requests set order_id=oid where request_id=p_request;
  return p_number;
end $$;
revoke all on function public.artesa_create_order(uuid,text,text,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.artesa_create_order(uuid,text,text,jsonb,jsonb) to service_role;
commit;

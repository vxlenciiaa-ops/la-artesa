-- Solo para una base de pruebas revisada. No aplicar automáticamente a producción.
begin;
create schema artesa_stock;
revoke all on schema artesa_stock from public, anon, authenticated;
create table artesa_stock.units (
  variant_id uuid primary key references public.product_variants(id),
  physical integer not null check (physical >= 0),
  soon boolean not null,
  revision bigint not null default 1
);
create table artesa_stock.holds (
  item_id uuid primary key references public.order_items(id),
  order_id uuid not null references public.orders(id),
  variant_id uuid not null references artesa_stock.units(variant_id),
  qty integer not null check(qty > 0),
  expires timestamptz not null,
  state text not null check(state in ('held','sold','released'))
);
create index on artesa_stock.holds(order_id);
create index on artesa_stock.holds(variant_id,expires) where state='held';
create table artesa_stock.movements (
  id bigint generated always as identity primary key,
  variant_id uuid not null references artesa_stock.units(variant_id),
  actor uuid default auth.uid(), order_id uuid, at_time timestamptz default clock_timestamp(),
  reason text not null, delta integer not null, balance integer not null, soon boolean not null
);
create index on artesa_stock.movements(variant_id,id desc);
alter table artesa_stock.units enable row level security;
alter table artesa_stock.holds enable row level security;
alter table artesa_stock.movements enable row level security;
revoke all on all tables in schema artesa_stock from public, anon, authenticated;

create function artesa_stock.check_admin() returns void language plpgsql security definer set search_path='' as $$
begin
  if not exists(select from public.staff_members where profile_id=auth.uid() and role='admin' and active)
    then raise exception 'Se requiere un administrador activo.'; end if;
end $$;

create function artesa_stock.reserved(v uuid, excluding uuid default null) returns integer
language sql volatile set search_path='' as $$
  select coalesce(sum(qty),0)::integer from artesa_stock.holds
    where variant_id=v and state='held' and expires>clock_timestamp() and item_id is distinct from excluding
$$;

create function public.artesa_available(ids uuid[]) returns table(variant_id uuid,available integer,soon boolean)
language sql security definer set search_path='' as $$
  select v.id,case when u.soon then 0 else u.physical-artesa_stock.reserved(v.id) end,u.soon
  from public.product_variants v join public.products p on p.id=v.product_id
  join artesa_stock.units u on u.variant_id=v.id
  join public.categories c on p.category_id=c.id
  where v.active and p.active and c.active and v.id=any(ids)
$$;

create function public.artesa_inventory() returns table(variant_id uuid,physical integer,reserved integer,soon boolean,revision bigint,history jsonb)
language plpgsql security definer set search_path='' as $$
begin
  perform artesa_stock.check_admin();
  return query select u.variant_id,u.physical,artesa_stock.reserved(u.variant_id),u.soon,u.revision,
    (select jsonb_agg(m order by m.id desc) from
      (select t.id,t.at_time,t.reason,t.delta,t.balance,t.soon from artesa_stock.movements t
        where t.variant_id=u.variant_id order by t.id desc limit 5) m)
  from artesa_stock.units u;
end $$;

-- Guarda la ficha y todos sus formatos en una sola transacción.
create function public.artesa_save_product(product_key uuid, info jsonb, formats jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  p public.products; v public.product_variants; u artesa_stock.units;
  f jsonb; k uuid; n integer; previous integer; upcoming boolean; reason text;
begin
  perform artesa_stock.check_admin();
  p:=jsonb_populate_record(null::public.products,info);
  if coalesce(trim(p.name),'')='' or coalesce(trim(p.slug),'')='' or
    not exists(select from public.categories where id=p.category_id and active) or
    coalesce(jsonb_array_length(formats),0)<1 then raise exception 'Revisa nombre, categoría y formatos.'; end if;
  if product_key is null then
    insert into public.products(name,slug,category_id,description,ingredients,allergens,origin,conservation_instructions,
      nutritional_info,features,image_url,video_url,active)
    values(p.name,p.slug,p.category_id,p.description,p.ingredients,p.allergens,p.origin,p.conservation_instructions,
      p.nutritional_info,p.features,p.image_url,p.video_url,coalesce(p.active,false)) returning id into product_key;
  else
    update public.products set name=p.name,slug=p.slug,category_id=p.category_id,description=p.description,
      ingredients=p.ingredients,allergens=p.allergens,origin=p.origin,conservation_instructions=p.conservation_instructions,
      nutritional_info=p.nutritional_info,features=p.features,image_url=coalesce(p.image_url,image_url),
      video_url=coalesce(p.video_url,video_url) where id=product_key;
    if not found then raise exception 'Producto no encontrado.'; end if;
    if exists(select from public.product_variants x where x.product_id=product_key and not exists
      (select from jsonb_array_elements(formats) j where (j->>'id')::uuid=x.id))
      then raise exception 'Los formatos han cambiado. Recarga la página.'; end if;
  end if;
  if exists(select from jsonb_array_elements(formats) j where j->>'id' is not null group by j->>'id' having count(*)>1)
    then raise exception 'No repitas un formato.'; end if;
  if (select count(distinct lower(trim(j->>'name'))) from jsonb_array_elements(formats) j)<>jsonb_array_length(formats)
    then raise exception 'Revisa los nombres de los formatos.'; end if;
  for f in select value from jsonb_array_elements(formats) order by value->>'id' loop
    v:=jsonb_populate_record(null::public.product_variants,f);
    n:=(f->>'physical')::integer; upcoming:=(f->>'soon')::boolean;
    if coalesce(trim(v.name),'')='' or coalesce(v.price,0)<=0 or (f->>'price')::numeric<>round((f->>'price')::numeric,2)
      or v.approx_weight_grams<=0 or n is null or n<0 or upcoming is null then raise exception 'Formato, precio, peso o unidades incorrectos.'; end if;
    if v.id is null then
      insert into public.product_variants(product_id,name,price,approx_weight_grams,active)
      values(product_key,v.name,v.price,v.approx_weight_grams,v.active) returning id into k;
    else
      k:=v.id;
      update public.product_variants set name=v.name,price=v.price,approx_weight_grams=v.approx_weight_grams,active=v.active
        where id=k and product_id=product_key;
      if not found then raise exception 'Formato no encontrado.'; end if;
    end if;
    select * into u from artesa_stock.units where variant_id=k for update;
    if coalesce(u.revision,0) is distinct from (f->>'revision')::bigint then
      raise exception 'El inventario ha cambiado. Recarga antes de guardar.'; end if;
    if n<artesa_stock.reserved(k) then raise exception 'Hay más unidades reservadas que existencias.'; end if;
    previous:=coalesce(u.physical,0);
    if u.variant_id is null or n<>previous or upcoming<>u.soon then
      reason:=case when u.variant_id is null then 'Alta de inventario' else trim(f->>'reason') end;
      if coalesce(reason,'')='' then raise exception 'Indica el motivo del ajuste.'; end if;
      insert into artesa_stock.units as a(variant_id,physical,soon) values(k,n,upcoming)
        on conflict(variant_id) do update set physical=n,soon=upcoming,revision=a.revision+1;
      insert into artesa_stock.movements(variant_id,reason,delta,balance,soon) values(k,reason,n-previous,n,upcoming);
    end if;
  end loop;
  return product_key;
end $$;

-- Las líneas se crean en el servidor, con el pedido pendiente y en la misma transacción.
create function artesa_stock.hold_line() returns trigger language plpgsql security definer set search_path='' as $$
declare u artesa_stock.units;
begin
  perform 1 from public.orders where id=new.order_id and status='pending' and payment_status='pending' for update;
  if not found then raise exception 'Pedido no válido para reserva.'; end if;
  if new.quantity is null or new.quantity<1 or new.quantity<>trunc(new.quantity) or new.quantity='NaN'::numeric
    then raise exception 'La cantidad debe ser un número entero de piezas.'; end if;
  select a.* into u from artesa_stock.units a join public.product_variants v on v.id=a.variant_id
    join public.products p on p.id=v.product_id join public.categories c on c.id=p.category_id
    where a.variant_id=new.variant_id and v.active and p.active and c.active for update of a;
  if not found or u.soon or new.quantity>u.physical-artesa_stock.reserved(new.variant_id)
    then raise sqlstate 'LA410' using message='No hay unidades suficientes para este formato.'; end if;
  insert into artesa_stock.holds(item_id,order_id,variant_id,qty,expires,state)
    values(new.id,new.order_id,new.variant_id,new.quantity,clock_timestamp()+interval '15 minutes','held');
  return new;
end $$;

create function artesa_stock.sync_order() returns trigger language plpgsql security definer set search_path='' as $$
declare h artesa_stock.holds; u artesa_stock.units;
begin
  for h in select * from artesa_stock.holds where order_id=new.id order by variant_id,item_id for update loop
    if h.state='sold' then continue; end if;
    select * into u from artesa_stock.units where variant_id=h.variant_id for update;
    if new.status in ('shipped','delivered') then
      raise exception 'Pasa primero por preparación con el pago confirmado.';
    elsif new.status='cancelled' or new.payment_status in ('failed','refunded') then
      update artesa_stock.holds set state='released' where item_id=h.item_id;
    elsif new.payment_status='paid' then
      if h.state<>'held' or (h.expires<=clock_timestamp() and
        (u.soon or u.physical-artesa_stock.reserved(h.variant_id,h.item_id)<h.qty))
        then raise exception 'Reserva sin unidades. Revisar pedido antes de continuar.'; end if;
      if new.status='preparing' then
        update artesa_stock.units set physical=physical-h.qty,revision=revision+1 where variant_id=h.variant_id;
        update artesa_stock.holds set state='sold' where item_id=h.item_id;
        insert into artesa_stock.movements(variant_id,order_id,reason,delta,balance,soon)
          values(h.variant_id,new.id,'Pedido pagado en preparación',-h.qty,u.physical-h.qty,u.soon);
      else
        update artesa_stock.holds set expires='infinity' where item_id=h.item_id;
      end if;
    elsif old.payment_status='paid' then
      update artesa_stock.holds set state='released' where item_id=h.item_id;
    end if;
  end loop;
  return new;
end $$;

revoke all on all functions in schema artesa_stock from public,anon,authenticated;
revoke all on function public.artesa_available(uuid[]), public.artesa_inventory(), public.artesa_save_product(uuid,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.artesa_available(uuid[]) to anon,authenticated;
grant execute on function public.artesa_inventory(), public.artesa_save_product(uuid,jsonb,jsonb) to authenticated;
create trigger artesa_hold after insert on public.order_items for each row execute function artesa_stock.hold_line();
create trigger artesa_sync after update of status,payment_status on public.orders for each row execute function artesa_stock.sync_order();
commit;

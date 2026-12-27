-- Solo la-artesa-test. No procesa pedidos antiguos.
begin;
do $$ begin
 if to_regclass('public.recipes') is null or to_regclass('artesa_stock.requests') is null
 or to_regprocedure('public.artesa_create_order(uuid,text,text,jsonb,jsonb)') is null then
   raise exception 'Se requiere la base TEST con los bloques 05C a 07.';
 end if;
end $$;

create table artesa_stock.confirmations (
 order_id uuid primary key references public.orders(id) on delete cascade,
 created_at timestamptz not null default now(),
 sealed text,
 attempts integer not null default 0,
 lease uuid, retry_at timestamptz not null default now(),
 accepted_at timestamptz, resend_id text, last_error text
);
alter table artesa_stock.confirmations enable row level security;
revoke all on artesa_stock.confirmations from public,anon,authenticated;
create index pending_confirmation on artesa_stock.confirmations(retry_at) where sealed is not null;

-- La misma transacción confirma los datos, reserva las unidades y crea el aviso.
create function public.artesa_order_mail(p_request uuid,p_number text,p_hash text,p_customer jsonb,p_items jsonb,p_sealed text)
returns text language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare n text;
begin
 if p_sealed is null or p_sealed !~ '^[0-9a-f]{184}$' then raise exception 'Código cifrado inválido'; end if;
 n:=public.artesa_create_order(p_request,p_number,p_hash,p_customer,p_items);
 insert into artesa_stock.confirmations(order_id,sealed)
 values ((select order_id from artesa_stock.requests where request_id=p_request),p_sealed);
 return n;
end $$;

create function public.artesa_mail_take(p_number text)
returns jsonb language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare task artesa_stock.confirmations;
begin
 -- Reintentar solo dentro del margen de idempotencia de Resend.
 update artesa_stock.confirmations set sealed=null,lease=null,last_error='expired'
 where sealed is not null and created_at<=now()-interval '23 hours';
 select c.* into task from artesa_stock.confirmations c join public.orders o on o.id=c.order_id
 where c.sealed is not null and c.retry_at<=now() and c.attempts<8
 and (p_number is null or o.order_number=p_number)
 order by c.created_at limit 1 for update of c skip locked;
 if not found then return null; end if;
 update artesa_stock.confirmations set attempts=attempts+1,lease=gen_random_uuid(),retry_at=now()+interval '60 seconds'
 where order_id=task.order_id returning * into task;
 return (select jsonb_build_object('id',o.id,'number',o.order_number,'lease',task.lease,'sealed',task.sealed,
 'subtotal',o.subtotal,'shipping',o.shipping_cost,'total',o.total,'token_hash',o.tracking_token_hash,
 'lines',(select jsonb_agg(jsonb_build_object('name',i.product_name,'format',i.variant_name,
 'quantity',i.quantity,'unit',i.unit_price,'amount',i.line_total) order by i.id)
 from public.order_items i where i.order_id=o.id))
 from public.orders o where o.id=task.order_id);
end $$;

create function public.artesa_mail_finish(p_id uuid,p_lease uuid,p_resend text,p_error text)
returns boolean language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
 if p_resend is not null and length(p_resend) not between 1 and 128 then raise exception 'Identificador inválido'; end if;
 update artesa_stock.confirmations set lease=null,resend_id=p_resend,
 accepted_at=case when p_resend is not null then now() end,
 sealed=case when p_resend is null then sealed end,
 last_error=case when p_resend is null then left(p_error,40) end,
 retry_at=now()+interval '2 minutes'
 where order_id=p_id and lease=p_lease and sealed is not null;
 return found;
end $$;

revoke all on function public.artesa_order_mail(uuid,text,text,jsonb,jsonb,text),public.artesa_mail_take(text),
 public.artesa_mail_finish(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.artesa_order_mail(uuid,text,text,jsonb,jsonb,text),public.artesa_mail_take(text),
 public.artesa_mail_finish(uuid,uuid,text,text) to service_role;
commit;
select 'CORREOS TEST LISTOS' resultado,count(*) avisos from artesa_stock.confirmations;

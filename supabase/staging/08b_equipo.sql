-- Solo la-artesa-test, después de 08A. No se encolan pedidos históricos.
begin;
do $$ begin
 if to_regclass('artesa_stock.confirmations') is null then raise exception 'Se requiere 08A'; end if;
end $$;

create table artesa_stock.team_notices (
 order_id uuid primary key references public.orders(id) on delete cascade,
 created_at timestamptz not null default now(), attempts integer not null default 0,
 lease uuid, retry_at timestamptz not null default now(),
 accepted_at timestamptz, resend_id text, last_error text, payload jsonb
);
alter table artesa_stock.team_notices enable row level security;
revoke all on artesa_stock.team_notices from public,anon,authenticated;
create index pending_team_notice on artesa_stock.team_notices(retry_at) where payload is not null;

-- Capturar los datos originales una vez para reproducir el mismo PDF en los reintentos.
create function artesa_stock.queue_team_notice() returns trigger
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
 insert into artesa_stock.team_notices(order_id,payload)
 select o.id,jsonb_build_object('number',o.order_number,'date',to_char(o.created_at at time zone 'Europe/Madrid','DD/MM/YYYY HH24:MI'),
   'name',o.customer_name,'phone',o.customer_phone,'address',o.shipping_address->>'address',
   'postal',o.shipping_address->>'postal_code','city',o.shipping_address->>'city',
   'province',o.shipping_address->>'province','notes',o.shipping_address->>'notes',
   'total',o.total,'lines',(select jsonb_agg(jsonb_build_object(
   'name',i.product_name,'format',i.variant_name,'sku',i.sku,'weight',i.approx_weight_grams,
   'quantity',i.quantity) order by i.id) from public.order_items i where i.order_id=o.id))
 from public.orders o where o.id=new.order_id;
 return new;
end $$;
revoke all on function artesa_stock.queue_team_notice() from public,anon,authenticated;
create trigger team_after_confirm after insert on artesa_stock.confirmations
 for each row execute function artesa_stock.queue_team_notice();

create function public.artesa_team_take(p_number text)
returns jsonb language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare task artesa_stock.team_notices;
begin
 update artesa_stock.team_notices set payload=null,lease=null,last_error='expired'
 where payload is not null and created_at<=now()-interval '23 hours';
 select * into task from artesa_stock.team_notices c
 where c.payload is not null and c.retry_at<=now() and c.attempts<8
 and (p_number is null or c.payload->>'number'=p_number)
 order by c.created_at limit 1 for update skip locked;
 if not found then return null; end if;
 update artesa_stock.team_notices set attempts=attempts+1,lease=gen_random_uuid(),retry_at=now()+interval '60 seconds'
 where order_id=task.order_id returning * into task;
 return task.payload||jsonb_build_object('id',task.order_id,'lease',task.lease);
end $$;

create function public.artesa_team_finish(p_id uuid,p_lease uuid,p_resend text,p_error text)
returns boolean language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
 if p_resend is not null and length(p_resend) not between 1 and 128 then raise exception 'Identificador inválido'; end if;
 update artesa_stock.team_notices set lease=null,resend_id=p_resend,
 accepted_at=case when p_resend is not null then now() end,
 payload=case when p_resend is null then payload end,
 last_error=case when p_resend is null then left(p_error,40) end,
 retry_at=now()+interval '2 minutes'
 where order_id=p_id and lease=p_lease and payload is not null;
 return found;
end $$;
revoke all on function public.artesa_team_take(text),public.artesa_team_finish(uuid,uuid,text,text)
 from public,anon,authenticated;
grant execute on function public.artesa_team_take(text),public.artesa_team_finish(uuid,uuid,text,text) to service_role;
commit;
select 'AVISOS EQUIPO TEST LISTOS' resultado,count(*) avisos from artesa_stock.team_notices;

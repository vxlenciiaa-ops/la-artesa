-- 08C · Solo la-artesa-test. Sin envíos retroactivos ni cambios sobre el pago.
begin;
do $$ begin
 if to_regclass('artesa_stock.team_notices') is null then raise exception 'Se requiere 08B'; end if;
end $$;
create table artesa_stock.status_notices(
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id) on delete cascade,
 status text not null, created_at timestamptz not null default clock_timestamp(),
 attempts integer not null default 0, lease uuid, retry_at timestamptz not null default clock_timestamp(),
 accepted_at timestamptz, resend_id text, last_error text, closed_reason text
);
alter table artesa_stock.status_notices enable row level security;
revoke all on artesa_stock.status_notices from public,anon,authenticated;
create unique index status_current on artesa_stock.status_notices(order_id)
 where accepted_at is null and closed_reason is null;
create index status_ready on artesa_stock.status_notices(retry_at)
 where accepted_at is null and closed_reason is null;

create function artesa_stock.queue_status_notice() returns trigger
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
 -- No reintentar un aviso antiguo cuando el pedido ya ha avanzado.
 update artesa_stock.status_notices set closed_reason='superseded'
 where order_id=new.id and accepted_at is null and closed_reason is null;
 insert into artesa_stock.status_notices(order_id,status) values(new.id,new.status);
 return new;
end $$;
revoke all on function artesa_stock.queue_status_notice() from public,anon,authenticated;
create trigger artesa_status_mail after update of status on public.orders
 for each row when(old.status is distinct from new.status)
 execute function artesa_stock.queue_status_notice();

create function public.artesa_status_take(p_order uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare task artesa_stock.status_notices; num text;
begin
 update artesa_stock.status_notices set closed_reason='expired',lease=null
 where accepted_at is null and closed_reason is null and retry_at<=clock_timestamp()
 and (attempts>=8 or created_at<=clock_timestamp()-interval '23 hours');
 select c.* into task from artesa_stock.status_notices c join public.orders o on o.id=c.order_id
 where c.accepted_at is null and c.closed_reason is null and c.retry_at<=clock_timestamp()
 and c.status=o.status and (p_order is null or c.order_id=p_order)
 order by c.created_at limit 1 for update of c skip locked;
 if not found then return null; end if;
 select order_number into num from public.orders where id=task.order_id;
 update artesa_stock.status_notices set attempts=attempts+1,lease=gen_random_uuid(),
 retry_at=clock_timestamp()+interval '60 seconds' where id=task.id returning * into task;
 return jsonb_build_object('id',task.id,'lease',task.lease,'number',num,'status',task.status,
   'date',to_char(task.created_at at time zone 'Europe/Madrid','DD/MM/YYYY HH24:MI'));
end $$;

create function public.artesa_status_finish(p_id uuid,p_lease uuid,p_resend text,p_error text)
returns boolean language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
 if p_resend is not null and length(p_resend) not between 1 and 128 then raise exception 'Identificador inválido'; end if;
 update artesa_stock.status_notices set lease=null,resend_id=p_resend,
 accepted_at=case when p_resend is not null then clock_timestamp() end,
 last_error=case when p_resend is null then left(p_error,40) end,
 retry_at=clock_timestamp()+interval '2 minutes'
 where id=p_id and lease=p_lease and accepted_at is null;
 return found;
end $$;
revoke all on function public.artesa_status_take(uuid),public.artesa_status_finish(uuid,uuid,text,text)
 from public,anon,authenticated;
grant execute on function public.artesa_status_take(uuid),public.artesa_status_finish(uuid,uuid,text,text) to service_role;
commit;
select 'ESTADOS TEST LISTOS' resultado,count(*) avisos from artesa_stock.status_notices;

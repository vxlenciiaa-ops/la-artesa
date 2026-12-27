-- 08D · Solo la-artesa-test. El código de compra no se cambia.
begin;
do $$ begin
 if to_regclass('artesa_stock.status_notices') is null then raise exception 'Se requiere 08C'; end if;
end $$;

create table artesa_stock.tracking_access(
 digest text primary key check (digest ~ '^[0-9a-f]{64}$'),
 order_id uuid not null references public.orders(id) on delete cascade,
 expires_at timestamptz not null default clock_timestamp()+interval '15 minutes',
 accepted boolean not null default false
);
alter table artesa_stock.tracking_access enable row level security;
revoke all on artesa_stock.tracking_access from public,anon,authenticated;
create index tracking_expiration on artesa_stock.tracking_access(expires_at);

create function public.artesa_link_issue(p_number text,p_email text,p_digest text)
returns boolean language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare oid uuid;
begin
 delete from artesa_stock.tracking_access where expires_at<=clock_timestamp();
 select id into oid from public.orders where order_number=p_number and lower(trim(customer_email))=lower(trim(p_email))
 and length(trim(p_email))>0;
 if oid is null then return false; end if;
 if not public.consume_rate_limit('tracking-link:'||oid::text,3,900) then return false; end if;
 insert into artesa_stock.tracking_access(digest,order_id) values(p_digest,oid);
 return true;
end $$;

create function public.artesa_link_finish(p_digest text,p_accepted boolean)
returns void language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
 if p_accepted then
  update artesa_stock.tracking_access set accepted=true where digest=p_digest;
 else
  delete from artesa_stock.tracking_access where digest=p_digest;
 end if;
end $$;

-- El canje se hace en una sola transacción. No devuelve nombres, datos de contacto,
-- direcciones, notas, identificadores internos ni códigos de acceso.
create function public.artesa_read_tracking(p_number text,p_digest text)
returns jsonb language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare oid uuid;
begin
 if p_number is null then
  delete from artesa_stock.tracking_access where digest=p_digest and expires_at>clock_timestamp()
  returning order_id into oid;
 else
  select id into oid from public.orders where order_number=p_number and tracking_token_hash=p_digest;
 end if;
 if oid is null then return null; end if;
 return (select jsonb_build_object('order_number',o.order_number,'status',o.status,'created_at',o.created_at,
   'history',coalesce((select jsonb_agg(jsonb_build_object('status',h.status,'created_at',h.created_at)
    order by h.created_at,h.id) from public.order_status_history h where h.order_id=o.id),'[]'::jsonb))
   from public.orders o where o.id=oid);
end $$;
revoke all on function public.artesa_link_issue(text,text,text),public.artesa_link_finish(text,boolean),
 public.artesa_read_tracking(text,text) from public,anon,authenticated;
grant execute on function public.artesa_link_issue(text,text,text),public.artesa_link_finish(text,boolean),
 public.artesa_read_tracking(text,text) to service_role;
notify pgrst,'reload schema';
commit;
select 'ACCESO TEST LISTO' resultado,count(*) enlaces from artesa_stock.tracking_access;

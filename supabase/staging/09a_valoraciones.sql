-- La Artesa · 09A. Solo TEST después de 08D. Sin publicación pública.
begin;
create table artesa_stock.reviews (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id),
 product_id uuid not null references public.products(id),
 stars smallint not null check (stars between 1 and 5),
 comment text not null check (length(comment)<=1000),
 created_at timestamptz not null default now(),
 unique(order_id, product_id)
);
create table artesa_stock.review_sessions (
 digest text primary key check (digest ~ '^[0-9a-f]{64}$'),
 order_id uuid not null references public.orders(id) on delete cascade,
 expires_at timestamptz not null default clock_timestamp()+interval '30 minutes'
);
create index review_expiration on artesa_stock.review_sessions(expires_at);
alter table artesa_stock.reviews enable row level security;
alter table artesa_stock.review_sessions enable row level security;
revoke all on artesa_stock.reviews,artesa_stock.review_sessions from public,anon,authenticated;

-- El acceso original o el enlace se verifica y consume dentro de esta transacción.
create function public.artesa_tracking_reviews(p_number text,p_digest text,p_session text)
returns jsonb language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare result jsonb; oid uuid; items jsonb;
begin
 result:=public.artesa_read_tracking(p_number,p_digest);
 if result is null or result->>'status'<>'delivered' then return result; end if;
 select id into oid from public.orders where order_number=result->>'order_number'
   and payment_status='paid' and status='delivered';
 if oid is null then return result; end if;
 select jsonb_agg(jsonb_build_object('id',p.id,'name',p.label,'reviewed',r.id is not null) order by p.label,p.id)
 into items from (
   select v.product_id id,min(i.product_name) label from public.order_items i
   join public.product_variants v on v.id=i.variant_id
   where i.order_id=oid group by v.product_id
 ) p left join artesa_stock.reviews r on r.order_id=oid and r.product_id=p.id;
 if items is null then return result; end if;
 delete from artesa_stock.review_sessions where expires_at<=clock_timestamp();
 insert into artesa_stock.review_sessions(digest,order_id) values(p_session,oid);
 return result || jsonb_build_object('review_products',items);
end $$;

create function public.artesa_review_submit(p_session text,p_product uuid,p_stars integer,p_comment text)
returns text language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare oid uuid;
begin
 if p_stars is null or p_stars not between 1 and 5 or p_comment is null or length(p_comment)>1000
 then return 'invalid'; end if;
 select o.id into oid from artesa_stock.review_sessions s join public.orders o on o.id=s.order_id
 where s.digest=p_session and s.expires_at>clock_timestamp() and o.status='delivered'
 and o.payment_status='paid' and exists(
   select from public.order_items i join public.product_variants v on v.id=i.variant_id
   where i.order_id=o.id and v.product_id=p_product
 ) for update of o;
 if oid is null then return 'unavailable'; end if;
 insert into artesa_stock.reviews(order_id,product_id,stars,comment)
 values(oid,p_product,p_stars,trim(p_comment)) on conflict(order_id,product_id) do nothing;
 if not found then return 'duplicate'; end if;
 return 'saved';
end $$;
revoke all on function public.artesa_tracking_reviews(text,text,text),public.artesa_review_submit(text,uuid,integer,text)
 from public,anon,authenticated;
grant execute on function public.artesa_tracking_reviews(text,text,text),public.artesa_review_submit(text,uuid,integer,text)
 to service_role;
notify pgrst,'reload schema';
commit;
select 'VALORACIONES TEST LISTAS' resultado,count(*) valoraciones from artesa_stock.reviews;

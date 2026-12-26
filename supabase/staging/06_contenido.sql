-- La Artesa · Bloque 06. Solo en la-artesa-test tras el Bloque 05C.
begin;
do $$
begin
 if to_regclass('artesa_stock.requests') is null or to_regclass('artesa_stock.rate_limits') is null
    or to_regprocedure('public.is_admin()') is null or to_regclass('public.site_content') is not null then
   raise exception 'Se requiere la base TEST 05C sin el bloque 06 instalado.';
 end if;
end $$;

create table public.site_content (
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('historia','equipo','obrador','faq','instagram','facebook','tiktok')),
 topic text not null default '' check(length(topic)<=64),
 title text not null default '' check(length(title)<=180),
 body text not null default '' check(length(body)<=5000),
 image_path text check(image_path ~ '^[0-9a-f-]{36}[.](jpg|png|webp)$'),
 alt text not null default '' check(length(alt)<=200),
 position integer not null default 0 check(position between 0 and 9999),
 published boolean not null default false,
 check(not published or (btrim(body)<>'' and
    (kind in ('instagram','facebook','tiktok') or btrim(title)<>'') and
    (kind<>'faq' or btrim(topic)<>'') and (image_path is null or btrim(alt)<>''))),
 check(image_path is null or kind in ('historia','equipo','obrador')),
 check(kind not in ('instagram','facebook','tiktok') or body='' or
    (kind='instagram' and body ~ '^https://(www[.])?instagram[.]com/[a-zA-Z0-9_.]+/?$') or
    (kind='facebook' and body ~ '^https://(www[.])?facebook[.]com/[a-zA-Z0-9_.-]+/?$') or
    (kind='tiktok' and body ~ '^https://(www[.])?tiktok[.]com/@[a-zA-Z0-9_.]+/?$'))
);
create unique index content_single on public.site_content(kind) where kind<>'faq';
alter table public.site_content enable row level security;
revoke all on public.site_content from public,anon,authenticated;
grant select on public.site_content to anon,authenticated;
grant insert,update,delete on public.site_content to authenticated;
create policy published_read on public.site_content for select to anon,authenticated using(published);
create policy content_team on public.site_content for all to authenticated
 using ((select public.is_admin())) with check ((select public.is_admin()));

insert into public.site_content(kind,title,body,published) values
 ('historia','Las cosas buenas llevan su tiempo.','Somos una empresa familiar dedicada a elaborar embutidos con el cuidado y la tradición de siempre.',true),
 ('equipo','','',false),('obrador','','',false),('instagram','','',false),('facebook','','',false),('tiktok','','',false);
insert into public.site_content(kind,topic,title,body,position,published) values
 ('faq','Productos','¿Los productos y precios son reales?','Esta tienda está en pruebas. Los productos y precios de demostración no representan una oferta de venta.',10,true),
 ('faq','Productos','¿Cómo se conservan los embutidos?','Consulta la información de conservación de cada formato en su etiqueta.',20,true),
 ('faq','Pedidos','¿Puedo completar una compra?','Al confirmar se registra un pedido de prueba pendiente de pago. No se realiza ningún cobro ni envío. Usa solo datos ficticios.',30,true),
 ('faq','Envíos','¿A qué lugares se realizan envíos?','Las zonas de envío están pendientes de confirmación. Esta demostración no prepara ni envía paquetes.',40,true),
 ('faq','Envíos','¿Cuánto cuesta el envío?','En esta demostración, el envío aparece como 5,90 € y es gratuito a partir de 60 €. Son importes ficticios y no representan tarifas reales.',50,true),
 ('faq','Contacto','¿Cómo puedo contactar con La Artesa?','El formulario de prueba guarda mensajes en la bandeja privada del panel. Usa solo datos ficticios.',60,true);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('artesa-content','artesa-content',false,5242880,array['image/jpeg','image/webp','image/png']);
create policy artesa_photo_read on storage.objects for select to anon,authenticated using(
 bucket_id='artesa-content' and exists(select from public.site_content c where c.image_path=storage.objects.name and c.published));
create policy artesa_photo_admin on storage.objects for all to authenticated
 using(bucket_id='artesa-content' and (select public.is_admin()))
 with check(bucket_id='artesa-content' and (select public.is_admin()));

create table public.contact_messages(
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 sender text not null check(length(btrim(sender)) between 1 and 100),
 email text not null check(length(email)<=254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
 topic text not null check(topic in ('Productos','Envíos','Pedidos','Otro asunto')),
 message text not null check(length(btrim(message)) between 1 and 3000),
 state text not null default 'nuevo' check(state in ('nuevo','leido','archivado'))
);
create index contact_time on public.contact_messages(created_at desc);
alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from public,anon,authenticated;
grant select on public.contact_messages to authenticated;
grant update(state) on public.contact_messages to authenticated;
create policy inbox_read on public.contact_messages for select to authenticated using((select public.is_admin()));
create policy inbox_state on public.contact_messages for update to authenticated using((select public.is_admin())) with check((select public.is_admin()));

-- Sin lectura pública, sin envío de correos y sin guardar la IP en la bandeja.
create function public.artesa_contact(p_sender text,p_email text,p_topic text,p_message text)
returns boolean language plpgsql security definer set search_path='' as $$
declare
 h jsonb:=coalesce(nullif(current_setting('request.headers',true),''),'{}')::jsonb;
 origin text:=coalesce(h->>'cf-connecting-ip',split_part(h->>'x-forwarded-for',',',1),h->>'x-real-ip','test');
begin
 if not public.consume_rate_limit('contact:'||md5(origin),5,900) then return false; end if;
 insert into public.contact_messages(sender,email,topic,message)
 values(trim(p_sender),lower(trim(p_email)),p_topic,trim(p_message));
 return true;
end $$;
revoke all on function public.artesa_contact(text,text,text,text) from public,anon,authenticated;
grant execute on function public.artesa_contact(text,text,text,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
select 'CONTENIDO TEST LISTO' as resultado,
 (select count(*) from public.site_content where kind='faq') as preguntas,
 (select count(*) from public.contact_messages) as mensajes;

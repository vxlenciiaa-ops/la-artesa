-- La Artesa · Bloque 07. Solo en la-artesa-test tras el Bloque 06.
begin;
do $$
begin
 if to_regclass('public.site_content') is null or not exists
    (select from storage.buckets where id='artesa-content' and not public) then
   raise exception 'Se requiere la base TEST con el bloque 06 instalado.';
 end if;
end $$;

create table public.recipes (
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(btrim(title)) between 1 and 150),
 ingredients text not null default '' check(length(ingredients)<=4000),
 steps text not null default '' check(length(steps)<=8000),
 prep_minutes integer check(prep_minutes between 1 and 10080),
 cook_minutes integer check(cook_minutes between 0 and 10080),
 image_path text check(image_path ~ '^[0-9a-f-]{36}[.](jpg|png|webp)$'),
 alt text not null default '' check(length(alt)<=200),
 product_ids uuid[] not null default '{}',
 approved boolean not null default false,
 published boolean not null default false,
 created_at timestamptz not null default now(),
 check(not published or (approved and ingredients ~ '[^[:space:]]' and steps ~ '[^[:space:]]'
   and prep_minutes is not null and cook_minutes is not null
   and (image_path is null or alt ~ '[^[:space:]]')))
);
alter table public.recipes enable row level security;
revoke all on public.recipes from public,anon,authenticated;
grant select on public.recipes to anon,authenticated;
grant insert,update on public.recipes to authenticated;
create policy recipes_read on public.recipes for select to anon,authenticated using (published);
create policy recipes_admin on public.recipes for all to authenticated
 using ((select public.is_admin())) with check ((select public.is_admin()));
create policy recipes_photo on storage.objects for select to anon,authenticated using (
 bucket_id='artesa-content' and exists(select from public.recipes r where r.published and r.image_path=storage.objects.name));
insert into public.recipes(title,ingredients) values ('Tasajo de venado','Tasajo de venado');
commit;
select 'RECETAS TEST LISTAS' resultado,count(*) filter(where not published) borradores,
 count(*) filter(where published) publicadas from public.recipes;

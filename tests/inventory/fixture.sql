-- Base local VACÍA exclusivamente. Este no es el esquema de producción.
create role anon;
create role authenticated;
create schema auth;
create function auth.uid() returns uuid language sql as $$ select current_setting('fixture.uid',true)::uuid $$;
create table staff_members(profile_id uuid,role text,active boolean);
create table categories(id uuid primary key default gen_random_uuid(),active boolean);
create table products(id uuid primary key default gen_random_uuid(),name text,slug text unique,category_id uuid references categories,
description text,ingredients text,allergens text[],origin text,conservation_instructions text,nutritional_info jsonb,features text[],image_url text,video_url text,active boolean);
create table product_variants(id uuid primary key default gen_random_uuid(),product_id uuid references products,name text,price numeric(10,2),approx_weight_grams integer,active boolean);
create table orders(id uuid primary key default gen_random_uuid(),status text default 'pending',payment_status text default 'pending');
create table order_items(id uuid primary key default gen_random_uuid(),order_id uuid references orders,variant_id uuid references product_variants,quantity numeric(10,3) not null check (quantity>0));

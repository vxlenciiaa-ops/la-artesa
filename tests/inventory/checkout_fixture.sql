-- Ampliación de la base desechable tras check.py.
create role service_role;
alter table product_variants add column sku text;
alter table orders add column order_number text unique, add column tracking_token_hash text,
 add column user_id uuid, add column customer_name text, add column customer_email text, add column customer_phone text,
 add column shipping_address jsonb, add column subtotal numeric(10,2), add column shipping_cost numeric(10,2),
 add column total numeric(10,2), add column currency text;
alter table order_items add column product_name text, add column variant_name text, add column sku text,
 add column unit_price numeric(10,2), add column approx_weight_grams integer, add column line_total numeric(10,2);
create table order_status_history(order_id uuid references orders,status text);
create function initial_history() returns trigger language plpgsql as $$
begin insert into order_status_history values(new.id,new.status); return new; end $$;
create trigger trigger_initial_order_history after insert on orders for each row execute function initial_history();

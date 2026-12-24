-- ============================================================
--  Direct UPI payments and order records.
--  Run AFTER 01_setup.sql: SQL Editor > New query > paste ALL > Run.
--  Safe to run again.
-- ============================================================
begin;

-- ---------- UPI settings (one row) ----------
create table if not exists public.payment_settings (
  id              integer primary key default 1 check (id = 1),
  upi_enabled     boolean not null default false,
  upi_id          text not null default '' check (upi_id = '' or upi_id ~ '^[A-Za-z0-9._-]{2,}@[A-Za-z][A-Za-z0-9.-]+$'),
  upi_name        text not null default '' check (length(upi_name) <= 60),
  qr_image        text check (qr_image is null or qr_image ~ '^https?://'),
  instructions    text not null default '',
  delivery_charge numeric(10,2) not null default 0 check (delivery_charge >= 0),
  updated_at      timestamptz not null default now(),
  constraint upi_needs_details check (not upi_enabled or (upi_id <> '' and upi_name <> ''))
);
insert into public.payment_settings (id) values (1) on conflict (id) do nothing;

-- ---------- Orders ----------
create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  order_no        text not null unique,
  access_token    uuid not null default gen_random_uuid() unique,  -- known only to the buyer
  request_id      uuid not null unique,                            -- stops double orders
  customer_name   text not null,
  phone           text not null,
  address         text not null,
  pincode         text not null,
  note            text not null default '',
  subtotal        numeric(12,2) not null,
  delivery_charge numeric(12,2) not null default 0,
  total           numeric(12,2) not null check (total > 0),
  payment_method  text not null default 'upi' check (payment_method in ('upi','gateway')),
  payment_status  text not null default 'pending_verification'
                  check (payment_status in ('pending_verification','verified','rejected')),
  order_status    text not null default 'new'
                  check (order_status in ('new','confirmed','processing','shipped','delivered','cancelled')),
  utr             text check (utr is null or utr ~ '^[A-Z0-9]{10,35}$'),
  screenshot_path text,
  submitted_at    timestamptz,     -- when the buyer sent the reference or screenshot
  verified_at     timestamptz,
  verified_by     uuid,
  admin_note      text not null default '' check (length(admin_note) <= 1000),
  created_at      timestamptz not null default now()
);
-- The same transaction ID cannot be used for two orders.
create unique index if not exists orders_utr_once on public.orders (utr) where utr is not null and payment_status <> 'rejected';
create index if not exists orders_recent on public.orders (created_at desc);
create index if not exists orders_phone on public.orders (phone, created_at);

create table if not exists public.order_items (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders(id) on delete cascade,
  product_id  uuid references public.products(id) on delete set null,
  sku         text not null,
  name        text not null,          -- copied at order time, so later edits do not change old orders
  image       text not null default '',
  description text not null default '',
  options     jsonb not null default '{}',   -- room for colour / customisation later
  unit_price  numeric(10,2) not null,
  qty         integer not null check (qty between 1 and 99)
);
create index if not exists order_items_order on public.order_items (order_id);

-- Records who verified and when. A buyer can never set these.
create or replace function public.order_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.payment_status is distinct from old.payment_status then
    if old.payment_method = 'gateway' and current_user = 'authenticated' then
      raise exception 'Gateway payments are confirmed by the gateway only.';
    end if;
    new.verified_at := case when new.payment_status = 'verified' then now() end;
    new.verified_by := case when new.payment_status = 'verified' then auth.uid() end;
  end if;
  return new;
end $$;
drop trigger if exists order_guard on public.orders;
create trigger order_guard before update on public.orders for each row execute function public.order_guard();

-- ---------- Buyer actions. Prices come from the database, never from the browser. ----------
create or replace function public.create_upi_order(p_request_id uuid, p_customer jsonb, p_items jsonb)
returns json language plpgsql security definer set search_path = '' as $$
declare
  v_settings public.payment_settings;
  v_order    public.orders;
  v_item     record;
  v_product  public.products;
  v_lines    jsonb := '[]';
  v_subtotal numeric(12,2) := 0;
  v_free     integer;
  v_delivery numeric(12,2) := 0;
  v_name     text := trim(coalesce(p_customer->>'name', ''));
  v_phone    text := right(regexp_replace(coalesce(p_customer->>'phone', ''), '[^0-9]', '', 'g'), 10);
  v_address  text := trim(coalesce(p_customer->>'address', ''));
  v_pin      text := trim(coalesce(p_customer->>'pincode', ''));
  v_note     text := left(trim(coalesce(p_customer->>'note', '')), 500);
begin
  -- A repeated tap returns the order already made.
  select * into v_order from public.orders where request_id = p_request_id;
  if not found then
    select * into v_settings from public.payment_settings where id = 1;
    if not coalesce(v_settings.upi_enabled, false) then raise exception 'UPI payment is not available right now.'; end if;
    if length(v_name) not between 2 and 80 or v_phone !~ '^[6-9][0-9]{9}$'
       or length(v_address) not between 10 and 500 or v_pin !~ '^[1-9][0-9]{5}$' then
      raise exception 'Please check your delivery details.';
    end if;
    if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 30 then
      raise exception 'Your cart is empty.';
    end if;
    -- Simple protection against junk orders.
    if (select count(*) from public.orders where phone = v_phone and created_at > now() - interval '1 hour') >= 5
       or (select count(*) from public.orders where created_at > now() - interval '1 hour') >= 100 then
      raise exception 'Too many orders just now. Please order on WhatsApp instead.';
    end if;

    for v_item in
      select x->>'slug' as slug, sum((x->>'qty')::integer) as qty from jsonb_array_elements(p_items) x group by 1
    loop
      select * into v_product from public.products where slug = v_item.slug and published;
      if not found then raise exception 'A product in your cart is no longer available.'; end if;
      if v_product.stock_status = 'sold_out' or v_product.stock_quantity = 0 then
        raise exception '% is sold out.', v_product.name;
      end if;
      if v_product.stock_quantity is not null and v_item.qty > v_product.stock_quantity then
        raise exception 'Only % of % left.', v_product.stock_quantity, v_product.name;
      end if;
      if v_product.price is null then raise exception '% has no price yet. Please order it on WhatsApp.', v_product.name; end if;
      if v_item.qty is null or v_item.qty not between 1 and 99 then raise exception 'Check the quantity of %.', v_product.name; end if;
      v_subtotal := v_subtotal + v_product.price * v_item.qty;
      v_lines := v_lines || jsonb_build_object('product_id', v_product.id, 'sku', v_product.sku, 'name', v_product.name,
        'image', v_product.main_image, 'description', v_product.description, 'unit_price', v_product.price, 'qty', v_item.qty);
    end loop;

    select free_shipping_above into v_free from public.store_settings where id = 1;
    if not (coalesce(v_free, 0) > 0 and v_subtotal >= v_free) then v_delivery := v_settings.delivery_charge; end if;

    insert into public.orders (order_no, request_id, customer_name, phone, address, pincode, note, subtotal, delivery_charge, total)
    values ('PB-' || to_char(now() at time zone 'Asia/Kolkata', 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
            p_request_id, v_name, v_phone, v_address, v_pin, v_note, v_subtotal, v_delivery, v_subtotal + v_delivery)
    returning * into v_order;

    insert into public.order_items (order_id, product_id, sku, name, image, description, unit_price, qty)
    select v_order.id, l.product_id, l.sku, l.name, l.image, l.description, l.unit_price, l.qty
    from jsonb_to_recordset(v_lines) as l(product_id uuid, sku text, name text, image text, description text, unit_price numeric, qty integer);
  end if;

  return json_build_object('token', v_order.access_token, 'order_no', v_order.order_no, 'subtotal', v_order.subtotal,
    'delivery_charge', v_order.delivery_charge, 'total', v_order.total,
    'items', (select json_agg(json_build_object('sku', sku, 'name', name, 'description', description,
                'options', options, 'unit_price', unit_price, 'qty', qty) order by id)
              from public.order_items where order_id = v_order.id));
end $$;

-- Buyer sends the transaction ID and/or screenshot. The order stays "Pending Verification".
create or replace function public.submit_upi_payment(p_token uuid, p_utr text, p_screenshot text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
  v_utr   text := nullif(upper(regexp_replace(coalesce(p_utr, ''), '[^A-Za-z0-9]', '', 'g')), '');
  v_shot  text := nullif(p_screenshot, '');
begin
  select * into v_order from public.orders where access_token = p_token for update;
  if not found then raise exception 'Order not found.'; end if;
  if v_order.payment_status <> 'pending_verification' then raise exception 'This payment has already been checked.'; end if;
  if v_utr is null and v_shot is null then raise exception 'Enter the transaction ID or add a screenshot.'; end if;
  if v_utr is not null and v_utr !~ '^[A-Z0-9]{10,35}$' then raise exception 'That transaction ID looks wrong. It is usually 12 digits.'; end if;
  if v_shot is not null and (split_part(v_shot, '/', 1) <> p_token::text
     or not exists (select 1 from storage.objects where bucket_id = 'payment-proofs' and name = v_shot)) then
    raise exception 'The screenshot did not upload. Please try again.';
  end if;
  begin
    update public.orders set utr = coalesce(v_utr, utr), screenshot_path = coalesce(v_shot, screenshot_path), submitted_at = now()
    where id = v_order.id;
  exception when unique_violation then
    raise exception 'That transaction ID is already used on another order.';
  end;
  return v_order.order_no;
end $$;

-- Allows a screenshot upload only into the folder of a real, unchecked order (3 files at most).
create or replace function public.can_upload_proof(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.orders o
                 where o.access_token::text = split_part(p_name, '/', 1) and o.payment_status = 'pending_verification'
                   and o.created_at > now() - interval '7 days')
     and (select count(*) from storage.objects s
          where s.bucket_id = 'payment-proofs' and split_part(s.name, '/', 1) = split_part(p_name, '/', 1)) < 3
$$;

-- ============================================================
--  SECURITY
-- ============================================================
alter table public.payment_settings enable row level security;
alter table public.orders           enable row level security;
alter table public.order_items      enable row level security;
revoke all on public.payment_settings, public.orders, public.order_items from anon, authenticated;

grant select on public.payment_settings to anon, authenticated;
grant update on public.payment_settings to authenticated;
grant select, delete on public.orders to authenticated;
grant update (payment_status, order_status, admin_note) on public.orders to authenticated;  -- amounts cannot be edited
grant select on public.order_items to authenticated;

drop policy if exists "read payment settings" on public.payment_settings;
create policy "read payment settings" on public.payment_settings for select to anon, authenticated using (true);
drop policy if exists "admin updates payment settings" on public.payment_settings;
create policy "admin updates payment settings" on public.payment_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin manages orders" on public.orders;
create policy "admin manages orders" on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin reads order items" on public.order_items;
create policy "admin reads order items" on public.order_items for select to authenticated using (public.is_admin());

revoke all on function public.create_upi_order(uuid, jsonb, jsonb), public.submit_upi_payment(uuid, text, text),
  public.can_upload_proof(text) from public;
grant execute on function public.create_upi_order(uuid, jsonb, jsonb), public.submit_upi_payment(uuid, text, text),
  public.can_upload_proof(text) to anon, authenticated;

-- ---------- Private bucket for payment screenshots ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "buyer uploads proof" on storage.objects;
create policy "buyer uploads proof" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'payment-proofs' and public.can_upload_proof(name));
drop policy if exists "admin reads proofs" on storage.objects;
create policy "admin reads proofs" on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and public.is_admin());
drop policy if exists "admin deletes proofs" on storage.objects;
create policy "admin deletes proofs" on storage.objects for delete to authenticated
  using (bucket_id = 'payment-proofs' and public.is_admin());

commit;

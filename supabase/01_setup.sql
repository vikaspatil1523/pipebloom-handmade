-- ============================================================
--  Pipebloom Creations: database, security rules and image bucket
--  Supabase dashboard > SQL Editor > New query > paste ALL > Run.
--  Safe to run again: it never overwrites products you have edited.
-- ============================================================
begin;

-- ---------- Admins ----------
create table if not exists public.admin_users (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  email        text not null,
  display_name text not null default '',
  created_at   timestamptz not null default now()
);

-- Used by every security rule. Runs with owner rights so it can read admin_users.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()))
$$;

-- ---------- Categories ----------
create table if not exists public.categories (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique check (length(trim(name)) between 1 and 60),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  image         text check (image is null or image ~ '^(https?://|images/)'),
  display_order integer not null default 0,
  created_at    timestamptz not null default now()
);

-- ---------- Products ----------
create sequence if not exists public.product_sku_seq;

create table if not exists public.products (
  id             uuid primary key default gen_random_uuid(),
  sku            text not null unique,
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name           text not null check (length(trim(name)) between 1 and 120),
  category_id    uuid not null references public.categories(id) on delete restrict,
  price          numeric(10,2) check (price > 0),           -- what the customer pays; empty = "Price on request"
  original_price numeric(10,2),                             -- crossed-out price, optional
  description    text not null default '',
  main_image     text not null default '' check (main_image = '' or main_image ~ '^(https?://|images/)'),
  gallery_images text[] not null default '{}',
  stock_status   text not null default 'on_request' check (stock_status in ('in_stock','sold_out','on_request')),
  stock_quantity integer check (stock_quantity >= 0),
  is_best_seller boolean not null default false,
  is_new_arrival boolean not null default false,
  is_featured    boolean not null default false,
  published      boolean not null default false,
  display_order  integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint original_above_price check (original_price is null or (price is not null and original_price > price)),
  constraint published_needs_photo check (not published or main_image <> '')
);
create index if not exists products_listing on public.products (published, display_order, created_at desc);
create index if not exists products_category on public.products (category_id);

create or replace function public.product_defaults() returns trigger
language plpgsql set search_path = '' as $$
begin
  if coalesce(trim(new.sku), '') = '' then
    new.sku := 'PB-' || lpad(nextval('public.product_sku_seq')::text, 3, '0');
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists product_defaults on public.products;
create trigger product_defaults before insert or update on public.products
  for each row execute function public.product_defaults();

-- ---------- Store settings (exactly one row) ----------
create table if not exists public.store_settings (
  id                  integer primary key default 1 check (id = 1),
  brand_name          text not null check (length(trim(brand_name)) between 1 and 60),
  whatsapp_number     text not null check (whatsapp_number ~ '^[0-9]{10,15}$'),
  instagram_url       text not null check (instagram_url ~ '^https://'),
  contact_email       text not null default '',
  announcements       text[] not null default '{}',
  free_shipping_above integer not null default 0 check (free_shipping_above >= 0),
  hero_heading        text not null default '',
  hero_highlight      text not null default '',
  hero_description    text not null default '',
  hero_image          text not null check (hero_image ~ '^(https?://|images/)'),
  logo                text not null check (logo ~ '^(https?://|images/)'),
  updated_at          timestamptz not null default now()
);

-- ============================================================
--  SECURITY: table permissions + Row Level Security
-- ============================================================
alter table public.admin_users    enable row level security;
alter table public.categories     enable row level security;
alter table public.products       enable row level security;
alter table public.store_settings enable row level security;

revoke all on public.admin_users, public.categories, public.products, public.store_settings from anon, authenticated;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;
grant usage on schema public to anon, authenticated;
grant usage on sequence public.product_sku_seq to authenticated;

grant select on public.categories, public.products, public.store_settings to anon, authenticated;
grant insert, update, delete on public.categories, public.products to authenticated;
grant update on public.store_settings to authenticated;
grant select on public.admin_users to authenticated;
grant update (display_name) on public.admin_users to authenticated;
-- Note: nobody can add an admin through the website. Only you, in the SQL Editor.

drop policy if exists "own admin row" on public.admin_users;
create policy "own admin row" on public.admin_users for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "rename self" on public.admin_users;
create policy "rename self" on public.admin_users for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "read categories" on public.categories;
create policy "read categories" on public.categories for select to anon, authenticated using (true);
drop policy if exists "admin writes categories" on public.categories;
create policy "admin writes categories" on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read published products" on public.products;
create policy "read published products" on public.products for select to anon, authenticated
  using (published or public.is_admin());
drop policy if exists "admin writes products" on public.products;
create policy "admin writes products" on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read settings" on public.store_settings;
create policy "read settings" on public.store_settings for select to anon, authenticated using (true);
drop policy if exists "admin updates settings" on public.store_settings;
create policy "admin updates settings" on public.store_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ============================================================
--  IMAGE STORAGE: bucket "products" (public to view, admin to change)
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin lists product images" on storage.objects;
create policy "admin lists product images" on storage.objects for select to authenticated
  using (bucket_id = 'products' and public.is_admin());
drop policy if exists "admin uploads product images" on storage.objects;
create policy "admin uploads product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and public.is_admin());
drop policy if exists "admin updates product images" on storage.objects;
create policy "admin updates product images" on storage.objects for update to authenticated
  using (bucket_id = 'products' and public.is_admin()) with check (bucket_id = 'products' and public.is_admin());
drop policy if exists "admin deletes product images" on storage.objects;
create policy "admin deletes product images" on storage.objects for delete to authenticated
  using (bucket_id = 'products' and public.is_admin());

-- ============================================================
--  Your current website content, imported once.
--  Running this again changes nothing (and it will not bring back deleted
--  products, because it only imports into an empty catalogue).
-- ============================================================
insert into public.categories (name, slug, image, display_order)
select * from (values
  ('Tulip Bouquets', 'tulip-bouquets', 'images/products/pink-tulip-bouquet.webp', 10),
  ('Rose Bouquets', 'rose-bouquets', 'images/products/pink-rose-bouquet.webp', 20),
  ('Daisy Bouquets', 'daisy-bouquets', 'images/products/white-daisy-bouquet.webp', 30),
  ('Mixed Bouquets', 'mixed-bouquets', 'images/products/lavender-white-bouquet.webp', 40)
) as v(name, slug, image, display_order)
where not exists (select 1 from public.categories);

insert into public.products (sku, slug, name, category_id, description, main_image, is_best_seller, is_new_arrival, published, display_order)
select v.sku, v.slug, v.name, c.id, v.description, v.main_image, true, true, true, v.display_order
from (values
  ('', 'pink-tulip-bouquet', 'Pink Tulip Bouquet', 'Tulip Bouquets', 'Pipe-cleaner tulips in two shades of pink, with green leaves, white wrapping and a sheer ribbon.', 'images/products/pink-tulip-bouquet.webp', 10),
  ('', 'pink-rose-bouquet', 'Pink Rose Bouquet', 'Rose Bouquets', 'Bright pink pipe-cleaner roses with green sprigs, gold-edged wrapping and a gold ribbon.', 'images/products/pink-rose-bouquet.webp', 20),
  ('', 'white-daisy-bouquet', 'White Daisy Bouquet', 'Daisy Bouquets', 'White pipe-cleaner daisies with yellow centres, wrapped in purple and lilac with a white ribbon.', 'images/products/white-daisy-bouquet.webp', 30),
  ('', 'lavender-white-bouquet', 'Lavender & White Bouquet', 'Mixed Bouquets', 'Lavender and white pipe-cleaner blooms with curled greenery in pale pink wrapping.', 'images/products/lavender-white-bouquet.webp', 40)
) as v(sku, slug, name, category, description, main_image, display_order)
join public.categories c on c.name = v.category
where not exists (select 1 from public.products)
order by v.display_order;

insert into public.store_settings (id, brand_name, whatsapp_number, instagram_url, contact_email, announcements,
  free_shipping_above, hero_heading, hero_highlight, hero_description, hero_image, logo)
values (1, 'Pipebloom Creations', '918591681621', 'https://www.instagram.com/pipebloomcreations/', 'hello@pipebloom.com',
  array['Free shipping above ₹999  |  Handmade with love ♥', 'Every bloom is made by hand, petal by petal'], 999,
  'Flowers that stay. Feelings that', 'bloom.', 'Handcrafted with love, just for you.', 'images/banners/pastel-bouquet-banner.webp', 'images/logo.svg')
on conflict (id) do nothing;

commit;

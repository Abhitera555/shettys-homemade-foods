-- Shetty's Homemade Foods: core schema
-- All tables have Row Level Security ON with no public policies: the browser never talks to the
-- database directly. The Next.js server uses the service-role key and checks admin sessions itself.

create extension if not exists pgcrypto with schema extensions;

-- ---------- settings (single row of JSON, edited in Admin → Settings / Homepage / Shipping) ----------
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------- admin users (linked to Supabase Auth) ----------
create table if not exists admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text,
  role text not null default 'super_admin' check (role in ('super_admin','product_manager','order_manager','content_manager')),
  created_at timestamptz not null default now()
);

-- ---------- catalogue ----------
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image text,
  sort int not null default 0,
  enabled boolean not null default true,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now()
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category_id uuid references categories (id) on delete set null,
  short_desc text,
  description text,
  ingredients text,
  storage text,
  best_before text,
  shipping_info text,
  tag text,
  images text[] not null default '{}',
  status text not null default 'published' check (status in ('draft','published')),
  featured boolean not null default false,
  best_seller boolean not null default false,
  new_arrival boolean not null default true,
  seo_title text,
  seo_description text,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_category_idx on products (category_id);

create table if not exists product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products (id) on delete cascade,
  label text not null,
  sku text,
  price numeric(10,2) not null check (price >= 0),
  mrp numeric(10,2) check (mrp is null or mrp >= 0),
  stock int not null default 0 check (stock >= 0),
  sort int not null default 0
);
create index if not exists variants_product_idx on product_variants (product_id);
create unique index if not exists variants_sku_uq on product_variants (sku) where sku is not null and sku <> '';

-- ---------- gallery & media ----------
create table if not exists gallery_albums (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sort int not null default 0,
  enabled boolean not null default true
);

create table if not exists gallery_items (
  id uuid primary key default gen_random_uuid(),
  album_id uuid references gallery_albums (id) on delete set null,
  type text not null default 'photo' check (type in ('photo','video')),
  url text not null,
  poster text,
  title text,
  caption text,
  alt text,
  on_home boolean not null default true,
  published boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- customers ----------
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique,
  name text,
  email text,
  created_at timestamptz not null default now(),
  last_order_at timestamptz
);

create table if not exists customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers (id) on delete cascade,
  house text, street text, landmark text, city text, state text, pin text,
  created_at timestamptz not null default now()
);
create index if not exists addr_customer_idx on customer_addresses (customer_id);

-- ---------- coupons ----------
create table if not exists coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  kind text not null default 'percent' check (kind in ('percent','fixed')),
  value numeric(10,2) not null check (value > 0),
  min_order numeric(10,2) not null default 0,
  max_discount numeric(10,2),
  starts_at timestamptz,
  expires_at timestamptz,
  usage_limit int,
  used_count int not null default 0,
  enabled boolean not null default true,
  category_ids uuid[] not null default '{}',
  product_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

-- ---------- delivery rules (by PIN code prefix) ----------
create table if not exists delivery_rules (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  pin_prefix text not null,            -- '575' matches 575001…575999; a full 6-digit PIN matches only that PIN
  fee numeric(10,2),                    -- null = use the default fee from settings
  eta text,
  cod boolean not null default true,
  blocked boolean not null default false, -- true = we do not deliver here
  enabled boolean not null default true,
  sort int not null default 0
);

-- ---------- orders & payments ----------
create sequence if not exists order_number_seq start 1001;

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('SHF' || nextval('order_number_seq')),
  token text not null default encode(extensions.gen_random_bytes(16), 'hex'),
  idem_key text unique,
  customer_id uuid references customers (id) on delete set null,
  name text not null,
  phone text not null,
  email text,
  house text, street text, landmark text, city text, state text, pin text,
  instructions text,
  subtotal numeric(10,2) not null,
  discount numeric(10,2) not null default 0,
  delivery numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  coupon_code text,
  payment_method text not null check (payment_method in ('razorpay','cod')),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','cod_due','refunded','partially_refunded')),
  status text not null default 'payment_pending' check (status in ('order_placed','payment_pending','payment_confirmed','processing','preparing','ready','shipped','out_for_delivery','delivered','cancelled','refunded')),
  razorpay_order_id text unique,
  internal_notes text,
  stock_applied boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_created_idx on orders (created_at desc);
create index if not exists orders_phone_idx on orders (phone);
create index if not exists orders_customer_idx on orders (customer_id);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders (id) on delete cascade,
  product_id uuid references products (id) on delete set null,
  variant_id uuid references product_variants (id) on delete set null,
  name text not null,
  variant text,
  sku text,
  price numeric(10,2) not null,
  qty int not null check (qty > 0),
  total numeric(10,2) not null
);
create index if not exists order_items_order_idx on order_items (order_id);
create index if not exists order_items_product_idx on order_items (product_id);
create index if not exists order_items_variant_idx on order_items (variant_id);

create table if not exists order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders (id) on delete cascade,
  status text,
  note text,
  actor text,
  created_at timestamptz not null default now()
);
create index if not exists order_events_order_idx on order_events (order_id);

create table if not exists payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders (id) on delete cascade,
  provider text not null default 'razorpay',
  kind text not null default 'payment' check (kind in ('payment','refund')),
  provider_payment_id text,
  provider_order_id text,
  provider_refund_id text,
  dedupe_key text not null unique,      -- 'pay:<payment id>' or 'refund:<refund id>': stops the same event being stored twice
  amount numeric(10,2) not null,
  status text not null,
  method text,
  raw jsonb,
  created_at timestamptz not null default now()
);
create index if not exists payments_order_idx on payment_transactions (order_id);

-- ---------- content ----------
create table if not exists testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text,
  body text not null,
  rating int not null default 5 check (rating between 1 and 5),
  verified boolean not null default false,
  published boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  subject text,
  message text not null,
  status text not null default 'new' check (status in ('new','replied','closed')),
  created_at timestamptz not null default now()
);

create table if not exists pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  body text not null default '',
  seo_title text,
  seo_description text,
  published boolean not null default true,
  in_footer boolean not null default true,
  sort int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists banners (
  id uuid primary key default gen_random_uuid(),
  placement text not null default 'home_hero' check (placement in ('home_hero','promo','category','seasonal')),
  title text,
  subtitle text,
  image text not null,
  cta_text text,
  cta_url text,
  starts_at timestamptz,
  ends_at timestamptz,
  enabled boolean not null default true,
  sort int not null default 0
);

-- simple rate limiting for public forms / checkout
create table if not exists rate_hits (
  id bigint generated always as identity primary key,
  key text not null,
  at timestamptz not null default now()
);
create index if not exists rate_hits_idx on rate_hits (key, at);

-- ---------- Row Level Security: lock everything; server uses the service role ----------
do $$
declare t text;
begin
  foreach t in array array['settings','admin_users','categories','products','product_variants','gallery_albums','gallery_items',
    'customers','customer_addresses','coupons','delivery_rules','orders','order_items','order_events','payment_transactions',
    'testimonials','newsletter_subscribers','enquiries','pages','banners','rate_hits'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ---------- stock & coupon bookkeeping (atomic, run once per order) ----------
create or replace function apply_order_stock(p_order uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare ok boolean; c text;
begin
  update orders set stock_applied = true, updated_at = now()
    where id = p_order and stock_applied = false returning true, coupon_code into ok, c;
  if not coalesce(ok, false) then return false; end if;
  update product_variants v set stock = greatest(0, v.stock - i.qty)
    from order_items i where i.order_id = p_order and i.variant_id = v.id;
  if c is not null then update coupons set used_count = used_count + 1 where upper(code) = upper(c); end if;
  return true;
end $$;

create or replace function restore_order_stock(p_order uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  update orders set stock_applied = false, updated_at = now()
    where id = p_order and stock_applied = true returning true into ok;
  if not coalesce(ok, false) then return false; end if;
  update product_variants v set stock = v.stock + i.qty
    from order_items i where i.order_id = p_order and i.variant_id = v.id;
  return true;
end $$;

revoke all on function apply_order_stock(uuid) from public, anon, authenticated;
revoke all on function restore_order_stock(uuid) from public, anon, authenticated;

-- ---------- storage bucket for uploaded photos & videos (public read) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 104857600, array['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = true, file_size_limit = 104857600, allowed_mime_types = excluded.allowed_mime_types;

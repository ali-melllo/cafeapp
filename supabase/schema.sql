-- BREW CAFE — full schema. Run in Supabase SQL editor.
create extension if not exists pgcrypto;

-- ============ PROFILES (linked to auth.users, mobile+OTP login) ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text unique,
  full_name text,
  avatar_url text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============ ADDRESSES ============
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  line1 text not null,
  line2 text,
  city text,
  lat double precision,
  lng double precision,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============ CATEGORIES ============
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  name_fa text,
  icon text,
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============ PRODUCTS ============
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  slug text unique not null,
  name text not null,
  description text,
  image_url text,
  gallery jsonb not null default '[]',
  price numeric(10,2) not null,
  compare_at_price numeric(10,2),
  tags text[] not null default '{}',
  options jsonb not null default '[]',      -- [{name:'Size', choices:[{label:'Small',delta:0},...]}]
  rating numeric(2,1) not null default 0,
  rating_count int not null default 0,
  is_featured boolean not null default false,
  is_ai_pick boolean not null default false,
  is_active boolean not null default true,
  stock int not null default 999,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists products_category_idx on public.products(category_id);

-- ============ OFFERS (hero banners + promos) ============
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  image_url text,
  cta_label text default 'Order now',
  product_id uuid references public.products(id) on delete set null,
  discount_code text,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ============ DISCOUNT CODES ============
create table if not exists public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  kind text not null default 'percent', -- percent | fixed
  amount numeric(10,2) not null,
  min_subtotal numeric(10,2) default 0,
  max_uses int,
  used_count int not null default 0,
  is_active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- ============ CARTS / BASKET ============
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity int not null default 1 check (quantity > 0),
  selected_options jsonb not null default '{}',
  unit_price numeric(10,2) not null,
  created_at timestamptz not null default now(),
  unique (user_id, product_id, selected_options)
);

-- ============ ORDERS ============
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending', -- pending|confirmed|preparing|on_the_way|delivered|cancelled
  address_id uuid references public.addresses(id),
  items jsonb not null,                   -- snapshot [{product_id,name,qty,unit_price,options}]
  subtotal numeric(10,2) not null,
  discount_code text,
  discount_amount numeric(10,2) not null default 0,
  delivery_fee numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders(user_id);

-- ============ REVIEWS ============
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

-- ============ PUSH SUBSCRIPTIONS ============
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  endpoint text unique not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- ============ NOTIFICATIONS (in-app feed) ============
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade, -- null = broadcast
  title text not null,
  body text,
  url text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============ FUNCTIONS: recompute product rating ============
create or replace function public.recompute_product_rating() returns trigger as $$
begin
  update public.products p
  set rating = coalesce((select round(avg(rating)::numeric,1) from public.reviews where product_id = p.id),0),
      rating_count = (select count(*) from public.reviews where product_id = p.id)
  where p.id = coalesce(new.product_id, old.product_id);
  return null;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_reviews_rating on public.reviews;
create trigger trg_reviews_rating after insert or update or delete on public.reviews
for each row execute function public.recompute_product_rating();

-- ============ RLS ============
alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.offers enable row level security;
alter table public.discount_codes enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.reviews enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notifications enable row level security;

-- helper: is current user the static owner (matched by profiles.is_admin)
create or replace function public.is_admin() returns boolean as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$ language sql stable security definer;

-- public read: categories/products/offers
drop policy if exists "categories read" on public.categories;
create policy "categories read" on public.categories for select using (true);
drop policy if exists "products read" on public.products;
create policy "products read" on public.products for select using (is_active or public.is_admin());
drop policy if exists "offers read" on public.offers;
create policy "offers read" on public.offers for select using (true);
drop policy if exists "reviews read" on public.reviews;
create policy "reviews read" on public.reviews for select using (true);

-- admin full write on catalog
drop policy if exists "categories admin write" on public.categories;
create policy "categories admin write" on public.categories for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "products admin write" on public.products;
create policy "products admin write" on public.products for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "offers admin write" on public.offers;
create policy "offers admin write" on public.offers for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "discounts admin all" on public.discount_codes;
create policy "discounts admin all" on public.discount_codes for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "discounts read active" on public.discount_codes;
create policy "discounts read active" on public.discount_codes for select using (is_active);

-- profile: self or admin
drop policy if exists "profiles self" on public.profiles;
create policy "profiles self" on public.profiles for select using (auth.uid() = id or public.is_admin());
drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles for update using (auth.uid() = id or public.is_admin());
drop policy if exists "profiles self insert" on public.profiles;
create policy "profiles self insert" on public.profiles for insert with check (auth.uid() = id);

-- addresses: owner only
drop policy if exists "addresses owner" on public.addresses;
create policy "addresses owner" on public.addresses for all using (auth.uid() = user_id or public.is_admin()) with check (auth.uid() = user_id or public.is_admin());

-- cart: owner only
drop policy if exists "cart owner" on public.cart_items;
create policy "cart owner" on public.cart_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- orders: owner read/insert, admin all
drop policy if exists "orders owner read" on public.orders;
create policy "orders owner read" on public.orders for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "orders owner insert" on public.orders;
create policy "orders owner insert" on public.orders for insert with check (auth.uid() = user_id);
drop policy if exists "orders admin update" on public.orders;
create policy "orders admin update" on public.orders for update using (public.is_admin());

-- reviews: owner writes own, admin moderates
drop policy if exists "reviews owner write" on public.reviews;
create policy "reviews owner write" on public.reviews for insert with check (auth.uid() = user_id);
drop policy if exists "reviews owner update" on public.reviews;
create policy "reviews owner update" on public.reviews for update using (auth.uid() = user_id or public.is_admin());
drop policy if exists "reviews owner delete" on public.reviews;
create policy "reviews owner delete" on public.reviews for delete using (auth.uid() = user_id or public.is_admin());

-- push subs: owner
drop policy if exists "push owner" on public.push_subscriptions;
create policy "push owner" on public.push_subscriptions for all using (auth.uid() = user_id or user_id is null) with check (auth.uid() = user_id or user_id is null);

-- notifications: owner reads own + broadcasts, admin writes
drop policy if exists "notif read" on public.notifications;
create policy "notif read" on public.notifications for select using (auth.uid() = user_id or user_id is null);
drop policy if exists "notif admin write" on public.notifications;
create policy "notif admin write" on public.notifications for insert with check (public.is_admin());
drop policy if exists "notif owner mark read" on public.notifications;
create policy "notif owner mark read" on public.notifications for update using (auth.uid() = user_id);

-- ============ SEED ============
insert into public.categories (slug,name,name_fa,icon,sort_order) values
 ('hot-coffee','Hot Coffee','قهوه گرم','coffee',1),
 ('iced-coffee','Iced Coffee','قهوه سرد','cup-soda',2),
 ('pastry','Pastry & Bakery','شیرینی و نان','croissant',3),
 ('breakfast','Breakfast','صبحانه','egg-fried',4)
on conflict (slug) do nothing;

-- ============ LIKED PRODUCTS (favorites) ============
create table if not exists public.liked_products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);
alter table public.liked_products enable row level security;
drop policy if exists "likes owner" on public.liked_products;
create policy "likes owner" on public.liked_products for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============ AUTO-CREATE PROFILE ON NEW AUTH USER ============
-- Needed because our custom static-OTP phone login (see /api/auth/otp) creates
-- auth.users rows directly via the service role; this keeps public.profiles in sync.
create or replace function public.handle_new_auth_user() returns trigger as $$
begin
  insert into public.profiles (id, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'phone', new.phone))
  on conflict (id) do update set phone = excluded.phone;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_new_auth_user on auth.users;
create trigger trg_new_auth_user after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- ============ SEED: a hero offer so the home banner isn't empty out of the box ============
insert into public.offers (title, subtitle, cta_label, is_active, sort_order)
select 'قهوه‌ی تو، به سبک خودت', 'طعم تازه، هر روز صبح', 'سفارش بده', true, 1
where not exists (select 1 from public.offers);

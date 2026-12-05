-- ============================================================================
-- HEARTH & POUR — Supabase Schema
-- Strictly separates:
--   1. Permanent catalog & cafe configuration
--   2. Minimal transient live-state tables (`live_*`) for realtime sync
--   3. Server-only secrets (`live_table_secrets`, `live_rate_limits`) with zero client RLS
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PERMANENT CATALOG & SETTINGS
-- ----------------------------------------------------------------------------

create table if not exists public.cafe_settings (
  id smallint primary key default 1 check (id = 1),
  cafe_name text not null default 'Hearth & Pour',
  cafe_slug text not null default 'hearth-and-pour',
  tagline text not null default 'Stone-fired sourdough & slow pour-overs',
  logo_url text,
  address text not null default '14 Old Mill Lane, Indiranagar, Bengaluru 560038',
  gstin text not null default '29AABCH1234F1Z5',
  invoice_footer text not null default 'Baked slow, poured fresh. See you tomorrow.',
  table_count integer not null default 8 check (table_count between 1 and 24),
  require_pin boolean not null default true,
  gst_enabled boolean not null default true,
  gst_rate numeric(5,2) not null default 5.00 check (gst_rate >= 0 and gst_rate <= 50),
  cgst_sgst_split boolean not null default true,
  currency_symbol text not null default '₹',
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null,
  slug text not null unique,
  description text not null default '',
  tasting_note text not null default '',
  base_price numeric(10,2) not null check (base_price >= 0),
  image_url text,
  model_url text,
  procedural_type text not null default 'none'
    check (procedural_type in ('pizza', 'coffee', 'burger', 'pastry', 'beverage', 'none')),
  is_chef_pick boolean not null default false,
  is_available_today boolean not null default true,
  prep_time_mins integer not null default 12 check (prep_time_mins >= 1 and prep_time_mins <= 120),
  dietary_tag text not null default 'veg'
    check (dietary_tag in ('veg', 'vegan', 'egg', 'non-veg')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.menu_addons (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  price numeric(10,2) not null check (price >= 0),
  visual_type text not null default 'none'
    check (visual_type in (
      'cheese',
      'capsicum',
      'olives',
      'jalapeno',
      'mushroom',
      'espresso_shot',
      'whipped_cream',
      'caramel_drizzle',
      'latte_art',
      'cinnamon',
      'none'
    )),
  is_available boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.menu_item_addons (
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  addon_id uuid not null references public.menu_addons(id) on delete cascade,
  is_default boolean not null default false,
  primary key (menu_item_id, addon_id)
);

-- ----------------------------------------------------------------------------
-- 2. TRANSIENT LIVE STATE (`live_*`) — KEPT APART FROM PERMANENT MENU
-- ----------------------------------------------------------------------------

create table if not exists public.live_tables (
  table_code text primary key check (table_code ~ '^T[1-9][0-9]*$'),
  table_number integer not null unique check (table_number >= 1 and table_number <= 24),
  status text not null default 'free' check (status in ('free', 'occupied', 'bill_pending')),
  active_session_id uuid,
  is_locked boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Server-only PIN vault & attempt counter (ZERO client/anon access)
create table if not exists public.live_table_secrets (
  table_code text primary key references public.live_tables(table_code) on delete cascade,
  pin_hash text not null,
  pin_plain text not null,
  wrong_attempts integer not null default 0 check (wrong_attempts >= 0),
  is_locked boolean not null default false,
  locked_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.live_table_sessions (
  id uuid primary key default gen_random_uuid(),
  table_code text not null references public.live_tables(table_code) on delete cascade,
  status text not null default 'active' check (status in ('active', 'bill_pending', 'closed')),
  token_version integer not null default 1,
  opened_at timestamptz not null default now(),
  bill_requested_at timestamptz,
  closed_at timestamptz
);

create table if not exists public.live_cart_items (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.live_table_sessions(id) on delete cascade,
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  quantity integer not null check (quantity > 0 and quantity <= 50),
  selected_addon_ids uuid[] not null default '{}',
  special_instructions text not null default '',
  added_by_device text not null default 'guest',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.live_orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity,
  session_id uuid not null references public.live_table_sessions(id) on delete cascade,
  table_code text not null references public.live_tables(table_code) on delete cascade,
  status text not null default 'received' check (status in ('received', 'preparing', 'ready', 'served')),
  items_snapshot jsonb not null,
  subtotal numeric(10,2) not null check (subtotal >= 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Server-only rate limiter table for PIN verification endpoints
create table if not exists public.live_rate_limits (
  rate_key text primary key,
  attempt_count integer not null default 0,
  window_started_at timestamptz not null default now(),
  blocked_until timestamptz
);

create index if not exists idx_menu_items_category on public.menu_items(category_id, sort_order);
create index if not exists idx_live_sessions_table_status on public.live_table_sessions(table_code, status);
create index if not exists idx_live_cart_session on public.live_cart_items(session_id);
create index if not exists idx_live_orders_session on public.live_orders(session_id, created_at desc);
create index if not exists idx_live_orders_status on public.live_orders(status, created_at asc);

-- ----------------------------------------------------------------------------
-- 3. UPDATED_AT TRIGGER
-- ----------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_cafe_settings_touch on public.cafe_settings;
create trigger trg_cafe_settings_touch
  before update on public.cafe_settings
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_menu_items_touch on public.menu_items;
create trigger trg_menu_items_touch
  before update on public.menu_items
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_live_tables_touch on public.live_tables;
create trigger trg_live_tables_touch
  before update on public.live_tables
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_live_cart_touch on public.live_cart_items;
create trigger trg_live_cart_touch
  before update on public.live_cart_items
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_live_orders_touch on public.live_orders;
create trigger trg_live_orders_touch
  before update on public.live_orders
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

alter table public.cafe_settings enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.menu_addons enable row level security;
alter table public.menu_item_addons enable row level security;
alter table public.live_tables enable row level security;
alter table public.live_table_secrets enable row level security;
alter table public.live_table_sessions enable row level security;
alter table public.live_cart_items enable row level security;
alter table public.live_orders enable row level security;
alter table public.live_rate_limits enable row level security;

-- Public catalog read policies
drop policy if exists "Public read cafe_settings" on public.cafe_settings;
create policy "Public read cafe_settings" on public.cafe_settings
  for select to anon, authenticated using (true);

drop policy if exists "Admin write cafe_settings" on public.cafe_settings;
create policy "Admin write cafe_settings" on public.cafe_settings
  for all to authenticated using (true) with check (true);

drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories" on public.categories
  for select to anon, authenticated using (true);

drop policy if exists "Admin write categories" on public.categories;
create policy "Admin write categories" on public.categories
  for all to authenticated using (true) with check (true);

drop policy if exists "Public read menu_items" on public.menu_items;
create policy "Public read menu_items" on public.menu_items
  for select to anon, authenticated using (true);

drop policy if exists "Admin write menu_items" on public.menu_items;
create policy "Admin write menu_items" on public.menu_items
  for all to authenticated using (true) with check (true);

drop policy if exists "Public read menu_addons" on public.menu_addons;
create policy "Public read menu_addons" on public.menu_addons
  for select to anon, authenticated using (true);

drop policy if exists "Admin write menu_addons" on public.menu_addons;
create policy "Admin write menu_addons" on public.menu_addons
  for all to authenticated using (true) with check (true);

drop policy if exists "Public read menu_item_addons" on public.menu_item_addons;
create policy "Public read menu_item_addons" on public.menu_item_addons
  for select to anon, authenticated using (true);

drop policy if exists "Admin write menu_item_addons" on public.menu_item_addons;
create policy "Admin write menu_item_addons" on public.menu_item_addons
  for all to authenticated using (true) with check (true);

-- Live state public READ for Realtime sync (NO PII, NO PINs, NO secrets)
-- All customer mutations go through signed Next.js server routes using service_role.
drop policy if exists "Public read live_tables" on public.live_tables;
create policy "Public read live_tables" on public.live_tables
  for select to anon, authenticated using (true);

drop policy if exists "Public read live_table_sessions" on public.live_table_sessions;
create policy "Public read live_table_sessions" on public.live_table_sessions
  for select to anon, authenticated using (true);

drop policy if exists "Public read live_cart_items" on public.live_cart_items;
create policy "Public read live_cart_items" on public.live_cart_items
  for select to anon, authenticated using (true);

drop policy if exists "Public read live_orders" on public.live_orders;
create policy "Public read live_orders" on public.live_orders
  for select to anon, authenticated using (true);

-- NOTE: live_table_secrets & live_rate_limits intentionally have ZERO policies.
-- Only Supabase service_role (server-side API routes) can access them.

-- ----------------------------------------------------------------------------
-- 5. SUPABASE REALTIME PUBLICATION
-- ----------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.cafe_settings;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.menu_items;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.live_tables;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.live_table_sessions;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.live_cart_items;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.live_orders;
    exception when duplicate_object then null;
    end;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 6. STORAGE BUCKET FOR DISH PHOTOS & CUSTOM GLB MODELS
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('cafe-assets', 'cafe-assets', true)
on conflict (id) do nothing;

drop policy if exists "Public read cafe-assets" on storage.objects;
create policy "Public read cafe-assets" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'cafe-assets');

drop policy if exists "Authenticated upload cafe-assets" on storage.objects;
create policy "Authenticated upload cafe-assets" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'cafe-assets');

drop policy if exists "Authenticated update cafe-assets" on storage.objects;
create policy "Authenticated update cafe-assets" on storage.objects
  for update to authenticated
  using (bucket_id = 'cafe-assets');

drop policy if exists "Authenticated delete cafe-assets" on storage.objects;
create policy "Authenticated delete cafe-assets" on storage.objects
  for delete to authenticated
  using (bucket_id = 'cafe-assets');

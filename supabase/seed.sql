-- ============================================================================
-- HEARTH & POUR — Seed Data
-- Run after supabase/schema.sql
-- Populates settings, 5 categories, 12 curated menu items, 10 add-ons,
-- and initializes Tables T1..T8 with fresh hashed placeholder PINs.
-- NOTE: In production/live use, generate fresh PINs from the Admin Panel.
-- ============================================================================

insert into public.cafe_settings (
  id,
  cafe_name,
  cafe_slug,
  tagline,
  address,
  gstin,
  invoice_footer,
  table_count,
  require_pin,
  gst_enabled,
  gst_rate,
  cgst_sgst_split,
  currency_symbol
) values (
  1,
  'Hearth & Pour',
  'hearth-and-pour',
  'Stone-fired sourdough & slow pour-overs',
  '14 Old Mill Lane, Indiranagar, Bengaluru 560038',
  '29AABCH1234F1Z5',
  'Baked slow, poured fresh. Show this receipt for good karma.',
  8,
  true,
  true,
  5.00,
  true,
  '₹'
)
on conflict (id) do nothing;

-- Categories
insert into public.categories (name, slug, description, sort_order)
values
  ('Coffee', 'coffee', 'Fresh brewed hot and milk coffees.', 1),
  ('Pizza', 'pizza', 'Hot oven-baked pizzas with soft crust.', 2),
  ('Burgers', 'burgers', 'Warm soft bun burgers.', 3),
  ('Snacks', 'snacks', 'Warm sides and garlic bread to share.', 4),
  ('Desserts', 'desserts', 'Sweet chilled cakes and coffee desserts.', 5)
on conflict (slug) do nothing;

-- Add-ons
insert into public.menu_addons (name, slug, price, visual_type, sort_order)
values
  ('Extra Mozzarella Cheese', 'extra-cheese', 70.00, 'cheese', 1),
  ('Roasted Capsicum', 'capsicum', 45.00, 'capsicum', 2),
  ('Black Olives', 'olives', 55.00, 'olives', 3),
  ('Spicy Jalapeno', 'jalapeno', 45.00, 'jalapeno', 4),
  ('Grilled Mushrooms', 'mushroom', 65.00, 'mushroom', 5),
  ('Extra Coffee Shot', 'espresso-shot', 50.00, 'espresso_shot', 6),
  ('Whipped Cream', 'whipped-cream', 45.00, 'whipped_cream', 7),
  ('Caramel Sauce', 'caramel-drizzle', 40.00, 'caramel_drizzle', 8),
  ('Oat Milk', 'latte-art', 35.00, 'latte_art', 9),
  ('Cinnamon Powder', 'cinnamon', 25.00, 'cinnamon', 10)
on conflict (slug) do nothing;

-- Menu Items (12 items across 5 categories)
with cat as (
  select id, slug from public.categories
)
insert into public.menu_items (
  category_id, name, slug, description, tasting_note,
  base_price, procedural_type, is_chef_pick, is_available_today,
  prep_time_mins, dietary_tag, sort_order
)
values
  -- Coffee (3)
  (
    (select id from cat where slug = 'coffee'),
    'Cardamom Cortado',
    'cardamom-cortado',
    'Coffee, warm milk, green cardamom (elaichi)',
    'Hot · Mildly sweet · Creamy coffee',
    210.00, 'coffee', true, true, 5, 'veg', 1
  ),
  (
    (select id from cat where slug = 'coffee'),
    'Classic Black Coffee',
    'chikmagalur-pour-over',
    'Fresh black coffee, hot water (no milk)',
    'Hot · Strong · Not sweet',
    240.00, 'coffee', false, true, 7, 'vegan', 2
  ),
  (
    (select id from cat where slug = 'coffee'),
    'Caramel Milk Coffee',
    'brown-butter-flat-white',
    'Strong coffee, sweet butter caramel, oat milk',
    'Hot · Sweet & creamy · Mild nutty',
    260.00, 'coffee', false, true, 6, 'veg', 3
  ),

  -- Pizza (3)
  (
    (select id from cat where slug = 'pizza'),
    'Classic Cheese Margherita',
    'blistered-margherita-verde',
    'Pizza base, tomato sauce, mozzarella cheese, basil leaf',
    'Hot · Cheesy & tangy · Not spicy',
    440.00, 'pizza', true, true, 14, 'veg', 1
  ),
  (
    (select id from cat where slug = 'pizza'),
    'Capsicum & Olive Pizza',
    'smoked-pepper-olive',
    'Pizza base, tomato sauce, roasted capsicum, black olives, cheese',
    'Hot · Cheesy & smoky · Mild spicy',
    490.00, 'pizza', false, true, 15, 'veg', 2
  ),
  (
    (select id from cat where slug = 'pizza'),
    'Creamy Mushroom Pizza',
    'wild-mushroom-bianco',
    'Pizza base, mushrooms, cream cheese sauce, garlic, herbs',
    'Hot · Creamy & garlicky · Not spicy',
    520.00, 'pizza', false, true, 16, 'veg', 3
  ),

  -- Burgers (2)
  (
    (select id from cat where slug = 'burgers'),
    'Grilled Cheese Burger',
    'halloumi-fig-brioche',
    'Soft burger bun, grilled cheese slice, sweet fig jam, onion, greens',
    'Warm · Sweet & salty · Soft bun',
    390.00, 'burger', false, true, 12, 'veg', 1
  ),
  (
    (select id from cat where slug = 'burgers'),
    'Chicken Cheese Burger',
    'smashed-herb-chicken',
    'Soft burger bun, chicken patty, cheddar cheese, onion, garlic mayo',
    'Hot · Juicy & cheesy · Mild spicy',
    430.00, 'burger', false, true, 13, 'non-veg', 2
  ),

  -- Snacks (2)
  (
    (select id from cat where slug = 'snacks'),
    'Herb Garlic Bread',
    'rosemary-focaccia',
    'Soft baked bread, olive oil, garlic cheese dip, herbs',
    'Warm · Soft & garlicky · Not spicy',
    260.00, 'pastry', false, true, 8, 'veg', 1
  ),
  (
    (select id from cat where slug = 'snacks'),
    'Crispy Potato Wedges',
    'truffle-potato-wedges',
    'Fried potato wedges, cheese powder, black pepper, herb oil',
    'Hot · Crispy & cheesy · Mild spicy',
    280.00, 'beverage', false, true, 10, 'veg', 2
  ),

  -- Desserts (2)
  (
    (select id from cat where slug = 'desserts'),
    'Baked Cheesecake',
    'burnt-basque-cheesecake',
    'Cream cheese, fresh cream, sugar, vanilla',
    'Cold · Sweet & creamy · Soft',
    320.00, 'pastry', false, true, 5, 'egg', 1
  ),
  (
    (select id from cat where slug = 'desserts'),
    'Coffee Tiramisu Cup',
    'espresso-tiramisu',
    'Soft sponge cake, black coffee, sweet cream, cocoa powder',
    'Cold · Sweet & coffee-rich · Creamy',
    310.00, 'coffee', false, true, 4, 'egg', 2
  )
on conflict (slug) do nothing;

-- Link Pizza Add-ons to Pizza items
insert into public.menu_item_addons (menu_item_id, addon_id, is_default)
select mi.id, ma.id, false
from public.menu_items mi
cross join public.menu_addons ma
where mi.procedural_type = 'pizza'
  and ma.slug in ('extra-cheese', 'capsicum', 'olives', 'jalapeno', 'mushroom')
on conflict do nothing;

-- Link Coffee Add-ons to Coffee items
insert into public.menu_item_addons (menu_item_id, addon_id, is_default)
select mi.id, ma.id, false
from public.menu_items mi
cross join public.menu_addons ma
where mi.procedural_type = 'coffee'
  and ma.slug in ('espresso-shot', 'whipped-cream', 'caramel-drizzle', 'latte-art', 'cinnamon')
on conflict do nothing;

-- Link Burger & Savory Snack Add-ons
insert into public.menu_item_addons (menu_item_id, addon_id, is_default)
select mi.id, ma.id, false
from public.menu_items mi
cross join public.menu_addons ma
where mi.procedural_type in ('burger', 'beverage')
  and ma.slug in ('extra-cheese', 'jalapeno', 'mushroom')
on conflict do nothing;

-- Link Pastry / Dessert Add-ons
insert into public.menu_item_addons (menu_item_id, addon_id, is_default)
select mi.id, ma.id, false
from public.menu_items mi
cross join public.menu_addons ma
where mi.procedural_type = 'pastry'
  and ma.slug in ('whipped-cream', 'caramel-drizzle', 'espresso-shot')
on conflict do nothing;

-- Initialize Tables T1..T8 in live_tables
insert into public.live_tables (table_code, table_number, status, is_locked)
select 'T' || n::text, n, 'free', false
from generate_series(1, 8) as n
on conflict (table_code) do nothing;

-- Initialize temporary placeholder secrets (Admin Panel regenerates HMAC-peppered PINs cleanly)
insert into public.live_table_secrets (table_code, pin_hash, pin_plain, wrong_attempts, is_locked)
select
  'T' || n::text,
  encode(digest('seed-placeholder-T' || n::text, 'sha256'), 'hex'),
  lpad((1000 + n * 137)::text, 4, '0'),
  0,
  false
from generate_series(1, 8) as n
on conflict (table_code) do nothing;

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
  ('Specialty Coffee', 'coffee', 'Single-estate beans dialed in daily on our copper bar.', 1),
  ('Wood-Fired Pizza', 'pizza', '48-hour fermented sourdough blistered at 430°C.', 2),
  ('Artisan Burgers', 'burgers', 'Brioche buns baked at dawn, stacked warm.', 3),
  ('Savory Snacks', 'snacks', 'Small plates built for sharing across oak tables.', 4),
  ('Sweet Finishes', 'desserts', 'Caramelized, custardy, never overly sweet.', 5)
on conflict (slug) do nothing;

-- Add-ons
insert into public.menu_addons (name, slug, price, visual_type, sort_order)
values
  ('Extra Fior di Latte Cheese', 'extra-cheese', 70.00, 'cheese', 1),
  ('Roasted Bell Capsicum', 'capsicum', 45.00, 'capsicum', 2),
  ('Kalamata Olives', 'olives', 55.00, 'olives', 3),
  ('Pickled Jalapenos', 'jalapeno', 45.00, 'jalapeno', 4),
  ('Charred Cremini Mushrooms', 'mushroom', 65.00, 'mushroom', 5),
  ('Extra Espresso Shot', 'espresso-shot', 50.00, 'espresso_shot', 6),
  ('Velvet Whipped Cream', 'whipped-cream', 45.00, 'whipped_cream', 7),
  ('Burnt Caramel Drizzle', 'caramel-drizzle', 40.00, 'caramel_drizzle', 8),
  ('Rosetta Oat Latte Art', 'latte-art', 35.00, 'latte_art', 9),
  ('Ceylon Cinnamon Dust', 'cinnamon', 25.00, 'cinnamon', 10)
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
    'Double ristretto pulled over crushed Malabar green cardamom and textured micro-foam.',
    'Warm spice · Roasted hazelnut · Silky finish',
    210.00, 'coffee', true, true, 5, 'veg', 1
  ),
  (
    (select id from cat where slug = 'coffee'),
    'Chikmagalur Pour-Over',
    'chikmagalur-pour-over',
    'Washed estate Arabica brewed tableside through unbleached paper for bright clarity.',
    'Blood orange · Dark cacao · Honey',
    240.00, 'coffee', false, true, 7, 'vegan', 2
  ),
  (
    (select id from cat where slug = 'coffee'),
    'Brown Butter Flat White',
    'brown-butter-flat-white',
    'Velvety double shot kissed with house-browned butter caramel and oat milk.',
    'Toffee · Brioche crust · Smooth cocoa',
    260.00, 'coffee', false, true, 6, 'veg', 3
  ),

  -- Wood-Fired Pizza (3)
  (
    (select id from cat where slug = 'pizza'),
    'Blistered Margherita Verde',
    'blistered-margherita-verde',
    'San Marzano crushed tomatoes, torn fior di latte, cold-pressed olive oil and basil.',
    'Charred crust · Sweet tomato · Fresh basil',
    440.00, 'pizza', true, true, 14, 'veg', 1
  ),
  (
    (select id from cat where slug = 'pizza'),
    'Smoked Pepper & Olive Pie',
    'smoked-pepper-olive',
    'Wood-roasted capsicum ribbons, briny Kalamata olives, garlic confit and aged provolone.',
    'Smoky · Briny · Crisp sourdough edge',
    490.00, 'pizza', false, true, 15, 'veg', 2
  ),
  (
    (select id from cat where slug = 'pizza'),
    'Wild Mushroom & Thyme Bianco',
    'wild-mushroom-bianco',
    'Cremini and oyster mushrooms roasted with thyme over whipped mascarpone crema.',
    'Earthy · Garlicky · Buttered crust',
    520.00, 'pizza', false, true, 16, 'veg', 3
  ),

  -- Artisan Burgers (2)
  (
    (select id from cat where slug = 'burgers'),
    'Crispy Halloumi & Fig Brioche',
    'halloumi-fig-brioche',
    'Seared halloumi slab, spiced fig jam, pickled shallots and peppery arugula.',
    'Salty-sweet · Toasted brioche · Bright',
    390.00, 'burger', false, true, 12, 'veg', 1
  ),
  (
    (select id from cat where slug = 'burgers'),
    'Smashed Herb Chicken Melt',
    'smashed-herb-chicken',
    'Double-seared herb chicken patty, aged cheddar, charred onion relish and garlic aioli.',
    'Savory · Crisp edges · Tangy relish',
    430.00, 'burger', false, true, 13, 'non-veg', 2
  ),

  -- Savory Snacks (2)
  (
    (select id from cat where slug = 'snacks'),
    'Rosemary Sea-Salt Focaccia',
    'rosemary-focaccia',
    'Pillow-soft olive oil focaccia served warm with whipped garlic ricotta dip.',
    'Airy crumb · Flaky sea salt · Herb oil',
    260.00, 'pastry', false, true, 8, 'veg', 1
  ),
  (
    (select id from cat where slug = 'snacks'),
    'Truffle Parmesan Potato Wedges',
    'truffle-potato-wedges',
    'Twice-cooked fingerling wedges tossed in white truffle oil and cracked pepper.',
    'Crisp skin · Fluffy center · Umami',
    280.00, 'beverage', false, true, 10, 'veg', 2
  ),

  -- Sweet Finishes (2)
  (
    (select id from cat where slug = 'desserts'),
    'Burnt Basque Cheesecake',
    'burnt-basque-cheesecake',
    'Caramelized mahogany top with a spoonably soft vanilla bean center.',
    'Toasted sugar · Custard · Tangy cream',
    320.00, 'pastry', false, true, 5, 'egg', 1
  ),
  (
    (select id from cat where slug = 'desserts'),
    'Espresso Tiramisu Jar',
    'espresso-tiramisu',
    'Savoiardi soaked in fresh house espresso, layered with mascarpone and dark cocoa.',
    'Bittersweet · Velvety · Cold brew kick',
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

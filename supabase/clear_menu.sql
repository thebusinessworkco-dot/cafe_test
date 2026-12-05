-- ============================================================================
-- CLEAR FULL MENU IN SUPABASE (Safe: Keeps Settings, Tables, PINs & Orders)
-- Run in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

begin;

delete from public.menu_item_addons;
delete from public.live_cart_items;
delete from public.menu_items;
delete from public.menu_addons;
delete from public.categories;

commit;

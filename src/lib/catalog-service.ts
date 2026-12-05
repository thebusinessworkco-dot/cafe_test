import crypto from "crypto";
import { getDevMemoryState } from "@/lib/dev-memory-store";
import { isSupabaseAdminConfigured } from "@/lib/env";
import {
  LOCAL_DISH_IMAGE_BY_SLUG,
  resolveDishImageUrl,
} from "@/lib/seed-catalog";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getCafeSettingsServer,
  invalidateCafeSettingsCache,
} from "@/lib/table-service";
import type {
  AddonVisualType,
  CafeSettings,
  Category,
  DietaryTag,
  MenuAddon,
  MenuItem,
  ProceduralDishType,
} from "@/types/cafe";

export interface PublicCatalog {
  settings: CafeSettings;
  categories: Category[];
  items: MenuItem[];
  addons: MenuAddon[];
}

const CATALOG_CACHE_TTL_MS = 30_000;

interface CatalogCacheEntry {
  expiresAt: number;
  data: PublicCatalog;
}

const globalForCatalogCache = globalThis as typeof globalThis & {
  __hpCatalogCache?: Map<string, CatalogCacheEntry>;
};

function getCatalogCacheMap(): Map<string, CatalogCacheEntry> {
  if (!globalForCatalogCache.__hpCatalogCache) {
    globalForCatalogCache.__hpCatalogCache = new Map();
  }
  return globalForCatalogCache.__hpCatalogCache;
}

export function invalidateCatalogCache() {
  globalForCatalogCache.__hpCatalogCache?.clear();
  invalidateCafeSettingsCache();
}

function normalizeMenuItem(
  row: Record<string, unknown>,
  addons: MenuAddon[] = []
): MenuItem {
  const slug = String(row.slug);
  const categoryId = String(row.category_id);
  const sortOrder = Number(row.sort_order ?? 0);
  const rawImage = row.image_url ? String(row.image_url) : "";
  const resolvedImage =
    !rawImage || rawImage.startsWith("/images/dishes/")
      ? (LOCAL_DISH_IMAGE_BY_SLUG[slug] ??
        (rawImage || resolveDishImageUrl(slug, categoryId, sortOrder)))
      : rawImage;
  return {
    id: String(row.id),
    category_id: categoryId,
    name: String(row.name),
    slug,
    description: String(row.description ?? ""),
    tasting_note: String(row.tasting_note ?? ""),
    base_price: Number(row.base_price),
    image_url: resolvedImage,
    model_url: row.model_url ? String(row.model_url) : null,
    procedural_type: (row.procedural_type as ProceduralDishType) || "none",
    is_chef_pick: Boolean(row.is_chef_pick),
    is_available_today: Boolean(row.is_available_today),
    prep_time_mins: Number(row.prep_time_mins ?? 12),
    dietary_tag: (row.dietary_tag as DietaryTag) || "veg",
    sort_order: Number(row.sort_order ?? 0),
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
    addons,
  };
}

function normalizeAddon(row: Record<string, unknown>): MenuAddon {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    price: Number(row.price),
    visual_type: (row.visual_type as AddonVisualType) || "none",
    is_available: Boolean(row.is_available),
    sort_order: Number(row.sort_order ?? 0),
  };
}

export async function getPublicCatalog(options?: {
  includeInactiveCategories?: boolean;
}): Promise<PublicCatalog> {
  const includeInactive = options?.includeInactiveCategories ?? false;
  const supabase = getSupabaseAdminClient();

  if (!supabase || !isSupabaseAdminConfigured()) {
    const settings = await getCafeSettingsServer();
    const store = getDevMemoryState();
    const categories = Array.from(store.categories.values())
      .filter((c) => includeInactive || c.is_active)
      .sort((a, b) => a.sort_order - b.sort_order);

    const addons = Array.from(store.addons.values()).sort(
      (a, b) => a.sort_order - b.sort_order
    );
    const addonMap = new Map(addons.map((a) => [a.id, a]));

    const items = Array.from(store.menuItems.values())
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((item) => {
        const linkedAddons = store.itemAddons
          .filter((l) => l.menu_item_id === item.id)
          .map((l) => addonMap.get(l.addon_id))
          .filter((a): a is MenuAddon => Boolean(a))
          .sort((a, b) => a.sort_order - b.sort_order);
        return {
          ...item,
          image_url:
            item.image_url ??
            resolveDishImageUrl(item.slug, item.category_id, item.sort_order),
          addons: linkedAddons,
        };
      });

    return { settings, categories, items, addons };
  }

  const cacheKey = includeInactive ? "all" : "active";
  const cacheMap = getCatalogCacheMap();
  const cached = cacheMap.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const [settings, catRes, itemRes, addonRes, linkRes] = await Promise.all([
    getCafeSettingsServer(),
    supabase.from("categories").select("*").order("sort_order", { ascending: true }).range(0, 499),
    supabase.from("menu_items").select("*").order("sort_order", { ascending: true }).range(0, 4999),
    supabase.from("menu_addons").select("*").order("sort_order", { ascending: true }).range(0, 499),
    supabase.from("menu_item_addons").select("menu_item_id, addon_id").range(0, 9999),
  ]);

  const categories = ((catRes.data ?? []) as Category[]).filter(
    (c) => includeInactive || c.is_active
  );
  const allowedCategoryIds = new Set(categories.map((c) => c.id));
  const addons = ((addonRes.data ?? []) as Record<string, unknown>[]).map(
    normalizeAddon
  );
  const addonMap = new Map(addons.map((a) => [a.id, a]));

  const linksByItem = new Map<string, MenuAddon[]>();
  for (const link of (linkRes.data ?? []) as Array<{
    menu_item_id: string;
    addon_id: string;
  }>) {
    const addon = addonMap.get(link.addon_id);
    if (!addon) continue;
    const list = linksByItem.get(link.menu_item_id) ?? [];
    list.push(addon);
    linksByItem.set(link.menu_item_id, list);
  }

  const items = ((itemRes.data ?? []) as Record<string, unknown>[])
    .filter(
      (row) => includeInactive || allowedCategoryIds.has(String(row.category_id))
    )
    .map((row) => {
      const itemAddons = (linksByItem.get(String(row.id)) ?? []).sort(
        (a, b) => a.sort_order - b.sort_order
      );
      return normalizeMenuItem(row, itemAddons);
    });

  const result = { settings, categories, items, addons };
  cacheMap.set(cacheKey, {
    expiresAt: Date.now() + CATALOG_CACHE_TTL_MS,
    data: result,
  });
  return result;
}

export async function getMenuItemWithAddons(
  menuItemId: string
): Promise<MenuItem | null> {
  const catalog = await getPublicCatalog({ includeInactiveCategories: true });
  return catalog.items.find((i) => i.id === menuItemId) ?? null;
}

export async function toggleMenuItemAvailability(
  menuItemId: string,
  isAvailableToday: boolean
): Promise<MenuItem | null> {
  const supabase = getSupabaseAdminClient();
  const now = new Date().toISOString();

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const item = store.menuItems.get(menuItemId);
    if (!item) return null;
    item.is_available_today = isAvailableToday;
    item.updated_at = now;
    return getMenuItemWithAddons(menuItemId);
  }

  const { data, error } = await supabase
    .from("menu_items")
    .update({ is_available_today: isAvailableToday, updated_at: now })
    .eq("id", menuItemId)
    .select("*")
    .maybeSingle();

  if (error || !data) return null;
  invalidateCatalogCache();
  return getMenuItemWithAddons(menuItemId);
}

export interface UpsertMenuItemInput {
  category_id: string;
  name: string;
  slug: string;
  description: string;
  tasting_note?: string;
  base_price: number;
  image_url?: string | null;
  model_url?: string | null;
  procedural_type?: ProceduralDishType;
  is_chef_pick?: boolean;
  is_available_today?: boolean;
  prep_time_mins?: number;
  dietary_tag?: DietaryTag;
  sort_order?: number;
  addon_ids?: string[];
}

export async function createMenuItem(
  input: UpsertMenuItemInput
): Promise<MenuItem> {
  const now = new Date().toISOString();
  const supabase = getSupabaseAdminClient();

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const id = crypto.randomUUID();
    const item: MenuItem = {
      id,
      category_id: input.category_id,
      name: input.name,
      slug: input.slug,
      description: input.description,
      tasting_note: input.tasting_note ?? "",
      base_price: Number(input.base_price),
      image_url: input.image_url ?? null,
      model_url: input.model_url ?? null,
      procedural_type: input.procedural_type ?? "none",
      is_chef_pick: input.is_chef_pick ?? false,
      is_available_today: input.is_available_today ?? true,
      prep_time_mins: input.prep_time_mins ?? 12,
      dietary_tag: input.dietary_tag ?? "veg",
      sort_order: input.sort_order ?? store.menuItems.size + 1,
      created_at: now,
      updated_at: now,
    };
    store.menuItems.set(id, item);
    if (input.addon_ids?.length) {
      for (const addonId of input.addon_ids) {
        if (store.addons.has(addonId)) {
          store.itemAddons.push({ menu_item_id: id, addon_id: addonId });
        }
      }
    }
    const hydrated = await getMenuItemWithAddons(id);
    return hydrated!;
  }

  const { data, error } = await supabase
    .from("menu_items")
    .insert({
      category_id: input.category_id,
      name: input.name,
      slug: input.slug,
      description: input.description,
      tasting_note: input.tasting_note ?? "",
      base_price: input.base_price,
      image_url: input.image_url ?? null,
      model_url: input.model_url ?? null,
      procedural_type: input.procedural_type ?? "none",
      is_chef_pick: input.is_chef_pick ?? false,
      is_available_today: input.is_available_today ?? true,
      prep_time_mins: input.prep_time_mins ?? 12,
      dietary_tag: input.dietary_tag ?? "veg",
      sort_order: input.sort_order ?? 0,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create menu item.");
  }

  if (input.addon_ids?.length) {
    await supabase.from("menu_item_addons").insert(
      input.addon_ids.map((addon_id) => ({
        menu_item_id: data.id,
        addon_id,
      }))
    );
  }

  invalidateCatalogCache();
  const hydrated = await getMenuItemWithAddons(String(data.id));
  return hydrated!;
}

export async function updateMenuItem(
  menuItemId: string,
  patch: Partial<UpsertMenuItemInput>
): Promise<MenuItem | null> {
  const now = new Date().toISOString();
  const supabase = getSupabaseAdminClient();

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const existing = store.menuItems.get(menuItemId);
    if (!existing) return null;

    const { addon_ids, ...fields } = patch;
    const updated: MenuItem = {
      ...existing,
      ...fields,
      base_price:
        fields.base_price !== undefined
          ? Number(fields.base_price)
          : existing.base_price,
      updated_at: now,
    };
    store.menuItems.set(menuItemId, updated);

    if (addon_ids !== undefined) {
      store.itemAddons = store.itemAddons.filter(
        (l) => l.menu_item_id !== menuItemId
      );
      for (const addonId of addon_ids) {
        if (store.addons.has(addonId)) {
          store.itemAddons.push({ menu_item_id: menuItemId, addon_id: addonId });
        }
      }
    }
    return getMenuItemWithAddons(menuItemId);
  }

  const { addon_ids, ...fields } = patch;
  if (Object.keys(fields).length > 0) {
    const { error } = await supabase
      .from("menu_items")
      .update({ ...fields, updated_at: now })
      .eq("id", menuItemId);
    if (error) throw new Error(error.message);
  }

  if (addon_ids !== undefined) {
    await supabase
      .from("menu_item_addons")
      .delete()
      .eq("menu_item_id", menuItemId);
    if (addon_ids.length > 0) {
      await supabase.from("menu_item_addons").insert(
        addon_ids.map((addon_id) => ({
          menu_item_id: menuItemId,
          addon_id,
        }))
      );
    }
  }

  invalidateCatalogCache();
  return getMenuItemWithAddons(menuItemId);
}

export async function deleteMenuItem(menuItemId: string): Promise<boolean> {
  const supabase = getSupabaseAdminClient();
  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const deleted = store.menuItems.delete(menuItemId);
    store.itemAddons = store.itemAddons.filter(
      (l) => l.menu_item_id !== menuItemId
    );
    return deleted;
  }

  const { error } = await supabase
    .from("menu_items")
    .delete()
    .eq("id", menuItemId);
  invalidateCatalogCache();
  return !error;
}

export async function updateCafeSettings(
  patch: Partial<Omit<CafeSettings, "id" | "updated_at">>
): Promise<CafeSettings> {
  const now = new Date().toISOString();
  const supabase = getSupabaseAdminClient();

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    store.settings = {
      ...store.settings,
      ...patch,
      updated_at: now,
    };
    return store.settings;
  }

  const { data, error } = await supabase
    .from("cafe_settings")
    .update({ ...patch, updated_at: now })
    .eq("id", 1)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to update cafe settings.");
  }
  invalidateCatalogCache();
  return {
    ...data,
    gst_rate: Number(data.gst_rate),
  } as CafeSettings;
}

import { describe, expect, it } from "vitest";
import { getVariantPriceLabel } from "@/lib/dish-variants";
import { CUSTOMER_UI_COPY, TABLE_GATE_COPY } from "@/lib/i18n";
import {
  ADDON_HI_BY_SLUG,
  CATEGORY_HI_BY_SLUG,
  DISH_HI_BY_SLUG,
  localizeAddonName,
  localizeCategoryName,
  localizeDishDescription,
  localizeDishName,
} from "@/lib/menu-i18n-hi";
import { searchMenuItems } from "@/lib/menu-search";
import {
  SEED_ADDONS,
  SEED_CATEGORIES,
  SEED_MENU_ITEMS,
} from "@/lib/seed-catalog";

describe("Hindi table & menu localization", () => {
  it("translates every seed category to Hindi", () => {
    for (const cat of SEED_CATEGORIES) {
      const hi = CATEGORY_HI_BY_SLUG[cat.slug];
      expect(hi, `Missing Hindi category for ${cat.slug}`).toBeTruthy();
      expect(localizeCategoryName(cat.slug, cat.name, "hi")).toBe(hi);
      expect(localizeCategoryName(cat.slug, cat.name, "en")).toBe(cat.name);
    }
  });

  it("translates every seed addon to Hindi", () => {
    for (const addon of SEED_ADDONS) {
      const hi = ADDON_HI_BY_SLUG[addon.slug];
      expect(hi, `Missing Hindi addon for ${addon.slug}`).toBeTruthy();
      expect(localizeAddonName(addon.slug, addon.name, "hi")).toBe(hi);
    }
  });

  it("translates every seed menu item name and description to Hindi", () => {
    for (const item of SEED_MENU_ITEMS) {
      const hi = DISH_HI_BY_SLUG[item.slug];
      expect(hi?.name, `Missing Hindi name for ${item.slug}`).toBeTruthy();
      expect(
        hi?.description,
        `Missing Hindi description for ${item.slug}`
      ).toBeTruthy();
      expect(localizeDishName(item.slug, item.name, "hi")).toBe(hi.name);
      expect(
        localizeDishDescription(item.slug, item.description, "hi")
      ).toBe(hi.description);
    }
  });

  it("keeps prices in English digits when formatting Hindi variant labels", () => {
    const soup = SEED_MENU_ITEMS.find((i) => i.slug === "manchow-soup");
    expect(soup).toBeDefined();
    const withAddons = {
      ...soup!,
      addons: SEED_ADDONS.filter((a) => a.slug.startsWith("protein-")).slice(0, 1),
    };
    const labelHi = getVariantPriceLabel(withAddons, "₹", "hi");
    expect(labelHi).toBe("वेज ₹149 · चिकन ₹169");
  });

  it("supports searching menu items with Hindi keywords", () => {
    const catMap = new Map(SEED_CATEGORIES.map((c) => [c.id, c.name.toLowerCase()]));
    const results = searchMenuItems(SEED_MENU_ITEMS, "पनीर", catMap);
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((r) => r.slug === "tandoori-paneer-pizza")).toBe(true);
  });

  it("provides Hindi UI copy for table gate and order flow", () => {
    expect(TABLE_GATE_COPY.hi.unlockTable).toBe("टेबल मेनू खोलें");
    expect(CUSTOMER_UI_COPY.hi.orderNow).toBe("अभी ऑर्डर करें");
    expect(CUSTOMER_UI_COPY.hi.confirmOrder).toBe("ऑर्डर कन्फर्म करें");
    expect(CUSTOMER_UI_COPY.hi.orders).toBe("ऑर्डर");
  });
});

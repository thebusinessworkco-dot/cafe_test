import type { MenuAddon, MenuItem } from "@/types/cafe";

export interface DishAddonGroups {
  sizeUpgrades: MenuAddon[];
  proteinUpgrades: MenuAddon[];
  extraAddons: MenuAddon[];
}

export interface StyleChoiceGroup {
  label: string;
  options: string[];
}

export function splitDishAddons(item: MenuItem): DishAddonGroups {
  const available = (item.addons ?? []).filter((a) => a.is_available);
  return {
    sizeUpgrades: available.filter((a) => a.slug.startsWith("upgrade-")),
    proteinUpgrades: available.filter((a) => a.slug.startsWith("protein-")),
    extraAddons: available.filter(
      (a) => !a.slug.startsWith("upgrade-") && !a.slug.startsWith("protein-")
    ),
  };
}

export function getVariantPriceLabel(
  item: MenuItem,
  currencySymbol: string
): string | null {
  const { sizeUpgrades, proteinUpgrades } = splitDishAddons(item);
  if (sizeUpgrades.length > 0) {
    const large = sizeUpgrades[0];
    return `8" ${currencySymbol}${item.base_price} · 11" ${currencySymbol}${item.base_price + large.price}`;
  }
  if (proteinUpgrades.length > 0) {
    const parts = [`Veg ${currencySymbol}${item.base_price}`];
    for (const p of proteinUpgrades) {
      const shortLabel = p.slug.includes("seafood") ? "Seafood" : "Chicken";
      parts.push(`${shortLabel} ${currencySymbol}${item.base_price + p.price}`);
    }
    return parts.join(" · ");
  }
  return null;
}

export function getDishStyleChoice(item: MenuItem): StyleChoiceGroup | null {
  const lowerName = item.name.toLowerCase();
  const lowerDesc = item.description.toLowerCase();

  if (lowerName.includes("rice / noodles")) {
    return { label: "Choose Rice or Noodles", options: ["Fried Rice", "Noodles"] };
  }
  if (lowerName.includes("peri peri") && (lowerName.includes("jerk") || lowerDesc.includes("peri peri or jerk"))) {
    return { label: "Choose Spice", options: ["Peri Peri", "Jerk Spice"] };
  }
  if (lowerDesc.includes("bbq or peri peri")) {
    return { label: "Choose Marinade", options: ["BBQ Glaze", "Peri Peri"] };
  }
  if (lowerDesc.includes("black bean/manchurian")) {
    return { label: "Choose Sauce", options: ["Black Bean Sauce", "Manchurian Sauce"] };
  }
  if (lowerName.includes("red & green")) {
    return { label: "Choose Curry", options: ["Red Curry", "Green Curry"] };
  }
  if (lowerDesc.includes("mushroom / corn / chicken")) {
    return { label: "Soup Base (for Veg)", options: ["Mushroom", "Sweet Corn"] };
  }
  if (lowerName.includes("fresh lime soda")) {
    return { label: "Choose Taste", options: ["Sweet & Salted", "Sweet Only", "Salted Only"] };
  }
  return null;
}

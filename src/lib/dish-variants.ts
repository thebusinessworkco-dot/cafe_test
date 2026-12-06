import type { CafeLanguage } from "@/lib/i18n";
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
  currencySymbol: string,
  lang: CafeLanguage = "en"
): string | null {
  const { sizeUpgrades, proteinUpgrades } = splitDishAddons(item);
  if (sizeUpgrades.length > 0) {
    const large = sizeUpgrades[0];
    return `8" ${currencySymbol}${item.base_price} · 11" ${currencySymbol}${item.base_price + large.price}`;
  }
  if (proteinUpgrades.length > 0) {
    const vegLabel = lang === "hi" ? "वेज" : "Veg";
    const parts = [`${vegLabel} ${currencySymbol}${item.base_price}`];
    for (const p of proteinUpgrades) {
      const shortLabel = p.slug.includes("seafood")
        ? lang === "hi"
          ? "सीफ़ूड"
          : "Seafood"
        : lang === "hi"
          ? "चिकन"
          : "Chicken";
      parts.push(`${shortLabel} ${currencySymbol}${item.base_price + p.price}`);
    }
    return parts.join(" · ");
  }
  return null;
}

export interface StyleChoiceOption {
  value: string;
  label: string;
}

export function getDishStyleChoice(
  item: MenuItem,
  lang: CafeLanguage = "en"
): { label: string; options: string[]; localizedOptions: StyleChoiceOption[] } | null {
  const lowerName = item.name.toLowerCase();
  const lowerDesc = item.description.toLowerCase();

  const wrap = (
    enLabel: string,
    hiLabel: string,
    opts: Array<[string, string]>
  ) => ({
    label: lang === "hi" ? hiLabel : enLabel,
    options: opts.map(([en]) => en),
    localizedOptions: opts.map(([en, hi]) => ({
      value: en,
      label: lang === "hi" ? hi : en,
    })),
  });

  if (lowerName.includes("rice / noodles")) {
    return wrap("Choose Rice or Noodles", "राइस या नूडल्स चुनें", [
      ["Fried Rice", "फ्राइड राइस"],
      ["Noodles", "नूडल्स"],
    ]);
  }
  if (lowerName.includes("peri peri") && (lowerName.includes("jerk") || lowerDesc.includes("peri peri or jerk"))) {
    return wrap("Choose Spice", "मसाला चुनें", [
      ["Peri Peri", "पेरी-पेरी"],
      ["Jerk Spice", "जर्क स्पाइस"],
    ]);
  }
  if (lowerDesc.includes("bbq or peri peri")) {
    return wrap("Choose Marinade", "मैरिनेड चुनें", [
      ["BBQ Glaze", "BBQ ग्लेज़"],
      ["Peri Peri", "पेरी-पेरी"],
    ]);
  }
  if (lowerDesc.includes("black bean/manchurian")) {
    return wrap("Choose Sauce", "सॉस चुनें", [
      ["Black Bean Sauce", "ब्लैक बीन सॉस"],
      ["Manchurian Sauce", "मंचूरियन सॉस"],
    ]);
  }
  if (lowerName.includes("red & green")) {
    return wrap("Choose Curry", "करी चुनें", [
      ["Red Curry", "रेड करी"],
      ["Green Curry", "ग्रीन करी"],
    ]);
  }
  if (lowerDesc.includes("mushroom / corn / chicken")) {
    return wrap("Soup Base (for Veg)", "सूप बेस (वेज के लिए)", [
      ["Mushroom", "मशरूम"],
      ["Sweet Corn", "स्वीट कॉर्न"],
    ]);
  }
  if (lowerName.includes("fresh lime soda")) {
    return wrap("Choose Taste", "स्वाद चुनें", [
      ["Sweet & Salted", "मीठा और नमकीन"],
      ["Sweet Only", "केवल मीठा"],
      ["Salted Only", "केवल नमकीन"],
    ]);
  }
  return null;
}

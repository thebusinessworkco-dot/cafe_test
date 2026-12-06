import { CATEGORY_HI_BY_SLUG, DISH_HI_BY_SLUG } from "@/lib/menu-i18n-hi";
import type { MenuItem } from "@/types/cafe";

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Ranks and filters menu items for a search query so exact dish-name and
 * category matches always appear first, avoiding false substring matches like
 * "ice" -> "slices/spices" or secondary description matches outranking titles.
 */
export function searchMenuItems(
  items: MenuItem[],
  rawQuery: string,
  categoryNameById: Map<string, string>
): MenuItem[] {
  const cleaned = rawQuery.trim().toLowerCase();
  if (!cleaned) return items;

  const terms = cleaned.split(/\s+/).filter(Boolean);
  if (terms.length === 0) return items;

  const scored: Array<{ item: MenuItem; score: number; index: number }> = [];

  for (let index = 0; index < items.length; index++) {
    const item = items[index];
    const nameLower = item.name.toLowerCase();
    const descLower = item.description.toLowerCase();
    const catLower = categoryNameById.get(item.category_id) ?? "";
    const hiEntry = DISH_HI_BY_SLUG[item.slug];
    const hiName = hiEntry?.name.toLowerCase() ?? "";
    const hiDesc = hiEntry?.description.toLowerCase() ?? "";
    const hiCats = Object.values(CATEGORY_HI_BY_SLUG);
    void hiCats;

    let totalScore = 0;
    let allTermsMatched = true;

    for (const term of terms) {
      const esc = escapeRegex(term);
      const wordExactRe = new RegExp(`(?:^|[^a-z0-9])${esc}(?:$|[^a-z0-9])`);
      const wordPrefixRe = new RegExp(`(?:^|[^a-z0-9])${esc}`);

      let termScore = 0;

      if (nameLower.startsWith(term)) {
        termScore = Math.max(termScore, 140);
      }
      if (wordExactRe.test(nameLower)) {
        termScore = Math.max(termScore, 120);
      } else if (wordPrefixRe.test(nameLower)) {
        termScore = Math.max(termScore, 95);
      } else if (term.length >= 4 && nameLower.includes(term)) {
        termScore = Math.max(termScore, 75);
      }

      if (catLower) {
        if (wordExactRe.test(catLower)) {
          termScore = Math.max(termScore, 65);
        } else if (wordPrefixRe.test(catLower)) {
          termScore = Math.max(termScore, 55);
        }
      }

      if (wordExactRe.test(descLower)) {
        termScore = Math.max(termScore, 25);
      } else if (term.length >= 4 && wordPrefixRe.test(descLower)) {
        termScore = Math.max(termScore, 15);
      }

      if (hiName && hiName.includes(term)) {
        termScore = Math.max(termScore, 110);
      } else if (hiDesc && hiDesc.includes(term)) {
        termScore = Math.max(termScore, 20);
      }

      if (termScore === 0) {
        allTermsMatched = false;
        break;
      }
      totalScore += termScore;
    }

    if (allTermsMatched) {
      scored.push({ item, score: totalScore, index });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.map((entry) => entry.item);
}

import type { BillSummary, CafeSettings, OrderItemSnapshot } from "@/types/cafe";

const DEFAULT_FREE_COFFEE_CAP = 210;

export function calculateFreeCoffeeDiscount(
  items: OrderItemSnapshot[],
  coffeeItemIds: Set<string>
): number {
  const coffeeLine = items.find(
    (line) =>
      coffeeItemIds.has(line.menu_item_id) ||
      line.name.toLowerCase().includes("coffee") ||
      line.name.toLowerCase().includes("cortado") ||
      line.name.toLowerCase().includes("latte") ||
      line.name.toLowerCase().includes("espresso") ||
      line.name.toLowerCase().includes("pour-over")
  );
  if (coffeeLine) {
    return roundCurrency(coffeeLine.unit_base_price);
  }
  const subtotal = items.reduce((sum, i) => sum + i.line_total, 0);
  return roundCurrency(Math.min(DEFAULT_FREE_COFFEE_CAP, subtotal));
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Server-authoritative line total calculation.
 */
export function calculateLineTotal(params: {
  basePrice: number;
  addonPrices: number[];
  quantity: number;
}): number {
  const safeQty = Math.max(1, Math.min(50, Math.floor(params.quantity)));
  const addonsSum = params.addonPrices.reduce((sum, p) => sum + Math.max(0, p), 0);
  const unitPrice = Math.max(0, params.basePrice) + addonsSum;
  return roundCurrency(unitPrice * safeQty);
}

/**
 * Computes bill breakdown including loyalty discount and GST / CGST+SGST split.
 */
export function calculateBillSummary(params: {
  subtotal: number;
  discount?: number;
  settings: Pick<CafeSettings, "gst_enabled" | "gst_rate" | "cgst_sgst_split">;
}): BillSummary {
  const subtotal = roundCurrency(Math.max(0, params.subtotal));
  const discount = roundCurrency(
    Math.min(subtotal, Math.max(0, params.discount ?? 0))
  );
  const taxableAmount = roundCurrency(Math.max(0, subtotal - discount));

  const gstRate = params.settings.gst_enabled
    ? Math.max(0, params.settings.gst_rate)
    : 0;
  const gstAmount = roundCurrency((taxableAmount * gstRate) / 100);

  let cgstAmount = 0;
  let sgstAmount = 0;
  if (params.settings.gst_enabled && params.settings.cgst_sgst_split) {
    cgstAmount = roundCurrency(gstAmount / 2);
    sgstAmount = roundCurrency(gstAmount - cgstAmount);
  }

  const grandTotal = roundCurrency(taxableAmount + gstAmount);

  return {
    subtotal,
    discount,
    taxableAmount,
    gstRate,
    gstAmount,
    cgstAmount,
    sgstAmount,
    grandTotal,
  };
}

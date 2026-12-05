import { getPublicCatalog } from "@/lib/catalog-service";
import { getTableOrders } from "@/lib/order-service";
import {
  calculateBillSummary,
  calculateFreeCoffeeDiscount,
  roundCurrency,
} from "@/lib/pricing";
import {
  lookupCustomerByMobile,
  normalizeMobile,
  recordSaleToSheets,
} from "@/lib/sheets-service";
import { closeTableSession, getTableGateState } from "@/lib/table-service";
import type { GeneratedInvoice, OrderItemSnapshot } from "@/types/cafe";

export class BillingError extends Error {
  status: number;
  constructor(message: string, status: number = 400) {
    super(message);
    this.status = status;
  }
}

export async function settleTableBill(params: {
  tableCode: string;
  mobile: string;
  customerName: string;
  applyFreeCoffee?: boolean;
  dateKeyOverride?: string;
}): Promise<GeneratedInvoice> {
  const mobile = normalizeMobile(params.mobile);
  if (mobile.length < 8) {
    throw new BillingError("Enter a valid customer mobile number.", 400);
  }
  const customerName = params.customerName.trim();
  if (customerName.length < 1) {
    throw new BillingError("Enter customer name for the bill.", 400);
  }

  const gate = await getTableGateState(params.tableCode);
  if (!gate || !gate.table.active_session_id) {
    throw new BillingError(
      `Table ${params.tableCode} has no active session to settle.`,
      409
    );
  }

  const sessionId = gate.table.active_session_id;
  const [ordersView, catalog, lookup] = await Promise.all([
    getTableOrders(sessionId),
    getPublicCatalog({ includeInactiveCategories: true }),
    lookupCustomerByMobile(mobile),
  ]);

  const allItems: OrderItemSnapshot[] = ordersView.orders.flatMap(
    (o) => o.items_snapshot
  );
  if (allItems.length === 0) {
    throw new BillingError(
      `Table ${params.tableCode} has no placed orders yet.`,
      400
    );
  }

  const subtotal = roundCurrency(
    allItems.reduce((sum, item) => sum + item.line_total, 0)
  );

  const coffeeIds = new Set(
    catalog.items
      .filter((i) => i.procedural_type === "coffee")
      .map((i) => i.id)
  );

  const canRedeem = lookup.eligibleForFreeCoffee;
  const freeCoffeeApplied = Boolean(params.applyFreeCoffee && canRedeem);
  const discount = freeCoffeeApplied
    ? calculateFreeCoffeeDiscount(allItems, coffeeIds)
    : 0;

  const bill = calculateBillSummary({
    subtotal,
    discount,
    settings: catalog.settings,
  });

  const now = new Date();
  const dateKey =
    params.dateKeyOverride || now.toISOString().slice(0, 10);
  const issuedAt = now.toISOString();

  const sheetRes = await recordSaleToSheets({
    tableCode: params.tableCode,
    mobile,
    customerName,
    items: allItems,
    bill,
    applyFreeCoffee: freeCoffeeApplied,
    dateKey,
    issuedAt,
  });

  await closeTableSession(params.tableCode);

  return {
    invoiceNumber: sheetRes.invoiceNumber,
    issuedAt,
    dateKey,
    tableCode: params.tableCode,
    cafeName: catalog.settings.cafe_name,
    address: catalog.settings.address,
    gstin: catalog.settings.gstin,
    invoiceFooter: catalog.settings.invoice_footer,
    currencySymbol: catalog.settings.currency_symbol,
    customer: sheetRes.customer,
    items: allItems,
    bill,
    freeCoffeeApplied,
    loyaltyMessage: sheetRes.loyaltyMessage,
  };
}

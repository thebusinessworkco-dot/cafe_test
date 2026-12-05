import { google, type sheets_v4 } from "googleapis";
import { getDevMemoryState } from "@/lib/dev-memory-store";
import {
  getGoogleServiceAccountEmail,
  getGoogleServiceAccountPrivateKey,
  getGoogleSheetsSpreadsheetId,
  isGoogleSheetsConfigured,
} from "@/lib/env";
import { isLoyaltyExpired } from "@/lib/loyalty";
import { roundCurrency } from "@/lib/pricing";
import { SHEETS_HEADERS, SHEETS_TABS } from "@/lib/sheets-schema";
import type {
  BillSummary,
  CustomerProfile,
  OrderItemSnapshot,
} from "@/types/cafe";

const LOCK_KEY = "__hearth_and_pour_sheets_mutex__";
let tabsInitialized = false;

/**
 * Serializes all Google Sheets read-modify-write operations in-process
 * so simultaneous bills never overwrite shared summary counters.
 */
async function withSheetsLock<T>(fn: () => Promise<T>): Promise<T> {
  const g = globalThis as Record<string, unknown>;
  const currentChain = (g[LOCK_KEY] as Promise<unknown> | undefined) ?? Promise.resolve();

  let release!: () => void;
  const nextGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  g[LOCK_KEY] = currentChain.then(() => nextGate);

  await currentChain;
  try {
    return await fn();
  } finally {
    release();
  }
}

export function normalizeMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export interface CustomerLookupResult {
  found: boolean;
  customer: CustomerProfile | null;
  eligibleForFreeCoffee: boolean;
}

function getGoogleSheetsClient(): {
  sheets: sheets_v4.Sheets;
  spreadsheetId: string;
} | null {
  const spreadsheetId = getGoogleSheetsSpreadsheetId();
  const email = getGoogleServiceAccountEmail();
  const key = getGoogleServiceAccountPrivateKey();
  if (!spreadsheetId || !email || !key) return null;

  const auth = new google.auth.JWT({
    email,
    key,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return { sheets: google.sheets({ version: "v4", auth }), spreadsheetId };
}

async function ensureTabsReady(
  sheets: sheets_v4.Sheets,
  spreadsheetId: string
): Promise<void> {
  if (tabsInitialized) return;
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const existing = new Set(
    (meta.data.sheets ?? []).map((s) => s.properties?.title).filter(Boolean)
  );
  const missing = Object.values(SHEETS_TABS).filter((t) => !existing.has(t));
  if (missing.length > 0) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: missing.map((title) => ({ addSheet: { properties: { title } } })),
      },
    });
  }

  for (const title of Object.values(SHEETS_TABS)) {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `'${title}'!A1:Z1`,
    });
    if (!res.data.values || res.data.values.length === 0) {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `'${title}'!A1`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [SHEETS_HEADERS[title]] },
      });
    }
  }
  tabsInitialized = true;
}

export async function lookupCustomerByMobile(
  rawMobile: string
): Promise<CustomerLookupResult> {
  const mobile = normalizeMobile(rawMobile);
  if (mobile.length < 8) {
    return { found: false, customer: null, eligibleForFreeCoffee: false };
  }

  const client = getGoogleSheetsClient();
  if (!client || !isGoogleSheetsConfigured()) {
    const ledger = getDevMemoryState().sheetsLedger;
    const customer = ledger.customers.find((c) => c.mobile === mobile) ?? null;
    return {
      found: Boolean(customer),
      customer: customer ? { ...customer } : null,
      eligibleForFreeCoffee: Boolean(customer && customer.stamps >= 5),
    };
  }

  await ensureTabsReady(client.sheets, client.spreadsheetId);
  const res = await client.sheets.spreadsheets.values.get({
    spreadsheetId: client.spreadsheetId,
    range: `'${SHEETS_TABS.CUSTOMERS}'!A2:F`,
  });

  const rows = res.data.values ?? [];
  const match = rows.find((r) => normalizeMobile(String(r[0] ?? "")) === mobile);
  if (!match) {
    return { found: false, customer: null, eligibleForFreeCoffee: false };
  }

  const rawStamps = Number(match[3] ?? 0);
  const lastVisitDate = String(match[4] ?? "");
  const expired = rawStamps > 0 && isLoyaltyExpired(lastVisitDate);

  const customer: CustomerProfile = {
    mobile: normalizeMobile(String(match[0] ?? "")),
    name: String(match[1] ?? ""),
    total_visits: Number(match[2] ?? 0),
    stamps: expired ? 0 : rawStamps,
    last_visit_date: lastVisitDate,
    free_coffees_redeemed: Number(match[5] ?? 0),
  };

  return {
    found: true,
    customer,
    eligibleForFreeCoffee: customer.stamps >= 5,
  };
}

export interface RecordSaleInput {
  tableCode: string;
  mobile: string;
  customerName: string;
  items: OrderItemSnapshot[];
  bill: BillSummary;
  applyFreeCoffee: boolean;
  dateKey: string; // YYYY-MM-DD
  issuedAt: string;
}

export interface RecordSaleResult {
  invoiceNumber: string;
  customer: CustomerProfile;
  loyaltyMessage: string | null;
}

function buildLoyaltyNextState(params: {
  existing: CustomerProfile | null;
  mobile: string;
  name: string;
  dateKey: string;
  freeCoffeeApplied: boolean;
}): { customer: CustomerProfile; loyaltyMessage: string | null } {
  const prevVisits = params.existing?.total_visits ?? 0;
  const rawPrevStamps = params.existing?.stamps ?? 0;
  const prevStamps = isLoyaltyExpired(params.existing?.last_visit_date, params.dateKey)
    ? 0
    : rawPrevStamps;
  const prevRedeemed = params.existing?.free_coffees_redeemed ?? 0;

  let nextStamps: number;
  let nextRedeemed = prevRedeemed;
  let loyaltyMessage: string | null = null;

  if (params.freeCoffeeApplied && prevStamps >= 5) {
    nextStamps = 0;
    nextRedeemed += 1;
    loyaltyMessage = "Free coffee redeemed! Loyalty stamp card reset for your next cycle.";
  } else {
    nextStamps = Math.min(5, prevStamps + 1);
    if (nextStamps === 5) {
      loyaltyMessage = "Come again, your 6th visit gets a FREE coffee!";
    }
  }

  return {
    customer: {
      mobile: params.mobile,
      name: params.name.trim() || params.existing?.name || "Guest",
      total_visits: prevVisits + 1,
      stamps: nextStamps,
      last_visit_date: params.dateKey,
      free_coffees_redeemed: nextRedeemed,
    },
    loyaltyMessage,
  };
}

export async function recordSaleToSheets(
  input: RecordSaleInput
): Promise<RecordSaleResult> {
  return withSheetsLock(async () => {
    const mobile = normalizeMobile(input.mobile);
    const monthKey = input.dateKey.slice(0, 7); // YYYY-MM
    const itemsSummary = input.items
      .map((i) => `${i.quantity}x ${i.name}`)
      .join(", ");

    const client = getGoogleSheetsClient();

    if (!client || !isGoogleSheetsConfigured()) {
      const ledger = getDevMemoryState().sheetsLedger;
      const existingIdx = ledger.customers.findIndex((c) => c.mobile === mobile);
      const existing = existingIdx >= 0 ? ledger.customers[existingIdx] : null;

      const { customer, loyaltyMessage } = buildLoyaltyNextState({
        existing,
        mobile,
        name: input.customerName,
        dateKey: input.dateKey,
        freeCoffeeApplied: input.applyFreeCoffee,
      });

      if (existingIdx >= 0) {
        ledger.customers[existingIdx] = customer;
      } else {
        ledger.customers.push(customer);
      }

      const seq = ledger.invoiceSeq++;
      const invoiceNumber = `HP-${input.dateKey.replace(/-/g, "")}-${String(seq).padStart(4, "0")}`;

      ledger.ordersInvoices.push({
        invoice_no: invoiceNumber,
        date: input.issuedAt,
        table: input.tableCode,
        items: itemsSummary,
        subtotal: input.bill.subtotal,
        gst: input.bill.gstAmount,
        discount: input.bill.discount,
        total: input.bill.grandTotal,
        customer_mobile: mobile,
      });

      // Today's Sales (update in place; archive to Daily History on date change)
      if (ledger.todaysSales && ledger.todaysSales.date !== input.dateKey) {
        ledger.dailyHistory.push({
          date: ledger.todaysSales.date,
          total_orders: ledger.todaysSales.total_orders,
          total_revenue: ledger.todaysSales.total_revenue,
          item_wise_counts: { ...ledger.todaysSales.item_wise_counts },
          archived_at: input.issuedAt,
        });
        ledger.todaysSales = null;
      }

      const prevCounts = ledger.todaysSales?.item_wise_counts ?? {};
      const nextCounts = { ...prevCounts };
      for (const line of input.items) {
        nextCounts[line.name] = (nextCounts[line.name] ?? 0) + line.quantity;
      }

      ledger.todaysSales = {
        date: input.dateKey,
        total_orders: (ledger.todaysSales?.total_orders ?? 0) + 1,
        total_revenue: roundCurrency(
          (ledger.todaysSales?.total_revenue ?? 0) + input.bill.grandTotal
        ),
        item_wise_counts: nextCounts,
        updated_at: input.issuedAt,
      };

      // Monthly Sales (upsert 1 row per month)
      const mIdx = ledger.monthlySales.findIndex((m) => m.month === monthKey);
      if (mIdx >= 0) {
        const m = ledger.monthlySales[mIdx];
        ledger.monthlySales[mIdx] = {
          month: monthKey,
          total_orders: m.total_orders + 1,
          total_revenue: roundCurrency(m.total_revenue + input.bill.grandTotal),
          total_gst: roundCurrency(m.total_gst + input.bill.gstAmount),
          total_discounts: roundCurrency(m.total_discounts + input.bill.discount),
        };
      } else {
        ledger.monthlySales.push({
          month: monthKey,
          total_orders: 1,
          total_revenue: input.bill.grandTotal,
          total_gst: input.bill.gstAmount,
          total_discounts: input.bill.discount,
        });
      }

      // Overall Sales (update 1 cell block in place)
      ledger.overallSales = {
        metric_key: "OVERALL",
        total_orders: ledger.overallSales.total_orders + 1,
        total_revenue: roundCurrency(
          ledger.overallSales.total_revenue + input.bill.grandTotal
        ),
        total_gst: roundCurrency(
          ledger.overallSales.total_gst + input.bill.gstAmount
        ),
        total_discounts: roundCurrency(
          ledger.overallSales.total_discounts + input.bill.discount
        ),
        last_updated: input.issuedAt,
      };

      // Top Items (update each item's row in place)
      for (const line of input.items) {
        const tIdx = ledger.topItems.findIndex((t) => t.item_name === line.name);
        if (tIdx >= 0) {
          ledger.topItems[tIdx] = {
            item_name: line.name,
            total_quantity: ledger.topItems[tIdx].total_quantity + line.quantity,
            total_revenue: roundCurrency(
              ledger.topItems[tIdx].total_revenue + line.line_total
            ),
          };
        } else {
          ledger.topItems.push({
            item_name: line.name,
            total_quantity: line.quantity,
            total_revenue: line.line_total,
          });
        }
      }

      return { invoiceNumber, customer, loyaltyMessage };
    }

    // LIVE GOOGLE SHEETS IMPLEMENTATION
    const { sheets, spreadsheetId } = client;
    await ensureTabsReady(sheets, spreadsheetId);

    const [custRes, ordRes, todayRes, monthRes, overallRes, topRes] =
      await sheets.spreadsheets.values
        .batchGet({
          spreadsheetId,
          ranges: [
            `'${SHEETS_TABS.CUSTOMERS}'!A2:F`,
            `'${SHEETS_TABS.ORDERS_INVOICES}'!A2:A`,
            `'${SHEETS_TABS.TODAYS_SALES}'!A2:E2`,
            `'${SHEETS_TABS.MONTHLY_SALES}'!A2:E`,
            `'${SHEETS_TABS.OVERALL_SALES}'!A2:F2`,
            `'${SHEETS_TABS.TOP_ITEMS}'!A2:C`,
          ],
        })
        .then((r) => r.data.valueRanges ?? []);

    // 1. Customers (update in place or append)
    const custRows = custRes?.values ?? [];
    const custIdx = custRows.findIndex(
      (r) => normalizeMobile(String(r[0] ?? "")) === mobile
    );
    const existingCustomer: CustomerProfile | null =
      custIdx >= 0
        ? {
            mobile,
            name: String(custRows[custIdx][1] ?? ""),
            total_visits: Number(custRows[custIdx][2] ?? 0),
            stamps: Number(custRows[custIdx][3] ?? 0),
            last_visit_date: String(custRows[custIdx][4] ?? ""),
            free_coffees_redeemed: Number(custRows[custIdx][5] ?? 0),
          }
        : null;

    const { customer, loyaltyMessage } = buildLoyaltyNextState({
      existing: existingCustomer,
      mobile,
      name: input.customerName,
      dateKey: input.dateKey,
      freeCoffeeApplied: input.applyFreeCoffee,
    });

    const customerRowValues = [
      customer.mobile,
      customer.name,
      customer.total_visits,
      customer.stamps,
      customer.last_visit_date,
      customer.free_coffees_redeemed,
    ];

    const batchUpdates: sheets_v4.Schema$ValueRange[] = [];

    if (custIdx >= 0) {
      batchUpdates.push({
        range: `'${SHEETS_TABS.CUSTOMERS}'!A${custIdx + 2}:F${custIdx + 2}`,
        values: [customerRowValues],
      });
    } else {
      await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: `'${SHEETS_TABS.CUSTOMERS}'!A:F`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [customerRowValues] },
      });
    }

    // 2. Invoice number & append to Orders / Invoices
    const invoiceSeq = (ordRes?.values?.length ?? 0) + 1;
    const invoiceNumber = `HP-${input.dateKey.replace(/-/g, "")}-${String(invoiceSeq).padStart(4, "0")}`;

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `'${SHEETS_TABS.ORDERS_INVOICES}'!A:I`,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [
          [
            invoiceNumber,
            input.issuedAt,
            input.tableCode,
            itemsSummary,
            input.bill.subtotal,
            input.bill.gstAmount,
            input.bill.discount,
            input.bill.grandTotal,
            mobile,
          ],
        ],
      },
    });

    // 3. Today's Sales (archive to Daily History if date rolled over, else update row 2 in place)
    const todayRow = todayRes?.values?.[0];
    let todayOrders = 0;
    let todayRevenue = 0;
    let itemCounts: Record<string, number> = {};

    if (todayRow && todayRow[0]) {
      const prevDate = String(todayRow[0]);
      if (prevDate !== input.dateKey) {
        await sheets.spreadsheets.values.append({
          spreadsheetId,
          range: `'${SHEETS_TABS.DAILY_HISTORY}'!A:E`,
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [
              [
                prevDate,
                Number(todayRow[1] ?? 0),
                Number(todayRow[2] ?? 0),
                String(todayRow[3] ?? "{}"),
                input.issuedAt,
              ],
            ],
          },
        });
      } else {
        todayOrders = Number(todayRow[1] ?? 0);
        todayRevenue = Number(todayRow[2] ?? 0);
        try {
          itemCounts = JSON.parse(String(todayRow[3] ?? "{}")) as Record<
            string,
            number
          >;
        } catch {
          itemCounts = {};
        }
      }
    }

    for (const line of input.items) {
      itemCounts[line.name] = (itemCounts[line.name] ?? 0) + line.quantity;
    }

    batchUpdates.push({
      range: `'${SHEETS_TABS.TODAYS_SALES}'!A2:E2`,
      values: [
        [
          input.dateKey,
          todayOrders + 1,
          roundCurrency(todayRevenue + input.bill.grandTotal),
          JSON.stringify(itemCounts),
          input.issuedAt,
        ],
      ],
    });

    // 4. Monthly Sales (update matching month row in place or append once)
    const monthRows = monthRes?.values ?? [];
    const mIdx = monthRows.findIndex((r) => String(r[0] ?? "") === monthKey);
    if (mIdx >= 0) {
      const m = monthRows[mIdx];
      batchUpdates.push({
        range: `'${SHEETS_TABS.MONTHLY_SALES}'!A${mIdx + 2}:E${mIdx + 2}`,
        values: [
          [
            monthKey,
            Number(m[1] ?? 0) + 1,
            roundCurrency(Number(m[2] ?? 0) + input.bill.grandTotal),
            roundCurrency(Number(m[3] ?? 0) + input.bill.gstAmount),
            roundCurrency(Number(m[4] ?? 0) + input.bill.discount),
          ],
        ],
      });
    } else {
      await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: `'${SHEETS_TABS.MONTHLY_SALES}'!A:E`,
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [
            [
              monthKey,
              1,
              input.bill.grandTotal,
              input.bill.gstAmount,
              input.bill.discount,
            ],
          ],
        },
      });
    }

    // 5. Overall Sales (update row 2 in place)
    const ovRow = overallRes?.values?.[0];
    batchUpdates.push({
      range: `'${SHEETS_TABS.OVERALL_SALES}'!A2:F2`,
      values: [
        [
          "OVERALL",
          Number(ovRow?.[1] ?? 0) + 1,
          roundCurrency(Number(ovRow?.[2] ?? 0) + input.bill.grandTotal),
          roundCurrency(Number(ovRow?.[3] ?? 0) + input.bill.gstAmount),
          roundCurrency(Number(ovRow?.[4] ?? 0) + input.bill.discount),
          input.issuedAt,
        ],
      ],
    });

    // 6. Top Items (update existing rows in place, append newly seen items)
    const topRows = topRes?.values ?? [];
    const newTopRows: unknown[][] = [];

    for (const line of input.items) {
      const tIdx = topRows.findIndex((r) => String(r[0] ?? "") === line.name);
      if (tIdx >= 0) {
        const curQty = Number(topRows[tIdx][1] ?? 0);
        const curRev = Number(topRows[tIdx][2] ?? 0);
        const nextQty = curQty + line.quantity;
        const nextRev = roundCurrency(curRev + line.line_total);
        topRows[tIdx][1] = nextQty;
        topRows[tIdx][2] = nextRev;
        batchUpdates.push({
          range: `'${SHEETS_TABS.TOP_ITEMS}'!A${tIdx + 2}:C${tIdx + 2}`,
          values: [[line.name, nextQty, nextRev]],
        });
      } else {
        const existingPending = newTopRows.find((r) => r[0] === line.name);
        if (existingPending) {
          existingPending[1] = Number(existingPending[1]) + line.quantity;
          existingPending[2] = roundCurrency(
            Number(existingPending[2]) + line.line_total
          );
        } else {
          newTopRows.push([line.name, line.quantity, line.line_total]);
        }
      }
    }

    if (batchUpdates.length > 0) {
      await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId,
        requestBody: {
          valueInputOption: "USER_ENTERED",
          data: batchUpdates,
        },
      });
    }

    if (newTopRows.length > 0) {
      await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: `'${SHEETS_TABS.TOP_ITEMS}'!A:C`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: newTopRows },
      });
    }

    return { invoiceNumber, customer, loyaltyMessage };
  });
}

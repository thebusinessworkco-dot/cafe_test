import { beforeEach, describe, expect, it } from "vitest";
import { settleTableBill } from "@/lib/billing-service";
import { getPublicCatalog } from "@/lib/catalog-service";
import { getDevMemoryState, resetDevMemoryState } from "@/lib/dev-memory-store";
import { addToTableCart, placeTableOrder } from "@/lib/order-service";
import { resetMemoryRateLimits } from "@/lib/rate-limit";
import { lookupCustomerByMobile, normalizeMobile } from "@/lib/sheets-service";
import { verifyTablePin } from "@/lib/table-service";

async function createTableOrderForTest(
  tableCode: string,
  itemSlug: string,
  quantity: number
) {
  const store = getDevMemoryState();
  const pin = store.secrets.get(tableCode)!.pin_plain;
  const auth = await verifyTablePin({
    tableCode,
    candidatePin: pin,
    clientIp: "10.0.1.5",
  });
  expect(auth.ok).toBe(true);

  const catalog = await getPublicCatalog();
  const item = catalog.items.find((i) => i.slug === itemSlug)!;

  await addToTableCart({
    tableCode,
    sessionId: auth.sessionId!,
    menuItemId: item.id,
    quantity,
  });
  await placeTableOrder({
    tableCode,
    sessionId: auth.sessionId!,
  });
}

describe("Phase 6 — Google Sheets Upserts, Concurrency & Loyalty Cycle", () => {
  beforeEach(() => {
    resetDevMemoryState();
    resetMemoryRateLimits();
  });

  it("normalizes Indian mobile strings cleanly", () => {
    expect(normalizeMobile("+91 98765-43210")).toBe("9876543210");
    expect(normalizeMobile("09876543210")).toBe("9876543210");
    expect(normalizeMobile("98765 43210")).toBe("9876543210");
  });

  it("runs full 1..6 visit loyalty cycle: 5th visit notice, 6th visit free coffee & reset", async () => {
    const mobile = "+91 98111 22334";

    // Visits 1 to 4
    for (let visit = 1; visit <= 4; visit++) {
      await createTableOrderForTest("T1", "classic-cold-coffee", 1); // ₹189
      const inv = await settleTableBill({
        tableCode: "T1",
        mobile,
        customerName: "Asha Rao",
        dateKeyOverride: "2026-12-04",
      });
      expect(inv.customer.total_visits).toBe(visit);
      expect(inv.customer.stamps).toBe(visit);
      expect(inv.loyaltyMessage).toBeNull();
    }

    // Visit 5 -> shows 6th visit prompt!
    await createTableOrderForTest("T1", "classic-cold-coffee", 1);
    const fifthInvoice = await settleTableBill({
      tableCode: "T1",
      mobile,
      customerName: "Asha Rao",
      dateKeyOverride: "2026-12-04",
    });
    expect(fifthInvoice.customer.stamps).toBe(5);
    expect(fifthInvoice.loyaltyMessage).toBe(
      "Come again, your 6th visit gets a FREE coffee!"
    );

    // Real-time lookup before 6th visit
    const lookup = await lookupCustomerByMobile(mobile);
    expect(lookup.found).toBe(true);
    expect(lookup.eligibleForFreeCoffee).toBe(true);

    // 6th visit with Pizza (₹209) + Classic Cold Coffee (₹189) -> ₹189 free coffee discount!
    await createTableOrderForTest("T2", "blistered-margherita-verde", 1);
    await createTableOrderForTest("T2", "classic-cold-coffee", 1);
    const sixthInvoice = await settleTableBill({
      tableCode: "T2",
      mobile,
      customerName: "Asha Rao",
      applyFreeCoffee: true,
      dateKeyOverride: "2026-12-04",
    });

    expect(sixthInvoice.freeCoffeeApplied).toBe(true);
    expect(sixthInvoice.bill.subtotal).toBe(398);
    expect(sixthInvoice.bill.discount).toBe(189);
    expect(sixthInvoice.bill.taxableAmount).toBe(209);
    expect(sixthInvoice.bill.gstAmount).toBe(10.45); // 5% of 209
    expect(sixthInvoice.bill.grandTotal).toBe(219.45);
    expect(sixthInvoice.customer.stamps).toBe(0);
    expect(sixthInvoice.customer.free_coffees_redeemed).toBe(1);
    expect(sixthInvoice.customer.total_visits).toBe(6);

    // Verify customer was updated in place (only 1 row in Customers)
    expect(getDevMemoryState().sheetsLedger.customers).toHaveLength(1);
  });

  it("serializes simultaneous bills safely and updates summary tabs in place + archives new day", async () => {
    await createTableOrderForTest("T3", "classic-cold-coffee", 2); // ₹378 + 5% = ₹396.9
    await createTableOrderForTest("T4", "classic-cold-coffee", 1); // ₹189 + 5% = ₹198.45

    // Concurrent settlement across two tables
    const [invA, invB] = await Promise.all([
      settleTableBill({
        tableCode: "T3",
        mobile: "9900112233",
        customerName: "Rohan",
        dateKeyOverride: "2026-12-04",
      }),
      settleTableBill({
        tableCode: "T4",
        mobile: "9900445566",
        customerName: "Meera",
        dateKeyOverride: "2026-12-04",
      }),
    ]);

    expect(invA.invoiceNumber).not.toBe(invB.invoiceNumber);

    const ledger = getDevMemoryState().sheetsLedger;
    expect(ledger.ordersInvoices).toHaveLength(2);
    expect(ledger.todaysSales?.total_orders).toBe(2);
    expect(ledger.todaysSales?.total_revenue).toBe(595.35);
    expect(ledger.todaysSales?.item_wise_counts["Classic Cold Coffee"]).toBe(3);

    // Monthly Sales & Top Items updated in place (1 row each, never duplicated)
    expect(ledger.monthlySales).toHaveLength(1);
    expect(ledger.monthlySales[0].total_orders).toBe(2);
    expect(ledger.overallSales.total_orders).toBe(2);
    expect(ledger.topItems).toHaveLength(1);
    expect(ledger.topItems[0].total_quantity).toBe(3);
    expect(ledger.topItems[0].total_revenue).toBe(567);

    // Next calendar day archives yesterday into Daily History and resets Today's Sales
    await createTableOrderForTest("T5", "classic-cold-coffee", 1);
    await settleTableBill({
      tableCode: "T5",
      mobile: "9900112233",
      customerName: "Rohan",
      dateKeyOverride: "2026-12-05",
    });

    expect(ledger.dailyHistory).toHaveLength(1);
    expect(ledger.dailyHistory[0].date).toBe("2026-12-04");
    expect(ledger.dailyHistory[0].total_orders).toBe(2);
    expect(ledger.todaysSales?.date).toBe("2026-12-05");
    expect(ledger.todaysSales?.total_orders).toBe(1);
    expect(ledger.overallSales.total_orders).toBe(3);
  });
});

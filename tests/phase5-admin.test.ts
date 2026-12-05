import { beforeEach, describe, expect, it } from "vitest";
import { getPublicCatalog, updateCafeSettings } from "@/lib/catalog-service";
import { getDevMemoryState, resetDevMemoryState } from "@/lib/dev-memory-store";
import {
  addToTableCart,
  getAllLiveOrdersAdmin,
  placeTableOrder,
  updateOrderStatus,
} from "@/lib/order-service";
import { generateTableQrList } from "@/lib/qr-generator";
import { resetMemoryRateLimits } from "@/lib/rate-limit";
import {
  closeTableSession,
  getAdminTablesSnapshot,
  regenerateTablePin,
  verifyTablePin,
} from "@/lib/table-service";

describe("Phase 5 — Admin Operations, Settings & QR Generation", () => {
  beforeEach(() => {
    resetDevMemoryState();
    resetMemoryRateLimits();
  });

  it("tracks live table running totals, PINs, order queue, and cleans up after bill close", async () => {
    const store = getDevMemoryState();
    const pinT1 = store.secrets.get("T1")!.pin_plain;
    const auth = await verifyTablePin({
      tableCode: "T1",
      candidatePin: pinT1,
      clientIp: "10.0.0.10",
    });
    expect(auth.ok).toBe(true);

    const catalog = await getPublicCatalog();
    const coldCoffee = catalog.items.find((i) => i.slug === "classic-cold-coffee")!; // ₹189

    await addToTableCart({
      tableCode: "T1",
      sessionId: auth.sessionId!,
      menuItemId: coldCoffee.id,
      quantity: 2,
    });
    const order = await placeTableOrder({
      tableCode: "T1",
      sessionId: auth.sessionId!,
    });

    const tables = await getAdminTablesSnapshot();
    expect(tables).toHaveLength(8);
    const t1 = tables.find((t) => t.table_code === "T1")!;
    expect(t1.status).toBe("occupied");
    expect(t1.pin_plain).toBe(pinT1);
    expect(t1.active_orders_count).toBe(1);
    expect(t1.running_total).toBe(378);

    const liveOrders = await getAllLiveOrdersAdmin();
    expect(liveOrders).toHaveLength(1);
    expect(liveOrders[0].id).toBe(order.id);

    await updateOrderStatus(order.id, "preparing");
    const afterPrep = await getAllLiveOrdersAdmin();
    expect(afterPrep[0].status).toBe("preparing");

    // Closing table frees it, rotates PIN, and drops closed orders from active queue
    const closed = await closeTableSession("T1");
    expect(closed.newPin).not.toBe(pinT1);

    const tablesAfter = await getAdminTablesSnapshot();
    const t1After = tablesAfter.find((t) => t.table_code === "T1")!;
    expect(t1After.status).toBe("free");
    expect(t1After.running_total).toBe(0);
    expect(await getAllLiveOrdersAdmin()).toHaveLength(0);
  });

  it("regenerates PINs and persists GST & global PIN toggles", async () => {
    const { pin } = await regenerateTablePin("T6");
    expect(pin).toMatch(/^\d{4}$/);

    const updated = await updateCafeSettings({
      require_pin: false,
      gst_enabled: true,
      gst_rate: 12,
      cgst_sgst_split: false,
    });
    expect(updated.require_pin).toBe(false);
    expect(updated.gst_rate).toBe(12);
    expect(updated.cgst_sgst_split).toBe(false);
  });

  it("generates printable PNG dataURL QR codes for all 8 tables", async () => {
    const qrs = await generateTableQrList({
      baseUrl: "https://hearthandpour.vercel.app/",
      cafeSlug: "hearth-and-pour",
      tableCount: 8,
    });

    expect(qrs).toHaveLength(8);
    expect(qrs[0].tableCode).toBe("T1");
    expect(qrs[0].url).toBe("https://hearthandpour.vercel.app/hearth-and-pour/T1");
    expect(qrs[0].dataUrl.startsWith("data:image/png;base64,")).toBe(true);
    expect(qrs[7].url).toBe("https://hearthandpour.vercel.app/hearth-and-pour/T8");
  });
});

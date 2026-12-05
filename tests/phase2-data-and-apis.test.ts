import { beforeEach, describe, expect, it } from "vitest";
import {
  createMenuItem,
  deleteMenuItem,
  getPublicCatalog,
  toggleMenuItemAvailability,
  updateMenuItem,
} from "@/lib/catalog-service";
import { getDevMemoryState, resetDevMemoryState } from "@/lib/dev-memory-store";
import {
  addToTableCart,
  getTableCart,
  getTableOrders,
  OrderServiceError,
  placeTableOrder,
  requestTableBill,
  updateCartItemQuantity,
  updateOrderStatus,
} from "@/lib/order-service";
import { resetMemoryRateLimits } from "@/lib/rate-limit";
import { closeTableSession, verifyTablePin } from "@/lib/table-service";

describe("Phase 2 — Catalog queries & menu management", () => {
  beforeEach(() => {
    resetDevMemoryState();
    resetMemoryRateLimits();
  });

  it("loads 28 categories and 206 seeded dishes with proper add-on joins", async () => {
    const catalog = await getPublicCatalog();
    expect(catalog.categories).toHaveLength(28);
    expect(catalog.items).toHaveLength(206);

    const margherita = catalog.items.find(
      (i) => i.slug === "blistered-margherita-verde"
    );
    expect(margherita).toBeDefined();
    expect(margherita!.addons?.map((a) => a.visual_type)).toContain("cheese");
    expect(margherita!.addons?.map((a) => a.visual_type)).not.toContain(
      "espresso_shot"
    );

    const coldCoffee = catalog.items.find((i) => i.slug === "classic-cold-coffee");
    expect(coldCoffee).toBeDefined();
    expect(coldCoffee!.addons?.map((a) => a.visual_type)).toContain(
      "espresso_shot"
    );
  });

  it("supports creating, updating, toggling availability, and deleting items", async () => {
    const catalog = await getPublicCatalog();
    const coffeeCat = catalog.categories.find((c) => c.slug === "mocktail")!;

    const created = await createMenuItem({
      category_id: coffeeCat.id,
      name: "Jaggery Cold Brew",
      slug: "jaggery-cold-brew",
      description: "18-hour cold steep sweetened with palm jaggery.",
      base_price: 230,
      procedural_type: "coffee",
      addon_ids: [catalog.addons[5].id],
    });
    expect(created.name).toBe("Jaggery Cold Brew");
    expect(created.addons).toHaveLength(1);

    const updated = await updateMenuItem(created.id, { base_price: 250 });
    expect(updated?.base_price).toBe(250);

    const toggledOff = await toggleMenuItemAvailability(created.id, false);
    expect(toggledOff?.is_available_today).toBe(false);

    const deleted = await deleteMenuItem(created.id);
    expect(deleted).toBe(true);
  });
});

describe("Phase 2 — Shared cart, add-on guards & multiple orders per session", () => {
  beforeEach(() => {
    resetDevMemoryState();
    resetMemoryRateLimits();
  });

  async function unlockTable(tableCode: string) {
    const pin = getDevMemoryState().secrets.get(tableCode)!.pin_plain;
    const res = await verifyTablePin({
      tableCode,
      candidatePin: pin,
      clientIp: "10.10.0.1",
    });
    expect(res.ok).toBe(true);
    return res.sessionId!;
  }

  it("rejects unavailable items and disallowed add-ons", async () => {
    const sessionId = await unlockTable("T2");
    const catalog = await getPublicCatalog();
    const pizza = catalog.items.find(
      (i) => i.slug === "blistered-margherita-verde"
    )!;
    const espressoAddon = catalog.addons.find(
      (a) => a.visual_type === "espresso_shot"
    )!;

    // Disallowed add-on for pizza
    await expect(
      addToTableCart({
        tableCode: "T2",
        sessionId,
        menuItemId: pizza.id,
        quantity: 1,
        selectedAddonIds: [espressoAddon.id],
      })
    ).rejects.toMatchObject({ status: 400 });

    // Unavailable dish
    await toggleMenuItemAvailability(pizza.id, false);
    await expect(
      addToTableCart({
        tableCode: "T2",
        sessionId,
        menuItemId: pizza.id,
        quantity: 1,
      })
    ).rejects.toBeInstanceOf(OrderServiceError);
  });

  it("merges identical cart lines, blocks checkout if item turns unavailable, and supports multiple orders per session", async () => {
    const sessionId = await unlockTable("T5");
    const catalog = await getPublicCatalog();
    const pizza = catalog.items.find(
      (i) => i.slug === "blistered-margherita-verde"
    )!; // ₹209
    const extraCheese = pizza.addons!.find((a) => a.visual_type === "cheese")!; // ₹49
    const coldCoffee = catalog.items.find((i) => i.slug === "classic-cold-coffee")!; // ₹189

    // Phone A adds 1 pizza with extra cheese
    await addToTableCart({
      tableCode: "T5",
      sessionId,
      menuItemId: pizza.id,
      quantity: 1,
      selectedAddonIds: [extraCheese.id],
      specialInstructions: "extra blistered",
      deviceId: "phone-a",
    });

    // Phone B adds the same configuration -> merges quantity to 2
    const mergedCart = await addToTableCart({
      tableCode: "T5",
      sessionId,
      menuItemId: pizza.id,
      quantity: 1,
      selectedAddonIds: [extraCheese.id],
      specialInstructions: "extra blistered",
      deviceId: "phone-b",
    });

    expect(mergedCart.items).toHaveLength(1);
    expect(mergedCart.items[0].quantity).toBe(2);
    expect(mergedCart.cartSubtotal).toBe(516); // (209 + 49) * 2

    // If pizza sells out while in cart, checkout must block clearly
    await toggleMenuItemAvailability(pizza.id, false);
    await expect(
      placeTableOrder({ tableCode: "T5", sessionId })
    ).rejects.toMatchObject({ status: 409 });

    // Restore availability & place Order #1
    await toggleMenuItemAvailability(pizza.id, true);
    const order1 = await placeTableOrder({
      tableCode: "T5",
      sessionId,
      notes: "Serve hot",
    });
    expect(order1.subtotal).toBe(516);
    expect(order1.status).toBe("received");

    // Cart should be cleared after placing order
    const emptyCart = await getTableCart(sessionId);
    expect(emptyCart.items).toHaveLength(0);

    // Order #2 in the same table session
    const secondCart = await addToTableCart({
      tableCode: "T5",
      sessionId,
      menuItemId: coldCoffee.id,
      quantity: 3,
      deviceId: "phone-b",
    });
    expect(secondCart.cartSubtotal).toBe(567);

    const updatedCart = await updateCartItemQuantity({
      tableCode: "T5",
      sessionId,
      cartItemId: secondCart.items[0].id,
      quantity: 2,
    });
    expect(updatedCart.cartSubtotal).toBe(378);

    const order2 = await placeTableOrder({ tableCode: "T5", sessionId });
    expect(order2.subtotal).toBe(378);

    // Progress Order #1 through kitchen statuses
    await updateOrderStatus(order1.id, "preparing");
    await updateOrderStatus(order1.id, "ready");

    const ordersView = await getTableOrders(sessionId);
    expect(ordersView.orders).toHaveLength(2);
    expect(ordersView.orders[0].status).toBe("ready");
    expect(ordersView.runningSubtotal).toBe(894);
    expect(ordersView.billPreview.gstAmount).toBe(44.7); // 5% of 894
    expect(ordersView.billPreview.grandTotal).toBe(938.7);

    // Request bill & close session
    await requestTableBill("T5", sessionId);
    expect(getDevMemoryState().tables.get("T5")?.status).toBe("bill_pending");

    await closeTableSession("T5");

    // Closed session cannot add new cart items
    await expect(
      addToTableCart({
        tableCode: "T5",
        sessionId,
        menuItemId: coldCoffee.id,
        quantity: 1,
      })
    ).rejects.toMatchObject({ status: 403 });
  });
});

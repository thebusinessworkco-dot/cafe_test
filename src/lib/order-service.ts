import crypto from "crypto";
import { getPublicCatalog, type PublicCatalog } from "@/lib/catalog-service";
import { getDevMemoryState } from "@/lib/dev-memory-store";
import { isSupabaseAdminConfigured } from "@/lib/env";
import {
  calculateBillSummary,
  calculateLineTotal,
  roundCurrency,
} from "@/lib/pricing";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type {
  BillSummary,
  LiveCartItem,
  LiveOrder,
  MenuAddon,
  MenuItem,
  OrderItemSnapshot,
  OrderStatus,
} from "@/types/cafe";

export interface HydratedCartItem extends LiveCartItem {
  item_name: string;
  unit_base_price: number;
  is_available_today: boolean;
  addons: MenuAddon[];
  line_total: number;
}

export interface TableCartView {
  sessionId: string;
  items: HydratedCartItem[];
  cartSubtotal: number;
  totalQuantity: number;
}

export interface TableOrdersView {
  sessionId: string;
  orders: LiveOrder[];
  runningSubtotal: number;
  billPreview: BillSummary;
}

export class OrderServiceError extends Error {
  status: number;
  constructor(message: string, status: number = 400) {
    super(message);
    this.status = status;
  }
}

function sameAddonSelection(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((val, i) => val === sb[i]);
}

async function assertSessionActive(
  tableCode: string,
  sessionId: string
): Promise<void> {
  const supabase = getSupabaseAdminClient();
  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const session = store.sessions.get(sessionId);
    if (!session || session.table_code !== tableCode || session.status === "closed") {
      throw new OrderServiceError("Table session is closed or invalid.", 403);
    }
    return;
  }

  const { data: session } = await supabase
    .from("live_table_sessions")
    .select("id, table_code, status")
    .eq("id", sessionId)
    .maybeSingle();

  if (!session || session.table_code !== tableCode || session.status === "closed") {
    throw new OrderServiceError("Table session is closed or invalid.", 403);
  }
}

function hydrateCartRows(
  rows: LiveCartItem[],
  itemMap: Map<string, MenuItem>,
  addonMap: Map<string, MenuAddon>
): HydratedCartItem[] {
  return rows.map((row) => {
    const item = itemMap.get(row.menu_item_id);
    const addons = (row.selected_addon_ids ?? [])
      .map((id) => addonMap.get(id))
      .filter((a): a is MenuAddon => Boolean(a));
    const unitBase = item ? item.base_price : 0;
    const lineTotal = calculateLineTotal({
      basePrice: unitBase,
      addonPrices: addons.map((a) => a.price),
      quantity: row.quantity,
    });

    return {
      ...row,
      item_name: item?.name ?? "Removed Item",
      unit_base_price: unitBase,
      is_available_today: item?.is_available_today ?? false,
      addons,
      line_total: lineTotal,
    };
  });
}

export async function getTableCart(
  sessionId: string,
  preloadedCatalog?: PublicCatalog
): Promise<TableCartView> {
  const catalog =
    preloadedCatalog ??
    (await getPublicCatalog({ includeInactiveCategories: true }));
  const itemMap = new Map(catalog.items.map((i) => [i.id, i]));
  const addonMap = new Map(catalog.addons.map((a) => [a.id, a]));

  const supabase = getSupabaseAdminClient();
  let rows: LiveCartItem[] = [];

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    rows = Array.from(store.cartItems.values())
      .filter((c) => c.session_id === sessionId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  } else {
    const { data } = await supabase
      .from("live_cart_items")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });
    rows = (data ?? []) as LiveCartItem[];
  }

  const items = hydrateCartRows(rows, itemMap, addonMap);
  const cartSubtotal = roundCurrency(
    items.reduce((sum, line) => sum + line.line_total, 0)
  );
  const totalQuantity = items.reduce((sum, line) => sum + line.quantity, 0);

  return { sessionId, items, cartSubtotal, totalQuantity };
}

export async function addToTableCart(params: {
  tableCode: string;
  sessionId: string;
  menuItemId: string;
  quantity: number;
  selectedAddonIds?: string[];
  specialInstructions?: string;
  deviceId?: string;
}): Promise<TableCartView> {
  const qty = Math.floor(params.quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
    throw new OrderServiceError("Quantity must be between 1 and 50.", 400);
  }

  const [, catalog] = await Promise.all([
    assertSessionActive(params.tableCode, params.sessionId),
    getPublicCatalog({ includeInactiveCategories: true }),
  ]);
  const item = catalog.items.find((i) => i.id === params.menuItemId);
  if (!item) {
    throw new OrderServiceError("Dish not found on the menu.", 404);
  }
  if (!item.is_available_today) {
    throw new OrderServiceError(
      `${item.name} is not available today.`,
      409
    );
  }

  const allowedAddonMap = new Map(
    (item.addons ?? []).filter((a) => a.is_available).map((a) => [a.id, a])
  );
  const requestedAddonIds = Array.from(new Set(params.selectedAddonIds ?? []));
  for (const addonId of requestedAddonIds) {
    if (!allowedAddonMap.has(addonId)) {
      throw new OrderServiceError(
        "Selected add-on is unavailable or does not belong to this dish.",
        400
      );
    }
  }

  const normalizedNotes = (params.specialInstructions ?? "").trim().slice(0, 240);
  const sortedAddons = [...requestedAddonIds].sort();
  const now = new Date().toISOString();
  const supabase = getSupabaseAdminClient();

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const existing = Array.from(store.cartItems.values()).find(
      (line) =>
        line.session_id === params.sessionId &&
        line.menu_item_id === params.menuItemId &&
        line.special_instructions === normalizedNotes &&
        sameAddonSelection(line.selected_addon_ids, sortedAddons)
    );

    if (existing) {
      existing.quantity = Math.min(50, existing.quantity + qty);
      existing.updated_at = now;
    } else {
      const id = crypto.randomUUID();
      store.cartItems.set(id, {
        id,
        session_id: params.sessionId,
        menu_item_id: params.menuItemId,
        quantity: qty,
        selected_addon_ids: sortedAddons,
        special_instructions: normalizedNotes,
        added_by_device: (params.deviceId ?? "guest").slice(0, 48),
        created_at: now,
        updated_at: now,
      });
    }
    return getTableCart(params.sessionId, catalog);
  }

  const { data: existingRows } = await supabase
    .from("live_cart_items")
    .select("*")
    .eq("session_id", params.sessionId)
    .eq("menu_item_id", params.menuItemId);

  const matching = ((existingRows ?? []) as LiveCartItem[]).find(
    (line) =>
      line.special_instructions === normalizedNotes &&
      sameAddonSelection(line.selected_addon_ids ?? [], sortedAddons)
  );

  if (matching) {
    await supabase
      .from("live_cart_items")
      .update({
        quantity: Math.min(50, matching.quantity + qty),
        updated_at: now,
      })
      .eq("id", matching.id);
  } else {
    await supabase.from("live_cart_items").insert({
      session_id: params.sessionId,
      menu_item_id: params.menuItemId,
      quantity: qty,
      selected_addon_ids: sortedAddons,
      special_instructions: normalizedNotes,
      added_by_device: (params.deviceId ?? "guest").slice(0, 48),
    });
  }

  return getTableCart(params.sessionId, catalog);
}

export async function updateCartItemQuantity(params: {
  tableCode: string;
  sessionId: string;
  cartItemId: string;
  quantity: number;
  specialInstructions?: string;
}): Promise<TableCartView> {
  await assertSessionActive(params.tableCode, params.sessionId);
  const qty = Math.floor(params.quantity);

  const supabase = getSupabaseAdminClient();
  const now = new Date().toISOString();

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const existing = store.cartItems.get(params.cartItemId);
    if (!existing || existing.session_id !== params.sessionId) {
      throw new OrderServiceError("Cart item not found.", 404);
    }
    if (qty <= 0) {
      store.cartItems.delete(params.cartItemId);
    } else {
      existing.quantity = Math.min(50, qty);
      if (params.specialInstructions !== undefined) {
        existing.special_instructions = params.specialInstructions
          .trim()
          .slice(0, 240);
      }
      existing.updated_at = now;
    }
    return getTableCart(params.sessionId);
  }

  if (qty <= 0) {
    await supabase
      .from("live_cart_items")
      .delete()
      .eq("id", params.cartItemId)
      .eq("session_id", params.sessionId);
  } else {
    const patch: Record<string, unknown> = {
      quantity: Math.min(50, qty),
      updated_at: now,
    };
    if (params.specialInstructions !== undefined) {
      patch.special_instructions = params.specialInstructions
        .trim()
        .slice(0, 240);
    }
    await supabase
      .from("live_cart_items")
      .update(patch)
      .eq("id", params.cartItemId)
      .eq("session_id", params.sessionId);
  }

  return getTableCart(params.sessionId);
}

export async function removeCartItem(params: {
  tableCode: string;
  sessionId: string;
  cartItemId: string;
}): Promise<TableCartView> {
  return updateCartItemQuantity({ ...params, quantity: 0 });
}

export async function placeTableOrder(params: {
  tableCode: string;
  sessionId: string;
  notes?: string;
}): Promise<LiveOrder> {
  await assertSessionActive(params.tableCode, params.sessionId);

  const cart = await getTableCart(params.sessionId);
  if (cart.items.length === 0) {
    throw new OrderServiceError(
      "Your wooden board is empty—add a dish before firing to the kitchen.",
      400
    );
  }

  const catalog = await getPublicCatalog({ includeInactiveCategories: true });
  const itemMap = new Map(catalog.items.map((i) => [i.id, i]));
  const addonMap = new Map(catalog.addons.map((a) => [a.id, a]));

  const snapshot: OrderItemSnapshot[] = [];
  for (const line of cart.items) {
    const freshItem = itemMap.get(line.menu_item_id);
    if (!freshItem || !freshItem.is_available_today) {
      throw new OrderServiceError(
        `${line.item_name} just ran out today—please remove it from your board before ordering.`,
        409
      );
    }

    const verifiedAddons = line.selected_addon_ids
      .map((id) => addonMap.get(id))
      .filter((a): a is MenuAddon => Boolean(a && a.is_available));

    const lineTotal = calculateLineTotal({
      basePrice: freshItem.base_price,
      addonPrices: verifiedAddons.map((a) => a.price),
      quantity: line.quantity,
    });

    snapshot.push({
      menu_item_id: freshItem.id,
      name: freshItem.name,
      unit_base_price: freshItem.base_price,
      addons: verifiedAddons.map((a) => ({
        id: a.id,
        name: a.name,
        price: a.price,
      })),
      quantity: line.quantity,
      line_total: lineTotal,
      special_instructions: line.special_instructions,
    });
  }

  const subtotal = roundCurrency(
    snapshot.reduce((sum, item) => sum + item.line_total, 0)
  );
  const normalizedNotes = (params.notes ?? "").trim().slice(0, 240);
  const now = new Date().toISOString();
  const supabase = getSupabaseAdminClient();

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const orderNumber = store.nextOrderNumber++;
    const order: LiveOrder = {
      id: crypto.randomUUID(),
      order_number: orderNumber,
      session_id: params.sessionId,
      table_code: params.tableCode,
      status: "received",
      items_snapshot: snapshot,
      subtotal,
      notes: normalizedNotes,
      created_at: now,
      updated_at: now,
    };
    store.orders.set(order.id, order);

    // Clear cart items for this session
    for (const [key, value] of store.cartItems.entries()) {
      if (value.session_id === params.sessionId) {
        store.cartItems.delete(key);
      }
    }
    const table = store.tables.get(params.tableCode);
    if (table && table.status === "free") {
      table.status = "occupied";
      table.updated_at = now;
    }
    return order;
  }

  const { data: createdOrder, error } = await supabase
    .from("live_orders")
    .insert({
      session_id: params.sessionId,
      table_code: params.tableCode,
      status: "received",
      items_snapshot: snapshot,
      subtotal,
      notes: normalizedNotes,
    })
    .select("*")
    .single();

  if (error || !createdOrder) {
    throw new OrderServiceError(
      error?.message || "Failed to send order to kitchen.",
      500
    );
  }

  await supabase
    .from("live_cart_items")
    .delete()
    .eq("session_id", params.sessionId);

  return {
    ...createdOrder,
    order_number: Number(createdOrder.order_number),
    subtotal: Number(createdOrder.subtotal),
  } as LiveOrder;
}

export async function getTableOrders(
  sessionId: string
): Promise<TableOrdersView> {
  const catalog = await getPublicCatalog({ includeInactiveCategories: true });
  const supabase = getSupabaseAdminClient();
  let orders: LiveOrder[] = [];

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    orders = Array.from(store.orders.values())
      .filter((o) => o.session_id === sessionId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  } else {
    const { data } = await supabase
      .from("live_orders")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    orders = ((data ?? []) as Record<string, unknown>[]).map((row) => ({
      ...(row as unknown as LiveOrder),
      order_number: Number(row.order_number),
      subtotal: Number(row.subtotal),
    }));
  }

  const runningSubtotal = roundCurrency(
    orders.reduce((sum, order) => sum + order.subtotal, 0)
  );
  const billPreview = calculateBillSummary({
    subtotal: runningSubtotal,
    discount: 0,
    settings: catalog.settings,
  });

  return {
    sessionId,
    orders,
    runningSubtotal,
    billPreview,
  };
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<LiveOrder | null> {
  const now = new Date().toISOString();
  const supabase = getSupabaseAdminClient();

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const order = store.orders.get(orderId);
    if (!order) return null;
    order.status = status;
    order.updated_at = now;
    return order;
  }

  const { data, error } = await supabase
    .from("live_orders")
    .update({ status, updated_at: now })
    .eq("id", orderId)
    .select("*")
    .maybeSingle();

  if (error || !data) return null;
  return {
    ...data,
    order_number: Number(data.order_number),
    subtotal: Number(data.subtotal),
  } as LiveOrder;
}

export async function requestTableBill(
  tableCode: string,
  sessionId: string
): Promise<void> {
  await assertSessionActive(tableCode, sessionId);
  const now = new Date().toISOString();
  const supabase = getSupabaseAdminClient();

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const session = store.sessions.get(sessionId);
    const table = store.tables.get(tableCode);
    if (session) {
      session.status = "bill_pending";
      session.bill_requested_at = now;
    }
    if (table) {
      table.status = "bill_pending";
      table.updated_at = now;
    }
    return;
  }

  await Promise.all([
    supabase
      .from("live_table_sessions")
      .update({ status: "bill_pending", bill_requested_at: now })
      .eq("id", sessionId),
    supabase
      .from("live_tables")
      .update({ status: "bill_pending" })
      .eq("table_code", tableCode),
  ]);
}

export async function getAllLiveOrdersAdmin(): Promise<LiveOrder[]> {
  const supabase = getSupabaseAdminClient();
  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const activeSessionIds = new Set(
      Array.from(store.tables.values())
        .map((t) => t.active_session_id)
        .filter((id): id is string => Boolean(id))
    );
    return Array.from(store.orders.values())
      .filter((o) => activeSessionIds.has(o.session_id))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  const { data: activeTables } = await supabase
    .from("live_tables")
    .select("active_session_id")
    .not("active_session_id", "is", null);

  const activeIds = (activeTables ?? [])
    .map((t) => t.active_session_id as string | null)
    .filter((id): id is string => Boolean(id));

  if (activeIds.length === 0) return [];

  const { data } = await supabase
    .from("live_orders")
    .select("*")
    .in("session_id", activeIds)
    .order("created_at", { ascending: false });

  return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
    ...(row as unknown as LiveOrder),
    order_number: Number(row.order_number),
    subtotal: Number(row.subtotal),
  }));
}

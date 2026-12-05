import { hashPin } from "@/lib/pin-security";
import {
  SEED_ADDONS,
  SEED_CATEGORIES,
  SEED_ITEM_ADDON_LINKS,
  SEED_MENU_ITEMS,
  SEED_VERSION,
} from "@/lib/seed-catalog";
import { getAllTableCodes } from "@/lib/table-utils";
import type {
  CafeSettings,
  Category,
  CustomerProfile,
  LiveCartItem,
  LiveOrder,
  LiveTable,
  LiveTableSession,
  MenuAddon,
  MenuItem,
} from "@/types/cafe";

export interface DevTableSecret {
  table_code: string;
  pin_hash: string;
  pin_plain: string;
  wrong_attempts: number;
  is_locked: boolean;
  locked_at: string | null;
  updated_at: string;
}

export interface DevSheetsLedger {
  customers: CustomerProfile[];
  ordersInvoices: Array<{
    invoice_no: string;
    date: string;
    table: string;
    items: string;
    subtotal: number;
    gst: number;
    discount: number;
    total: number;
    customer_mobile: string;
  }>;
  todaysSales: {
    date: string;
    total_orders: number;
    total_revenue: number;
    item_wise_counts: Record<string, number>;
    updated_at: string;
  } | null;
  dailyHistory: Array<{
    date: string;
    total_orders: number;
    total_revenue: number;
    item_wise_counts: Record<string, number>;
    archived_at: string;
  }>;
  monthlySales: Array<{
    month: string;
    total_orders: number;
    total_revenue: number;
    total_gst: number;
    total_discounts: number;
  }>;
  overallSales: {
    metric_key: string;
    total_orders: number;
    total_revenue: number;
    total_gst: number;
    total_discounts: number;
    last_updated: string;
  };
  topItems: Array<{
    item_name: string;
    total_quantity: number;
    total_revenue: number;
  }>;
  invoiceSeq: number;
}

export interface DevMemoryState {
  settings: CafeSettings;
  categories: Map<string, Category>;
  menuItems: Map<string, MenuItem>;
  addons: Map<string, MenuAddon>;
  itemAddons: Array<{ menu_item_id: string; addon_id: string }>;
  tables: Map<string, LiveTable>;
  secrets: Map<string, DevTableSecret>;
  sessions: Map<string, LiveTableSession>;
  cartItems: Map<string, LiveCartItem>;
  orders: Map<string, LiveOrder>;
  nextOrderNumber: number;
  sheetsLedger: DevSheetsLedger;
}

const GLOBAL_STORE_KEY = "__hearth_and_pour_dev_store__";

function createInitialState(): DevMemoryState {
  const now = new Date().toISOString();
  const settings: CafeSettings = {
    id: 1,
    cafe_name: process.env.NEXT_PUBLIC_CAFE_NAME || "Hearth & Pour",
    cafe_slug: process.env.NEXT_PUBLIC_CAFE_SLUG || "hearth-and-pour",
    tagline: "Stone-fired sourdough & slow pour-overs",
    logo_url: null,
    address: "14 Old Mill Lane, Indiranagar, Bengaluru 560038",
    gstin: "29AABCH1234F1Z5",
    invoice_footer: "Baked slow, poured fresh. Show this receipt for good karma.",
    table_count: 8,
    require_pin: true,
    gst_enabled: true,
    gst_rate: 5,
    cgst_sgst_split: true,
    currency_symbol: "₹",
    updated_at: now,
  };

  const tables = new Map<string, LiveTable>();
  const secrets = new Map<string, DevTableSecret>();

  getAllTableCodes(settings.table_count).forEach((code, index) => {
    const tableNum = index + 1;
    const devPin = `${1400 + tableNum}`;
    tables.set(code, {
      table_code: code,
      table_number: tableNum,
      status: "free",
      active_session_id: null,
      is_locked: false,
      updated_at: now,
    });
    secrets.set(code, {
      table_code: code,
      pin_hash: hashPin(code, devPin),
      pin_plain: devPin,
      wrong_attempts: 0,
      is_locked: false,
      locked_at: null,
      updated_at: now,
    });
  });

  return {
    settings,
    categories: new Map(SEED_CATEGORIES.map((c) => [c.id, { ...c }])),
    menuItems: new Map(SEED_MENU_ITEMS.map((m) => [m.id, { ...m }])),
    addons: new Map(SEED_ADDONS.map((a) => [a.id, { ...a }])),
    itemAddons: SEED_ITEM_ADDON_LINKS.map((link) => ({ ...link })),
    tables,
    secrets,
    sessions: new Map<string, LiveTableSession>(),
    cartItems: new Map<string, LiveCartItem>(),
    orders: new Map<string, LiveOrder>(),
    nextOrderNumber: 101,
    sheetsLedger: {
      customers: [],
      ordersInvoices: [],
      todaysSales: null,
      dailyHistory: [],
      monthlySales: [],
      overallSales: {
        metric_key: "OVERALL",
        total_orders: 0,
        total_revenue: 0,
        total_gst: 0,
        total_discounts: 0,
        last_updated: now,
      },
      topItems: [],
      invoiceSeq: 1,
    },
  };
}

export function getDevMemoryState(): DevMemoryState {
  const g = globalThis as Record<string, unknown>;
  const versionKey = `${GLOBAL_STORE_KEY}_seed_version`;
  if (!g[GLOBAL_STORE_KEY]) {
    g[GLOBAL_STORE_KEY] = createInitialState();
    g[versionKey] = SEED_VERSION;
  } else if (g[versionKey] !== SEED_VERSION) {
    const existing = g[GLOBAL_STORE_KEY] as DevMemoryState;
    existing.categories = new Map(SEED_CATEGORIES.map((c) => [c.id, { ...c }]));
    existing.menuItems = new Map(SEED_MENU_ITEMS.map((m) => [m.id, { ...m }]));
    existing.addons = new Map(SEED_ADDONS.map((a) => [a.id, { ...a }]));
    existing.itemAddons = SEED_ITEM_ADDON_LINKS.map((link) => ({ ...link }));
    existing.cartItems.clear();
    g[versionKey] = SEED_VERSION;
  }
  return g[GLOBAL_STORE_KEY] as DevMemoryState;
}

export function resetDevMemoryState(): DevMemoryState {
  const g = globalThis as Record<string, unknown>;
  const fresh = createInitialState();
  g[GLOBAL_STORE_KEY] = fresh;
  return fresh;
}

export type TableStatus = "free" | "occupied" | "bill_pending";
export type SessionStatus = "active" | "bill_pending" | "closed";
export type OrderStatus = "received" | "preparing" | "ready" | "served";
export type DietaryTag = "veg" | "vegan" | "egg" | "non-veg";

export type ProceduralDishType =
  | "pizza"
  | "coffee"
  | "burger"
  | "pastry"
  | "beverage"
  | "none";

export type AddonVisualType =
  | "cheese"
  | "capsicum"
  | "olives"
  | "jalapeno"
  | "mushroom"
  | "espresso_shot"
  | "whipped_cream"
  | "caramel_drizzle"
  | "latte_art"
  | "cinnamon"
  | "none";

export interface CafeSettings {
  id: number;
  cafe_name: string;
  cafe_slug: string;
  tagline: string;
  logo_url: string | null;
  address: string;
  gstin: string;
  invoice_footer: string;
  table_count: number;
  require_pin: boolean;
  gst_enabled: boolean;
  gst_rate: number;
  cgst_sgst_split: boolean;
  currency_symbol: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface MenuAddon {
  id: string;
  name: string;
  slug: string;
  price: number;
  visual_type: AddonVisualType;
  is_available: boolean;
  sort_order: number;
}

export interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string;
  tasting_note: string;
  base_price: number;
  image_url: string | null;
  model_url: string | null;
  procedural_type: ProceduralDishType;
  is_chef_pick: boolean;
  is_available_today: boolean;
  prep_time_mins: number;
  dietary_tag: DietaryTag;
  sort_order: number;
  created_at: string;
  updated_at: string;
  addons?: MenuAddon[];
}

export interface LiveTable {
  table_code: string;
  table_number: number;
  status: TableStatus;
  active_session_id: string | null;
  is_locked: boolean;
  updated_at: string;
}

export interface LiveTableAdminView extends LiveTable {
  pin_plain: string | null;
  wrong_attempts: number;
  locked_at: string | null;
  running_total: number;
  active_orders_count: number;
}

export interface LiveTableSession {
  id: string;
  table_code: string;
  status: SessionStatus;
  token_version: number;
  opened_at: string;
  bill_requested_at: string | null;
  closed_at: string | null;
}

export interface LiveCartItem {
  id: string;
  session_id: string;
  menu_item_id: string;
  quantity: number;
  selected_addon_ids: string[];
  special_instructions: string;
  added_by_device: string;
  created_at: string;
  updated_at: string;
}

export interface OrderItemSnapshot {
  menu_item_id: string;
  name: string;
  unit_base_price: number;
  addons: Array<{
    id: string;
    name: string;
    price: number;
  }>;
  quantity: number;
  line_total: number;
  special_instructions: string;
}

export interface LiveOrder {
  id: string;
  order_number: number;
  session_id: string;
  table_code: string;
  status: OrderStatus;
  items_snapshot: OrderItemSnapshot[];
  subtotal: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface PinVerificationResponse {
  ok: boolean;
  locked: boolean;
  attemptsRemaining: number;
  message: string;
  sessionId?: string;
}

export interface BillSummary {
  subtotal: number;
  discount: number;
  taxableAmount: number;
  gstRate: number;
  gstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  grandTotal: number;
}

export interface CustomerProfile {
  mobile: string;
  name: string;
  total_visits: number;
  stamps: number;
  last_visit_date: string;
  free_coffees_redeemed: number;
}

export interface GeneratedInvoice {
  invoiceNumber: string;
  issuedAt: string;
  dateKey: string;
  tableCode: string;
  cafeName: string;
  address: string;
  gstin: string;
  invoiceFooter: string;
  currencySymbol: string;
  customer: CustomerProfile;
  items: OrderItemSnapshot[];
  bill: BillSummary;
  freeCoffeeApplied: boolean;
  loyaltyMessage: string | null;
}

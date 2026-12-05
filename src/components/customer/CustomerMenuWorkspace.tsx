"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Plus,
  Receipt,
  ShoppingBag,
  Stamp,
  UtensilsCrossed,
} from "lucide-react";
import { AnimatedPrice } from "@/components/customer/AnimatedPrice";
import { CartDrawer } from "@/components/customer/CartDrawer";
import { DishDetailSheet } from "@/components/customer/DishDetailSheet";
import { DishStagePreview } from "@/components/customer/DishStagePreview";
import {
  FlyingArcLayer,
  type FlyingArcPayload,
} from "@/components/customer/FlyingArcToken";
import { OrderCelebrationStamp } from "@/components/customer/OrderCelebrationStamp";
import { OrdersDrawer } from "@/components/customer/OrdersDrawer";
import type { HydratedCartItem, TableCartView } from "@/lib/order-service";
import { EASE_CRAFT, SPRING_BOUNCY, SPRING_SNAPPY } from "@/lib/motion";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  BillSummary,
  CafeSettings,
  Category,
  DietaryTag,
  LiveOrder,
  MenuItem,
} from "@/types/cafe";

interface CustomerMenuWorkspaceProps {
  tableCode: string;
  sessionId: string;
  initialTableStatus: string;
  initialSettings: Pick<
    CafeSettings,
    | "cafe_name"
    | "cafe_slug"
    | "tagline"
    | "currency_symbol"
    | "gst_enabled"
    | "gst_rate"
    | "cgst_sgst_split"
  >;
  initialCategories: Category[];
  initialItems: MenuItem[];
  initialCart: TableCartView;
  initialOrders: LiveOrder[];
  initialBillPreview: BillSummary;
}

function DietaryStamp({ tag }: { tag: DietaryTag }) {
  const colorClass =
    tag === "non-veg"
      ? "border-bordeaux text-bordeaux"
      : tag === "egg"
        ? "border-saffron text-saffron"
        : "border-sage text-sage";
  const dotClass =
    tag === "non-veg"
      ? "bg-bordeaux"
      : tag === "egg"
        ? "bg-saffron"
        : "bg-sage";

  return (
    <span
      title={tag}
      className={`inline-flex h-4 w-4 items-center justify-center rounded-[4px] border ${colorClass}`}
    >
      <span className={`h-2 w-2 rounded-full ${dotClass}`} />
    </span>
  );
}

export function CustomerMenuWorkspace({
  tableCode,
  sessionId,
  initialTableStatus,
  initialSettings,
  initialCategories,
  initialItems,
  initialCart,
  initialOrders,
  initialBillPreview,
}: CustomerMenuWorkspaceProps) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [items, setItems] = useState<MenuItem[]>(initialItems);
  const [cartItems, setCartItems] = useState<HydratedCartItem[]>(
    initialCart.items
  );
  const [cartSubtotal, setCartSubtotal] = useState(initialCart.cartSubtotal);
  const [cartQty, setCartQty] = useState(initialCart.totalQuantity);

  const [orders, setOrders] = useState<LiveOrder[]>(initialOrders);
  const [billPreview, setBillPreview] = useState<BillSummary>(initialBillPreview);
  const [tableStatus, setTableStatus] = useState(initialTableStatus);
  const [sessionClosedNotice, setSessionClosedNotice] = useState(false);

  const [activeCategorySlug, setActiveCategorySlug] = useState<string>("all");
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [orderPlacedBanner, setOrderPlacedBanner] = useState<number | null>(null);

  const [flyingTokens, setFlyingTokens] = useState<FlyingArcPayload[]>([]);
  const [cartWiggleTick, setCartWiggleTick] = useState(0);

  const cartBarBtnRef = useRef<HTMLButtonElement>(null);
  const deviceIdRef = useRef<string>("guest");
  const tokenCounterRef = useRef(1);

  useEffect(() => {
    const key = "hp_device_id";
    let stored = window.localStorage.getItem(key);
    if (!stored) {
      stored = `dev_${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(key, stored);
    }
    deviceIdRef.current = stored;
  }, []);

  const refreshLiveState = useCallback(async () => {
    try {
      const [menuRes, cartRes, ordersRes, gateRes] = await Promise.all([
        fetch("/api/menu", { cache: "no-store", credentials: "same-origin" }),
        fetch(`/api/tables/${tableCode}/cart`, { cache: "no-store", credentials: "same-origin" }),
        fetch(`/api/tables/${tableCode}/orders`, { cache: "no-store", credentials: "same-origin" }),
        fetch(`/api/tables/${tableCode}/session`, { cache: "no-store", credentials: "same-origin" }),
      ]);

      if (gateRes.ok) {
        const gateData = (await gateRes.json()) as {
          hasActiveSession: boolean;
          table: { status: string; active_session_id?: string | null };
        };
        setTableStatus(gateData.table.status);
        if (
          gateData.table.status === "free" ||
          (gateData.table.active_session_id &&
            gateData.table.active_session_id !== sessionId)
        ) {
          setSessionClosedNotice(true);
          setTimeout(() => router.refresh(), 1600);
          return;
        }
      }

      if (menuRes.ok) {
        const menuData = (await menuRes.json()) as {
          categories: Category[];
          items: MenuItem[];
        };
        setCategories(menuData.categories);
        setItems(menuData.items);
      }

      if (cartRes.ok) {
        const cartData = (await cartRes.json()) as TableCartView;
        setCartItems(cartData.items);
        setCartSubtotal(cartData.cartSubtotal);
        setCartQty(cartData.totalQuantity);
      }

      if (ordersRes.ok) {
        const ordersData = (await ordersRes.json()) as {
          orders: LiveOrder[];
          billPreview: BillSummary;
        };
        setOrders(ordersData.orders);
        setBillPreview(ordersData.billPreview);
      }
    } catch {
      // Quietly retry on next interval or realtime tick
    }
  }, [router, sessionId, tableCode]);

  // Realtime sync: Supabase channel when available + visibility-aware fallback polling
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    const channel = supabase
      ? supabase
          .channel(`table-sync-${tableCode}-${sessionId}`)
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "live_cart_items", filter: `session_id=eq.${sessionId}` },
            () => {
              void refreshLiveState();
            }
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "live_orders", filter: `session_id=eq.${sessionId}` },
            () => {
              void refreshLiveState();
            }
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "live_tables", filter: `table_code=eq.${tableCode}` },
            () => {
              void refreshLiveState();
            }
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "menu_items" },
            () => {
              void refreshLiveState();
            }
          )
          .subscribe()
      : null;

    const initTimer = setTimeout(() => {
      void refreshLiveState();
    }, 50);

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshLiveState();
      }
    }, 4500);

    return () => {
      clearTimeout(initTimer);
      clearInterval(timer);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, [refreshLiveState, sessionId, tableCode]);

  const filteredItems = useMemo(() => {
    if (activeCategorySlug === "all") return items;
    const cat = categories.find((c) => c.slug === activeCategorySlug);
    if (!cat) return items;
    return items.filter((i) => i.category_id === cat.id);
  }, [activeCategorySlug, categories, items]);

  const chefPickItem = useMemo(
    () => filteredItems.find((i) => i.is_chef_pick && i.is_available_today) ?? null,
    [filteredItems]
  );

  const regularItems = useMemo(
    () => filteredItems.filter((i) => i.id !== chefPickItem?.id),
    [chefPickItem?.id, filteredItems]
  );

  const launchFlyingArc = useCallback(
    (sourceRect: DOMRect | null, label: string) => {
      if (prefersReduced || !sourceRect || !cartBarBtnRef.current) {
        setCartWiggleTick((t) => t + 1);
        return;
      }
      const targetRect = cartBarBtnRef.current.getBoundingClientRect();
      const id = tokenCounterRef.current++;
      setFlyingTokens((prev) => [
        ...prev,
        {
          id,
          startX: sourceRect.left + sourceRect.width / 2,
          startY: sourceRect.top + sourceRect.height / 2,
          endX: targetRect.left + 32,
          endY: targetRect.top + targetRect.height / 2,
          label,
        },
      ]);
    },
    [prefersReduced]
  );

  const handleArcComplete = useCallback((id: number) => {
    setFlyingTokens((prev) => prev.filter((t) => t.id !== id));
    setCartWiggleTick((t) => t + 1);
  }, []);

  const handleAddToCart = async (params: {
    item: MenuItem;
    quantity: number;
    selectedAddonIds: string[];
    specialInstructions: string;
    sourceRect: DOMRect | null;
  }): Promise<boolean> => {
    try {
      const res = await fetch(`/api/tables/${tableCode}/cart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menuItemId: params.item.id,
          quantity: params.quantity,
          selectedAddonIds: params.selectedAddonIds,
          specialInstructions: params.specialInstructions,
          deviceId: deviceIdRef.current,
        }),
      });
      if (!res.ok) {
        void refreshLiveState();
        return false;
      }
      const cartData = (await res.json()) as TableCartView;
      setCartItems(cartData.items);
      setCartSubtotal(cartData.cartSubtotal);
      setCartQty(cartData.totalQuantity);
      launchFlyingArc(params.sourceRect, params.item.name);
      return true;
    } catch {
      return false;
    }
  };

  const handleQuickAdd = async (
    item: MenuItem,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    if (!item.is_available_today) return;
    const rect = e.currentTarget.getBoundingClientRect();
    await handleAddToCart({
      item,
      quantity: 1,
      selectedAddonIds: [],
      specialInstructions: "",
      sourceRect: rect,
    });
  };

  const handleUpdateCartQty = async (cartItemId: string, nextQty: number) => {
    const res = await fetch(`/api/tables/${tableCode}/cart/${cartItemId}`, {
      method: nextQty <= 0 ? "DELETE" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: nextQty <= 0 ? undefined : JSON.stringify({ quantity: nextQty }),
    });
    if (res.ok) {
      const cartData = (await res.json()) as TableCartView;
      setCartItems(cartData.items);
      setCartSubtotal(cartData.cartSubtotal);
      setCartQty(cartData.totalQuantity);
    }
  };

  const handlePlaceOrder = async (
    notes: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/tables/${tableCode}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });
      const data = (await res.json()) as {
        error?: string;
        order?: LiveOrder;
        orders?: LiveOrder[];
        billPreview?: BillSummary;
      };
      if (!res.ok) {
        return { ok: false, error: data.error || "Order failed." };
      }

      setCartItems([]);
      setCartSubtotal(0);
      setCartQty(0);
      if (data.orders) setOrders(data.orders);
      if (data.billPreview) setBillPreview(data.billPreview);
      if (data.order) {
        setOrderPlacedBanner(data.order.order_number);
        setTimeout(() => setOrderPlacedBanner(null), 4500);
      }
      setOrdersOpen(true);
      return { ok: true };
    } catch {
      return { ok: false, error: "Network hiccup—please try again." };
    }
  };

  const handleRequestBill = async () => {
    const res = await fetch(`/api/tables/${tableCode}/request-bill`, {
      method: "POST",
    });
    if (res.ok) {
      setTableStatus("bill_pending");
    }
  };

  if (sessionClosedNotice) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
        <div className="card-paper rounded-[26px_22px_28px_20px] p-8">
          <CheckCircle2 className="mx-auto mb-3 h-9 w-9 text-sage" strokeWidth={1.75} />
          <h1 className="font-display text-2xl font-semibold text-espresso">
            Table {tableCode} is settled.
          </h1>
          <p className="mt-2 text-sm text-roast">
            Thank you for spending time at {initialSettings.cafe_name}. Refreshing
            your table card...
          </p>
        </div>
      </main>
    );
  }

  return (
    <div className="mx-auto min-h-dvh max-w-2xl pb-28">
      <FlyingArcLayer tokens={flyingTokens} onComplete={handleArcComplete} />

      {/* Top Table Tent Bar */}
      <header className="sticky top-0 z-30 border-b border-espresso/12 bg-paper/95 px-5 py-3.5 backdrop-blur-xs">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-terracotta px-2 py-0.5 font-mono text-[11px] font-semibold text-card">
                {tableCode}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-sage">
                <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                Live table
              </span>
            </div>
            <h1 className="mt-0.5 font-display text-xl font-semibold tracking-tight text-espresso">
              {initialSettings.cafe_name}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setOrdersOpen(true)}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-espresso/20 bg-card px-3.5 py-1.5 text-xs font-semibold text-espresso shadow-xs transition-colors hover:bg-paper-deep"
          >
            <Receipt className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
            <span>Orders</span>
            {orders.length > 0 && (
              <span className="rounded-full bg-espresso px-1.5 py-0.5 font-mono text-[10px] text-card">
                {orders.length}
              </span>
            )}
          </button>
        </div>

        {/* Category Strip with Hand-Drawn Underline */}
        <nav
          aria-label="Menu categories"
          className="-mx-5 mt-3 flex gap-5 overflow-x-auto px-5 pb-1 no-scrollbar"
        >
          {[{ id: "all", slug: "all", name: "All Plates" }, ...categories].map(
            (cat) => {
              const active = activeCategorySlug === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategorySlug(cat.slug)}
                  className={`relative shrink-0 pb-2 text-sm font-semibold transition-colors ${
                    active ? "text-espresso" : "text-crumb hover:text-roast"
                  }`}
                >
                  {cat.name}
                  {active && (
                    <motion.div
                      layoutId="category-ink-underline"
                      transition={SPRING_SNAPPY}
                      className="absolute right-0 bottom-0 left-0 h-1.5 text-terracotta"
                    >
                      <svg
                        viewBox="0 0 80 6"
                        preserveAspectRatio="none"
                        className="h-full w-full"
                        aria-hidden="true"
                      >
                        <path
                          d="M1 4 Q20 1, 40 3.5 T79 3"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          fill="none"
                          strokeLinecap="round"
                        />
                      </svg>
                    </motion.div>
                  )}
                </button>
              );
            }
          )}
        </nav>
      </header>

      {/* Celebratory GSAP Order Placed Stamp */}
      <OrderCelebrationStamp
        orderNumber={orderPlacedBanner}
        onTrackClick={() => setOrdersOpen(true)}
      />

      {/* Editorial Asymmetric Menu Body */}
      <main className="px-5 pt-5">
        {/* Chef's Pick Broken-Grid Spotlight */}
        {chefPickItem && (
          <motion.article
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: EASE_CRAFT }}
            onClick={() => setSelectedDish(chefPickItem)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedDish(chefPickItem);
              }
            }}
            className="card-paper relative mb-7 cursor-pointer rounded-[26px_20px_28px_18px] p-5 transition-transform hover:-translate-y-0.5 sm:-rotate-[0.6deg]"
          >
            {/* Masking tape / stamp corner accent */}
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-saffron/22 px-3 py-1 font-hand text-lg leading-none font-semibold text-espresso">
                <Stamp className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
                Baker&apos;s &amp; Barista&apos;s Pick
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-crumb">
                <DietaryStamp tag={chefPickItem.dietary_tag} />
                {chefPickItem.prep_time_mins}m
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-[1.05fr_1fr] sm:items-center">
              <DishStagePreview item={chefPickItem} size="card" />

              <div>
                <h2 className="font-display text-2xl font-semibold leading-tight text-espresso">
                  {chefPickItem.name}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-roast">
                  {chefPickItem.description}
                </p>
                {chefPickItem.tasting_note && (
                  <p className="mt-2 font-mono text-[11px] text-crumb">
                    {chefPickItem.tasting_note}
                  </p>
                )}

                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="font-display text-xl font-semibold text-terracotta tabular-nums">
                    {initialSettings.currency_symbol}
                    {chefPickItem.base_price}
                  </span>

                  <motion.button
                    type="button"
                    whileTap={
                      prefersReduced
                        ? undefined
                        : { scaleX: 1.09, scaleY: 0.88 }
                    }
                    transition={SPRING_SNAPPY}
                    onClick={(e) => void handleQuickAdd(chefPickItem, e)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-espresso px-4 text-xs font-semibold text-card hover:bg-terracotta"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                    Quick Add
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.article>
        )}

        {/* Asymmetric Staggered Menu Cards */}
        {regularItems.length === 0 && !chefPickItem ? (
          <div className="rounded-3xl border border-dashed border-espresso/20 bg-paper-deep/40 p-10 text-center">
            <UtensilsCrossed
              className="mx-auto mb-2.5 h-7 w-7 text-crumb"
              strokeWidth={1.6}
            />
            <p className="font-display text-lg font-semibold text-espresso">
              Nothing in this shelf right now.
            </p>
            <p className="mt-1 text-xs text-roast">
              Switch back to All Plates to see what&apos;s baking.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {regularItems.map((item, idx) => {
              const available = item.is_available_today;
              const organicCorners =
                idx % 2 === 0
                  ? "rounded-[22px_18px_24px_17px]"
                  : "rounded-[18px_24px_17px_22px]";

              return (
                <motion.article
                  key={item.id}
                  layout
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.24,
                    ease: EASE_CRAFT,
                  }}
                  onClick={() => {
                    if (available) setSelectedDish(item);
                  }}
                  role={available ? "button" : undefined}
                  tabIndex={available ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (available && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      setSelectedDish(item);
                    }
                  }}
                  className={`card-paper relative flex flex-col justify-between p-4 transition-all ${organicCorners} ${
                    available
                      ? "cursor-pointer hover:-translate-y-0.5"
                      : "cursor-not-allowed opacity-60 grayscale-[45%]"
                  }`}
                >
                  <div>
                    <div className="relative">
                      <DishStagePreview item={item} size="card" />
                      {!available && (
                        <span className="absolute top-2.5 left-2.5 -rotate-3 rounded-md border border-bordeaux/40 bg-card/95 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-bordeaux shadow-xs">
                          Not available today
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-start justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold leading-snug text-espresso">
                        {item.name}
                      </h3>
                      <DietaryStamp tag={item.dietary_tag} />
                    </div>

                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-roast">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-espresso/10 pt-3">
                    <div>
                      <span className="font-display text-lg font-semibold text-espresso tabular-nums">
                        {initialSettings.currency_symbol}
                        {item.base_price}
                      </span>
                      <span className="ml-2 inline-flex items-center gap-1 font-mono text-[10px] text-crumb">
                        <Clock className="h-3 w-3" strokeWidth={1.75} />
                        {item.prep_time_mins}m
                      </span>
                    </div>

                    {available ? (
                      <motion.button
                        type="button"
                        whileTap={
                          prefersReduced
                            ? undefined
                            : { scaleX: 1.09, scaleY: 0.88 }
                        }
                        transition={SPRING_SNAPPY}
                        onClick={(e) => {
                          if (item.addons && item.addons.length > 0) {
                            e.stopPropagation();
                            setSelectedDish(item);
                          } else {
                            void handleQuickAdd(item, e);
                          }
                        }}
                        className="inline-flex min-h-9 items-center gap-1 rounded-full border border-espresso/20 bg-paper px-3.5 text-xs font-semibold text-espresso transition-colors hover:border-terracotta hover:bg-terracotta hover:text-card"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                        {item.addons && item.addons.length > 0 ? "Customize" : "Add"}
                      </motion.button>
                    ) : (
                      <span className="font-mono text-[10px] uppercase tracking-wider text-crumb">
                        Sold out
                      </span>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </main>

      {/* Sticky Table Cart Bar (Follow Through + Secondary Action Wiggle) */}
      <AnimatePresence>
        {(cartQty > 0 || orders.length > 0) && (
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 28 }}
            transition={SPRING_BOUNCY}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-2xl bg-gradient-to-t from-paper via-paper/95 to-transparent px-4 pt-6 pb-4"
          >
            <div className="pointer-events-auto flex items-center gap-2 rounded-[22px] border border-espresso/20 bg-espresso p-2 text-card shadow-[0_14px_32px_-8px_rgba(35,25,20,0.42)]">
              {cartQty > 0 ? (
                <motion.button
                  ref={cartBarBtnRef}
                  type="button"
                  key={cartWiggleTick}
                  animate={
                    prefersReduced || cartWiggleTick === 0
                      ? undefined
                      : {
                          rotate: [0, -6, 5, -3, 0],
                          scale: [1, 1.04, 0.98, 1],
                        }
                  }
                  transition={{ duration: 0.42, ease: EASE_CRAFT }}
                  onClick={() => setCartOpen(true)}
                  className="flex min-h-12 flex-1 items-center justify-between gap-3 rounded-2xl bg-terracotta px-4 py-2.5 text-left transition-colors hover:bg-terracotta-press"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-card/18">
                      <ShoppingBag className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <div>
                      <span className="block text-[11px] font-medium text-card/85">
                        {cartQty} {cartQty === 1 ? "item" : "items"} in cart
                      </span>
                      <AnimatedPrice
                        value={cartSubtotal}
                        currencySymbol={initialSettings.currency_symbol}
                        className="font-mono text-base font-bold text-card"
                      />
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-1.5 text-xs font-bold text-espresso shadow-xs">
                    View Cart
                    <ArrowRight className="h-3.5 w-3.5 text-terracotta" strokeWidth={2.2} />
                  </span>
                </motion.button>
              ) : (
                <button
                  ref={cartBarBtnRef}
                  type="button"
                  onClick={() => setOrdersOpen(true)}
                  className="flex min-h-12 flex-1 items-center justify-between gap-3 rounded-2xl bg-card/10 px-4 py-2.5 text-left hover:bg-card/18"
                >
                  <div className="flex items-center gap-2.5">
                    <Receipt className="h-4 w-4 text-saffron" strokeWidth={2} />
                    <span className="text-sm font-semibold text-card">
                      {orders.length} {orders.length === 1 ? "order" : "orders"} sent ·{" "}
                      <span className="font-mono">
                        {initialSettings.currency_symbol}
                        {billPreview.grandTotal}
                      </span>
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-card px-3.5 py-1.5 text-xs font-bold text-espresso">
                    Track Orders
                    <ArrowRight className="h-3.5 w-3.5 text-terracotta" strokeWidth={2.2} />
                  </span>
                </button>
              )}

              {cartQty > 0 && orders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setOrdersOpen(true)}
                  className="inline-flex min-h-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-card/12 px-3.5 text-[11px] font-semibold text-card hover:bg-card/20"
                >
                  <span className="text-card/75">Tab</span>
                  <span className="font-mono text-xs font-bold">
                    {initialSettings.currency_symbol}
                    {billPreview.grandTotal}
                  </span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Spotlight Dish Customizer Sheet */}
      <DishDetailSheet
        item={selectedDish}
        currencySymbol={initialSettings.currency_symbol}
        onClose={() => setSelectedDish(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Shared Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        tableCode={tableCode}
        items={cartItems}
        subtotal={cartSubtotal}
        currencySymbol={initialSettings.currency_symbol}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onPlaceOrder={handlePlaceOrder}
      />

      {/* Live Orders Tracker Drawer */}
      <OrdersDrawer
        open={ordersOpen}
        tableCode={tableCode}
        tableStatus={tableStatus}
        orders={orders}
        billPreview={billPreview}
        currencySymbol={initialSettings.currency_symbol}
        onClose={() => setOrdersOpen(false)}
        onRequestBill={handleRequestBill}
      />
    </div>
  );
}

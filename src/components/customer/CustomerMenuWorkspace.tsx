"use client";

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Globe,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Stamp,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { AnimatedPrice } from "@/components/customer/AnimatedPrice";
import { CartDrawer } from "@/components/customer/CartDrawer";
import { DishDetailSheet } from "@/components/customer/DishDetailSheet";
import { DishStagePreview } from "@/components/customer/DishStagePreview";
import { DishTasteSummary } from "@/components/customer/DishTasteSummary";
import {
  FlyingArcLayer,
  type FlyingArcPayload,
} from "@/components/customer/FlyingArcToken";
import { OrderCelebrationStamp } from "@/components/customer/OrderCelebrationStamp";
import { OrdersDrawer } from "@/components/customer/OrdersDrawer";
import { searchMenuItems } from "@/lib/menu-search";
import { getVariantPriceLabel, splitDishAddons } from "@/lib/dish-variants";
import { hapticError, hapticSuccess, hapticTap } from "@/lib/haptics";
import {
  CUSTOMER_UI_COPY,
  persistLanguagePreference,
  type CafeLanguage,
} from "@/lib/i18n";
import {
  localizeCategoryName,
  localizeDishDescription,
  localizeDishName,
} from "@/lib/menu-i18n-hi";
import type { HydratedCartItem, TableCartView } from "@/lib/order-service";
import { EASE_CRAFT, SPRING_BOUNCY, SPRING_SNAPPY } from "@/lib/motion";
import { calculateLineTotal, roundCurrency } from "@/lib/pricing";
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
  initialLanguage?: CafeLanguage;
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

function DietaryStamp({
  tag,
  hasProteinVariants = false,
}: {
  tag: DietaryTag;
  hasProteinVariants?: boolean;
}) {
  if (hasProteinVariants) {
    return (
      <span
        title="Veg & Non-Veg / Seafood options available"
        className="inline-flex shrink-0 items-center gap-1"
      >
        <span className="inline-flex h-4 w-4 items-center justify-center rounded-[4px] border border-sage text-sage">
          <span className="h-2 w-2 rounded-full bg-sage" />
        </span>
        <span className="inline-flex h-4 w-4 items-center justify-center rounded-[4px] border border-bordeaux text-bordeaux">
          <span className="h-2 w-2 rounded-full bg-bordeaux" />
        </span>
      </span>
    );
  }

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
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border ${colorClass}`}
    >
      <span className={`h-2 w-2 rounded-full ${dotClass}`} />
    </span>
  );
}

export function CustomerMenuWorkspace({
  tableCode,
  sessionId,
  initialTableStatus,
  initialLanguage = "en",
  initialSettings,
  initialCategories,
  initialItems,
  initialCart,
  initialOrders,
  initialBillPreview,
}: CustomerMenuWorkspaceProps) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const [language, setLanguage] = useState<CafeLanguage>(initialLanguage);
  const ui = CUSTOMER_UI_COPY[language];

  const toggleLanguage = useCallback(() => {
    hapticTap();
    setLanguage((prev) => {
      const next: CafeLanguage = prev === "en" ? "hi" : "en";
      persistLanguagePreference(next);
      return next;
    });
  }, []);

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
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [vegOnly, setVegOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(24);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [orderPlacedBanner, setOrderPlacedBanner] = useState<number | null>(null);

  const [flyingTokens, setFlyingTokens] = useState<FlyingArcPayload[]>([]);
  const [cartWiggleTick, setCartWiggleTick] = useState(0);

  const cartBarBtnRef = useRef<HTMLButtonElement>(null);
  const deviceIdRef = useRef<string>("guest");
  const tokenCounterRef = useRef(1);
  const cartItemsRef = useRef<HydratedCartItem[]>(initialCart.items);
  const lastServerCartRef = useRef<TableCartView>(initialCart);
  const pendingCartOpsRef = useRef<Promise<void>>(Promise.resolve());
  const inFlightCartOpsRef = useRef(0);

  const applyCartView = useCallback((view: TableCartView, fromServer: boolean) => {
    if (fromServer) {
      lastServerCartRef.current = view;
    }
    cartItemsRef.current = view.items;
    setCartItems(view.items);
    setCartSubtotal(view.cartSubtotal);
    setCartQty(view.totalQuantity);
  }, []);

  useEffect(() => {
    const key = "hp_device_id";
    let stored = window.localStorage.getItem(key);
    if (!stored) {
      stored = `dev_${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(key, stored);
    }
    deviceIdRef.current = stored;
  }, []);

  const refreshMenuOnly = useCallback(async () => {
    try {
      const menuRes = await fetch("/api/menu", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (menuRes.ok) {
        const menuData = (await menuRes.json()) as {
          categories: Category[];
          items: MenuItem[];
        };
        setCategories(menuData.categories);
        setItems(menuData.items);
      }
    } catch {
      // Quietly retry on next realtime event
    }
  }, []);

  const refreshLiveState = useCallback(async () => {
    try {
      const [cartRes, ordersRes, gateRes] = await Promise.all([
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

      if (cartRes.ok) {
        const cartData = (await cartRes.json()) as TableCartView;
        lastServerCartRef.current = cartData;
        if (inFlightCartOpsRef.current === 0) {
          applyCartView(cartData, true);
        }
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
  }, [applyCartView, router, sessionId, tableCode]);

  // Realtime sync: Supabase channel when available + lightweight fallback polling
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
              void refreshMenuOnly();
            }
          )
          .subscribe()
      : null;

    let menuTick = 0;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshLiveState();
        menuTick += 1;
        if (menuTick % 2 === 0) {
          void refreshMenuOnly();
        }
      }
    }, 8000);

    const handleFocus = () => {
      void refreshMenuOnly();
      void refreshLiveState();
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", handleFocus);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, [refreshLiveState, refreshMenuOnly, sessionId, tableCode]);

  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name.toLowerCase()])),
    [categories]
  );

  const itemSlugById = useMemo(
    () => new Map(items.map((item) => [item.id, item.slug])),
    [items]
  );

  const addonSlugById = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      for (const addon of item.addons ?? []) {
        map.set(addon.id, addon.slug);
      }
    }
    return map;
  }, [items]);

  const isVegDish = useCallback((i: MenuItem) => {
    if (i.dietary_tag !== "veg" && i.dietary_tag !== "vegan") return false;
    if (/\bnon[-\s]?veg\b/i.test(i.name) && !i.name.includes("/")) return false;
    return true;
  }, []);

  const visibleCategories = useMemo(() => {
    if (!vegOnly) return categories;
    const vegCatIds = new Set(
      items.filter(isVegDish).map((i) => i.category_id)
    );
    return categories.filter((c) => vegCatIds.has(c.id));
  }, [categories, isVegDish, items, vegOnly]);

  const effectiveCategorySlug = useMemo(() => {
    if (activeCategorySlug === "all") return "all";
    return visibleCategories.some((c) => c.slug === activeCategorySlug)
      ? activeCategorySlug
      : "all";
  }, [activeCategorySlug, visibleCategories]);

  const isSearching = deferredSearchQuery.trim().length > 0;

  const filteredItems = useMemo(() => {
    const baseList = vegOnly ? items.filter(isVegDish) : items;
    if (isSearching) {
      return searchMenuItems(baseList, deferredSearchQuery, categoryNameById);
    }
    if (effectiveCategorySlug !== "all") {
      const cat = categories.find((c) => c.slug === effectiveCategorySlug);
      if (cat) {
        return baseList.filter((i) => i.category_id === cat.id);
      }
    }
    return baseList;
  }, [categories, categoryNameById, deferredSearchQuery, effectiveCategorySlug, isSearching, isVegDish, items, vegOnly]);

  const chefPickItem = useMemo(
    () =>
      isSearching
        ? null
        : (filteredItems.find((i) => i.is_chef_pick && i.is_available_today) ??
            null),
    [filteredItems, isSearching]
  );

  const regularItems = useMemo(
    () => filteredItems.filter((i) => i.id !== chefPickItem?.id),
    [chefPickItem?.id, filteredItems]
  );

  const renderedRegularItems = useMemo(
    () => regularItems.slice(0, visibleCount),
    [regularItems, visibleCount]
  );

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || visibleCount >= regularItems.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((c) => Math.min(regularItems.length, c + 24));
        }
      },
      { rootMargin: "240px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [regularItems.length, visibleCount]);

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
    if (!params.item.is_available_today) {
      return false;
    }

    const sortedAddonIds = [...params.selectedAddonIds].sort();
    const specialTrimmed = params.specialInstructions.trim();
    const selectedAddons = (params.item.addons ?? []).filter((a) =>
      sortedAddonIds.includes(a.id)
    );
    const addonPrices = selectedAddons.map((a) => a.price);
    const currentItems = cartItemsRef.current;
    const matchKey = `${params.item.id}|${sortedAddonIds.join(",")}|${specialTrimmed}`;
    const existingIdx = currentItems.findIndex(
      (line) =>
        `${line.menu_item_id}|${[...line.selected_addon_ids].sort().join(",")}|${line.special_instructions}` ===
        matchKey
    );

    const nowIso = new Date().toISOString();
    const nextItems: HydratedCartItem[] =
      existingIdx >= 0
        ? currentItems.map((line, idx) => {
            if (idx !== existingIdx) return line;
            const newQty = Math.min(50, line.quantity + params.quantity);
            return {
              ...line,
              quantity: newQty,
              line_total: calculateLineTotal({
                basePrice: line.unit_base_price,
                addonPrices: line.addons.map((a) => a.price),
                quantity: newQty,
              }),
              updated_at: nowIso,
            };
          })
        : [
            ...currentItems,
            {
              id: `optimistic-${Date.now()}-${tokenCounterRef.current++}`,
              session_id: sessionId,
              menu_item_id: params.item.id,
              quantity: params.quantity,
              selected_addon_ids: sortedAddonIds,
              special_instructions: specialTrimmed,
              added_by_device: deviceIdRef.current,
              created_at: nowIso,
              updated_at: nowIso,
              item_name: params.item.name,
              unit_base_price: params.item.base_price,
              is_available_today: params.item.is_available_today,
              addons: selectedAddons,
              line_total: calculateLineTotal({
                basePrice: params.item.base_price,
                addonPrices,
                quantity: params.quantity,
              }),
            },
          ];

    applyCartView(
      {
        sessionId,
        items: nextItems,
        cartSubtotal: roundCurrency(
          nextItems.reduce((sum, l) => sum + l.line_total, 0)
        ),
        totalQuantity: nextItems.reduce((sum, l) => sum + l.quantity, 0),
      },
      false
    );
    launchFlyingArc(
      params.sourceRect,
      localizeDishName(params.item.slug, params.item.name, language)
    );

    inFlightCartOpsRef.current += 1;
    pendingCartOpsRef.current = pendingCartOpsRef.current.then(async () => {
      try {
        const res = await fetch(`/api/tables/${tableCode}/cart`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            menuItemId: params.item.id,
            quantity: params.quantity,
            selectedAddonIds: sortedAddonIds,
            specialInstructions: specialTrimmed,
            deviceId: deviceIdRef.current,
          }),
        });
        if (res.ok) {
          const cartData = (await res.json()) as TableCartView;
          lastServerCartRef.current = cartData;
          if (inFlightCartOpsRef.current <= 1) {
            applyCartView(cartData, true);
          }
        } else {
          applyCartView(lastServerCartRef.current, false);
          void refreshLiveState();
        }
      } catch {
        applyCartView(lastServerCartRef.current, false);
        void refreshLiveState();
      } finally {
        inFlightCartOpsRef.current = Math.max(0, inFlightCartOpsRef.current - 1);
      }
    });

    return true;
  };

  const handleUpdateCartQty = async (cartItemId: string, nextQty: number) => {
    const currentItems = cartItemsRef.current;
    const targetLine = currentItems.find((l) => l.id === cartItemId);
    const targetSig = targetLine
      ? `${targetLine.menu_item_id}|${[...targetLine.selected_addon_ids].sort().join(",")}|${targetLine.special_instructions}`
      : null;

    const nextItems: HydratedCartItem[] =
      nextQty <= 0
        ? currentItems.filter((l) => l.id !== cartItemId)
        : currentItems.map((line) => {
            if (line.id !== cartItemId) return line;
            return {
              ...line,
              quantity: nextQty,
              line_total: calculateLineTotal({
                basePrice: line.unit_base_price,
                addonPrices: line.addons.map((a) => a.price),
                quantity: nextQty,
              }),
            };
          });

    applyCartView(
      {
        sessionId,
        items: nextItems,
        cartSubtotal: roundCurrency(
          nextItems.reduce((sum, l) => sum + l.line_total, 0)
        ),
        totalQuantity: nextItems.reduce((sum, l) => sum + l.quantity, 0),
      },
      false
    );

    inFlightCartOpsRef.current += 1;
    pendingCartOpsRef.current = pendingCartOpsRef.current.then(async () => {
      try {
        let resolvedId = cartItemId;
        if (cartItemId.startsWith("optimistic-") && targetSig) {
          const matchedServerLine = lastServerCartRef.current.items.find(
            (l) =>
              `${l.menu_item_id}|${[...l.selected_addon_ids].sort().join(",")}|${l.special_instructions}` ===
              targetSig
          );
          if (matchedServerLine) {
            resolvedId = matchedServerLine.id;
          }
        }

        const res = await fetch(`/api/tables/${tableCode}/cart/${resolvedId}`, {
          method: nextQty <= 0 ? "DELETE" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: nextQty <= 0 ? undefined : JSON.stringify({ quantity: nextQty }),
        });
        if (res.ok) {
          const cartData = (await res.json()) as TableCartView;
          lastServerCartRef.current = cartData;
          if (inFlightCartOpsRef.current <= 1) {
            applyCartView(cartData, true);
          }
        } else {
          applyCartView(lastServerCartRef.current, false);
          void refreshLiveState();
        }
      } catch {
        applyCartView(lastServerCartRef.current, false);
        void refreshLiveState();
      } finally {
        inFlightCartOpsRef.current = Math.max(0, inFlightCartOpsRef.current - 1);
      }
    });
  };

  const handlePlaceOrder = async (
    notes: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      await pendingCartOpsRef.current;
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
        hapticError();
        return { ok: false, error: data.error || ui.orderFailed };
      }

      hapticSuccess();
      setCartItems([]);
      setCartSubtotal(0);
      setCartQty(0);
      if (data.orders) setOrders(data.orders);
      if (data.billPreview) setBillPreview(data.billPreview);
      if (data.order) {
        setOrderPlacedBanner(data.order.order_number);
      }
      return { ok: true };
    } catch {
      return { ok: false, error: ui.networkHiccup };
    }
  };

  const handleRequestBill = async () => {
    const res = await fetch(`/api/tables/${tableCode}/request-bill`, {
      method: "POST",
    });
    if (res.ok) {
      hapticSuccess();
      setTableStatus("bill_pending");
    }
  };

  if (sessionClosedNotice) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
        <div className="card-paper rounded-[26px_22px_28px_20px] p-8">
          <CheckCircle2 className="mx-auto mb-3 h-9 w-9 text-sage" strokeWidth={1.75} />
          <h1 className="font-display text-2xl font-semibold text-espresso">
            {ui.settledTitle(tableCode)}
          </h1>
          <p className="mt-2 text-sm text-roast">
            {ui.settledBody(initialSettings.cafe_name)}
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
                {ui.liveTable}
              </span>
            </div>
            <h1 className="mt-0.5 font-display text-xl font-semibold tracking-tight text-espresso">
              {initialSettings.cafe_name}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label="Switch language"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-espresso/20 bg-paper-deep px-3 py-1.5 text-xs font-semibold text-espresso transition-colors hover:bg-card"
            >
              <Globe className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
              <span>{ui.langSwitchLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setOrdersOpen(true)}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-espresso/20 bg-card px-3.5 py-1.5 text-xs font-semibold text-espresso shadow-xs transition-colors hover:bg-paper-deep"
            >
              <Receipt className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
              <span>{ui.orders}</span>
              {orders.length > 0 && (
                <span className="rounded-full bg-espresso px-1.5 py-0.5 font-mono text-[10px] text-card">
                  {orders.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Category Strip with Hand-Drawn Underline */}
        <nav
          aria-label="Menu categories"
          className="-mx-5 mt-3 flex gap-5 overflow-x-auto px-5 pb-1 no-scrollbar"
        >
          {[{ id: "all", slug: "all", name: ui.allCategory }, ...visibleCategories].map(
            (cat) => {
              const active = effectiveCategorySlug === cat.slug;
              const catLabel =
                cat.slug === "all"
                  ? ui.allCategory
                  : localizeCategoryName(cat.slug, cat.name, language);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setActiveCategorySlug(cat.slug);
                    setVisibleCount(24);
                  }}
                  className={`relative shrink-0 pb-2 text-sm font-semibold transition-colors ${
                    active ? "text-espresso" : "text-crumb hover:text-roast"
                  }`}
                >
                  {catLabel}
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

      {/* Celebratory Order Confirmed Popup */}
      <OrderCelebrationStamp
        orderNumber={orderPlacedBanner}
        language={language}
        onTrackClick={() => setOrdersOpen(true)}
        onClose={() => setOrderPlacedBanner(null)}
      />

      {/* Editorial Asymmetric Menu Body */}
      <main className="px-5 pt-4">
        {/* Search Bar + Veg Toggle */}
        <div className="mb-5 flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-crumb"
              strokeWidth={1.85}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(24);
              }}
              placeholder={ui.searchPlaceholder}
              aria-label={ui.searchAriaLabel}
              className="min-h-11 w-full rounded-2xl border border-espresso/15 bg-card py-2 pr-10 pl-10 text-sm text-espresso placeholder:text-crumb shadow-2xs focus:border-terracotta focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setVisibleCount(24);
                }}
                aria-label={ui.clearSearch}
                className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-crumb hover:bg-paper-deep hover:text-espresso"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            )}
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={vegOnly}
            aria-label={ui.vegOnlyAria}
            onClick={() => {
              hapticTap();
              setVegOnly((prev) => !prev);
              setVisibleCount(24);
            }}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border px-3 transition-colors ${
              vegOnly
                ? "border-sage bg-sage/12 text-espresso shadow-2xs"
                : "border-espresso/15 bg-card text-roast hover:bg-paper-deep"
            }`}
          >
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-[4px] border border-sage bg-card">
              <span className="h-2 w-2 rounded-full bg-sage" />
            </span>
            <span className="text-xs font-semibold">{ui.vegLabel}</span>
            <span
              aria-hidden="true"
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                vegOnly ? "bg-sage" : "bg-espresso/20"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-card shadow-xs transition-transform duration-200 ${
                  vegOnly ? "translate-x-[18px]" : "translate-x-[2px]"
                }`}
              />
            </span>
          </button>
        </div>

        {/* Chef's Pick Spotlight */}
        {chefPickItem && (
          <motion.article
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: EASE_CRAFT }}
            onClick={() => {
              hapticTap();
              setSelectedDish(chefPickItem);
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedDish(chefPickItem);
              }
            }}
            className="card-paper relative mb-7 cursor-pointer rounded-3xl p-5 transition-transform hover:-translate-y-0.5"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-saffron/22 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-espresso">
                <Stamp className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
                {ui.topPick}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-crumb">
                <DietaryStamp
                  tag={chefPickItem.dietary_tag}
                  hasProteinVariants={
                    !vegOnly &&
                    splitDishAddons(chefPickItem).proteinUpgrades.length > 0
                  }
                />
                {ui.minutesShort(chefPickItem.prep_time_mins)}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-[1.05fr_1fr] sm:items-center">
              <DishStagePreview item={chefPickItem} size="card" />

              <div>
                <h2 className="font-display text-2xl font-semibold leading-tight text-espresso">
                  {localizeDishName(
                    chefPickItem.slug,
                    chefPickItem.name,
                    language
                  )}
                </h2>
                <DishTasteSummary
                  description={localizeDishDescription(
                    chefPickItem.slug,
                    chefPickItem.description,
                    language
                  )}
                  tastingNote={chefPickItem.tasting_note}
                  compact
                  language={language}
                />

                <div className="mt-4 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-display text-xl font-semibold text-terracotta tabular-nums">
                      {initialSettings.currency_symbol}
                      {chefPickItem.base_price}
                    </span>
                    {(!vegOnly || splitDishAddons(chefPickItem).sizeUpgrades.length > 0) &&
                      getVariantPriceLabel(
                        chefPickItem,
                        initialSettings.currency_symbol,
                        language
                      ) && (
                        <span className="mt-0.5 block font-mono text-[10px] font-medium text-roast">
                          {getVariantPriceLabel(
                            chefPickItem,
                            initialSettings.currency_symbol,
                            language
                          )}
                        </span>
                      )}
                  </div>

                  <motion.button
                    type="button"
                    whileTap={
                      prefersReduced
                        ? undefined
                        : { scaleX: 1.07, scaleY: 0.92 }
                    }
                    transition={SPRING_SNAPPY}
                    onClick={(e) => {
                      e.stopPropagation();
                      hapticTap();
                      setSelectedDish(chefPickItem);
                    }}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-espresso px-4 text-xs font-semibold text-card hover:bg-terracotta"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                    {ui.add}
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
              {ui.noDishesTitle}
            </p>
            <p className="mt-1 text-xs text-roast">
              {ui.noDishesBody}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {renderedRegularItems.map((item) => {
                const available = item.is_available_today;
                const { sizeUpgrades, proteinUpgrades } = splitDishAddons(item);
                const variantLabel =
                  !vegOnly || sizeUpgrades.length > 0
                    ? getVariantPriceLabel(
                        item,
                        initialSettings.currency_symbol,
                        language
                      )
                    : null;

                return (
                  <article
                    key={item.id}
                    onClick={() => {
                      if (available) {
                        hapticTap();
                        setSelectedDish(item);
                      }
                    }}
                    role={available ? "button" : undefined}
                    tabIndex={available ? 0 : undefined}
                    onKeyDown={(e) => {
                      if (available && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        setSelectedDish(item);
                      }
                    }}
                    className={`card-paper group relative flex flex-col justify-between rounded-2xl p-4 transition-transform ${
                      available
                        ? "cursor-pointer hover:-translate-y-0.5 active:scale-[0.99]"
                        : "cursor-not-allowed opacity-60 grayscale-[45%]"
                    }`}
                  >
                    <div>
                      <div className="relative">
                        <DishStagePreview item={item} size="card" />
                        {item.is_chef_pick && available && (
                          <span className="pointer-events-none absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-saffron px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-espresso shadow-xs">
                            <Stamp className="h-2.5 w-2.5 text-espresso" strokeWidth={2} />
                            {ui.chefSpecial}
                          </span>
                        )}
                        {!available && (
                          <span className="absolute top-2.5 left-2.5 -rotate-3 rounded-md border border-bordeaux/40 bg-card/95 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-bordeaux shadow-xs">
                            {ui.notAvailableToday}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-start justify-between gap-2">
                        <h3 className="font-display text-lg font-semibold leading-snug text-espresso">
                          {localizeDishName(item.slug, item.name, language)}
                        </h3>
                        <DietaryStamp
                          tag={item.dietary_tag}
                          hasProteinVariants={
                            !vegOnly && proteinUpgrades.length > 0
                          }
                        />
                      </div>

                      <DishTasteSummary
                        description={localizeDishDescription(
                          item.slug,
                          item.description,
                          language
                        )}
                        tastingNote={item.tasting_note}
                        compact
                        language={language}
                      />
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-espresso/10 pt-3">
                      <div>
                        <div className="flex items-baseline">
                          <span className="font-display text-lg font-semibold text-espresso tabular-nums">
                            {initialSettings.currency_symbol}
                            {item.base_price}
                          </span>
                          <span className="ml-2 inline-flex items-center gap-1 font-mono text-[10px] text-crumb">
                            <Clock className="h-3 w-3" strokeWidth={1.75} />
                            {ui.minutesShort(item.prep_time_mins)}
                          </span>
                        </div>
                        {variantLabel && (
                          <span className="mt-0.5 block font-mono text-[10px] font-medium text-terracotta">
                            {variantLabel}
                          </span>
                        )}
                      </div>

                      {available ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            hapticTap();
                            setSelectedDish(item);
                          }}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-espresso/20 bg-paper px-3.5 text-xs font-semibold text-espresso transition-transform hover:border-terracotta hover:bg-terracotta hover:text-card active:scale-95"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                          {ui.add}
                        </button>
                      ) : (
                        <span className="font-mono text-[10px] uppercase tracking-wider text-crumb">
                          {ui.outOfStock}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {visibleCount < regularItems.length && (
              <div ref={loadMoreRef} className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() =>
                    setVisibleCount((c) => Math.min(regularItems.length, c + 24))
                  }
                  className="min-h-10 rounded-full border border-espresso/20 bg-card px-5 text-xs font-semibold text-espresso hover:bg-paper-deep"
                >
                  {ui.showMoreDishes(regularItems.length - visibleCount)}
                </button>
              </div>
            )}
          </>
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
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-espresso/12 bg-espresso/95 p-1.5 text-card shadow-[0_14px_34px_-10px_rgba(35,25,20,0.45)] backdrop-blur-md">
              {cartQty > 0 ? (
                <motion.button
                  ref={cartBarBtnRef}
                  type="button"
                  key={cartWiggleTick}
                  animate={
                    prefersReduced || cartWiggleTick === 0
                      ? undefined
                      : {
                          rotate: [0, -4, 4, -2, 0],
                          scale: [1, 1.03, 0.99, 1],
                        }
                  }
                  transition={{ duration: 0.36, ease: EASE_CRAFT }}
                  onClick={() => setCartOpen(true)}
                  className="flex min-h-12 flex-1 items-center justify-between gap-3 rounded-full pl-3.5 pr-1 text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-card/12 text-saffron">
                      <ShoppingBag className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <div>
                      <span className="block text-[11px] font-medium tracking-wide text-card/75">
                        {ui.itemCount(cartQty)}
                      </span>
                      <AnimatedPrice
                        value={cartSubtotal}
                        currencySymbol={initialSettings.currency_symbol}
                        className="font-mono text-base font-bold text-card"
                      />
                    </div>
                  </div>

                  <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-terracotta px-4 text-xs font-semibold text-card shadow-xs transition-colors hover:bg-terracotta-press">
                    {ui.orderNow}
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </span>
                </motion.button>
              ) : (
                <button
                  ref={cartBarBtnRef}
                  type="button"
                  onClick={() => setOrdersOpen(true)}
                  className="flex min-h-12 flex-1 items-center justify-between gap-3 rounded-full pl-3.5 pr-1 text-left transition-colors hover:bg-card/8"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-card/10 text-saffron">
                      <Receipt className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <span className="text-sm font-semibold text-card">
                      {ui.ordersActiveCount(orders.length)} ·{" "}
                      <span className="font-mono">
                        {initialSettings.currency_symbol}
                        {billPreview.grandTotal}
                      </span>
                    </span>
                  </div>
                  <span className="inline-flex h-10 items-center gap-1 rounded-full bg-card px-4 text-xs font-bold text-espresso">
                    {ui.viewOrder}
                    <ArrowRight className="h-3.5 w-3.5 text-terracotta" strokeWidth={2.2} />
                  </span>
                </button>
              )}

              {cartQty > 0 && orders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setOrdersOpen(true)}
                  className="inline-flex min-h-10 shrink-0 flex-col items-center justify-center rounded-full bg-card/12 px-3.5 py-1 text-[11px] font-semibold text-card hover:bg-card/20"
                >
                  <span className="text-[10px] text-card/75">{ui.orders}</span>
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
        vegOnly={vegOnly}
        language={language}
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
        language={language}
        itemSlugById={itemSlugById}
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
        language={language}
        itemSlugById={itemSlugById}
        addonSlugById={addonSlugById}
        onClose={() => setOrdersOpen(false)}
        onRequestBill={handleRequestBill}
      />
    </div>
  );
}

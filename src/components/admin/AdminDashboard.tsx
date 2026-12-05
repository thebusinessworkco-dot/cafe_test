"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChefHat,
  LogOut,
  QrCode,
  Settings,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from "lucide-react";
import { BillingInvoiceModal } from "@/components/admin/BillingInvoiceModal";
import { KitchenQueueView } from "@/components/admin/KitchenQueueView";
import { LiveCounterTab } from "@/components/admin/LiveCounterTab";
import { MenuManagerTab } from "@/components/admin/MenuManagerTab";
import { QrNfcTab } from "@/components/admin/QrNfcTab";
import { SettingsTab } from "@/components/admin/SettingsTab";
import { playNewOrderChime } from "@/lib/counter-sound";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  CafeSettings,
  Category,
  LiveOrder,
  LiveTableAdminView,
  MenuAddon,
  MenuItem,
} from "@/types/cafe";

type AdminTab = "counter" | "kitchen" | "menu" | "qr" | "settings";

interface AdminDashboardProps {
  adminEmail: string;
  initialSettings: CafeSettings;
  initialCategories: Category[];
  initialItems: MenuItem[];
  initialAddons: MenuAddon[];
  initialTables: LiveTableAdminView[];
  initialOrders: LiveOrder[];
}

export function AdminDashboard({
  adminEmail,
  initialSettings,
  initialCategories,
  initialItems,
  initialAddons,
  initialTables,
  initialOrders,
}: AdminDashboardProps) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("counter");
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [settings, setSettings] = useState<CafeSettings>(initialSettings);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [items, setItems] = useState<MenuItem[]>(initialItems);
  const [addons, setAddons] = useState<MenuAddon[]>(initialAddons);
  const [tables, setTables] = useState<LiveTableAdminView[]>(initialTables);
  const [orders, setOrders] = useState<LiveOrder[]>(initialOrders);

  const [billingTable, setBillingTable] = useState<LiveTableAdminView | null>(
    null
  );

  const knownOrderIdsRef = useRef<Set<string>>(
    new Set(initialOrders.map((o) => o.id))
  );

  const refreshDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        router.refresh();
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as {
        settings: CafeSettings;
        categories: Category[];
        items: MenuItem[];
        addons: MenuAddon[];
        tables: LiveTableAdminView[];
        orders: LiveOrder[];
      };

      const hasNewReceived = data.orders.some(
        (o) => o.status === "received" && !knownOrderIdsRef.current.has(o.id)
      );
      if (hasNewReceived && soundEnabled) {
        playNewOrderChime();
      }
      knownOrderIdsRef.current = new Set(data.orders.map((o) => o.id));

      setSettings(data.settings);
      setCategories(data.categories);
      setItems(data.items);
      setAddons(data.addons);
      setTables(data.tables);
      setOrders(data.orders);
    } catch {
      // Retry quietly on next poll/event
    }
  }, [router, soundEnabled]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    const channel = supabase
      ? supabase
          .channel("admin-counter-live")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "live_orders" },
            () => void refreshDashboard()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "live_tables" },
            () => void refreshDashboard()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "menu_items" },
            () => void refreshDashboard()
          )
          .subscribe()
      : null;

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshDashboard();
      }
    }, 3500);

    return () => {
      clearInterval(timer);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, [refreshDashboard]);

  const handleSignOut = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.refresh();
  };

  const activeOrdersBadge = orders.filter((o) => o.status !== "served").length;

  return (
    <div className="mx-auto min-h-dvh max-w-6xl px-4 py-6 sm:px-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-espresso/15 pb-4 print:hidden">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-terracotta">
            Counter Operations · {adminEmail}
          </span>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-espresso">
            {settings.cafe_name} Desk
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-espresso/20 bg-card px-3.5 text-xs font-semibold text-espresso hover:bg-paper-deep"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-sage" strokeWidth={1.75} />
            ) : (
              <VolumeX className="h-4 w-4 text-crumb" strokeWidth={1.75} />
            )}
            {soundEnabled ? "Chime ON" : "Muted"}
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-espresso/20 bg-paper px-3.5 text-xs font-semibold text-roast hover:bg-paper-deep"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            Sign Out
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav
        aria-label="Counter sections"
        className="mt-4 flex flex-wrap items-center gap-2 border-b border-espresso/10 pb-4 print:hidden"
      >
        <button
          type="button"
          onClick={() => setTab("counter")}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors ${
            tab === "counter"
              ? "bg-espresso text-card"
              : "border border-espresso/15 bg-card text-espresso hover:bg-paper-deep"
          }`}
        >
          <ChefHat className="h-4 w-4" strokeWidth={1.75} />
          Live Counter
        </button>

        <button
          type="button"
          onClick={() => setTab("kitchen")}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors ${
            tab === "kitchen"
              ? "bg-espresso text-card"
              : "border border-espresso/15 bg-card text-espresso hover:bg-paper-deep"
          }`}
        >
          <ChefHat className="h-4 w-4" strokeWidth={1.75} />
          Kitchen Queue
          {activeOrdersBadge > 0 && (
            <span className="rounded-full bg-terracotta px-1.5 py-0.5 font-mono text-[10px] text-card">
              {activeOrdersBadge}
            </span>
          )}
        </button>

        {(
          [
            { key: "menu", label: "Menu & Stock", icon: UtensilsCrossed },
            { key: "qr", label: "QR & NFC Stands", icon: QrCode },
            { key: "settings", label: "Settings & GST", icon: Settings },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors ${
                active
                  ? "bg-espresso text-card"
                  : "border border-espresso/15 bg-card text-espresso hover:bg-paper-deep"
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={1.75} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Tab Body */}
      <main className={billingTable ? "mt-6 print:hidden" : "mt-6"}>
        {tab === "counter" && (
          <LiveCounterTab
            settings={settings}
            tables={tables}
            orders={orders}
            onRefresh={refreshDashboard}
            onOpenBillingModal={(t) => setBillingTable(t)}
          />
        )}
        {tab === "kitchen" && (
          <KitchenQueueView
            cafeName={settings.cafe_name}
            currencySymbol={settings.currency_symbol}
            initialTables={tables}
            initialOrders={orders}
            embedded
          />
        )}
        {tab === "menu" && (
          <MenuManagerTab
            settings={settings}
            categories={categories}
            items={items}
            addons={addons}
            onRefresh={refreshDashboard}
          />
        )}
        {tab === "qr" && <QrNfcTab cafeName={settings.cafe_name} />}
        {tab === "settings" && (
          <SettingsTab settings={settings} onRefresh={refreshDashboard} />
        )}
      </main>

      <BillingInvoiceModal
        key={billingTable?.table_code ?? "closed"}
        table={billingTable}
        orders={orders}
        menuItems={items}
        settings={settings}
        onClose={() => setBillingTable(null)}
        onSettled={refreshDashboard}
      />
    </div>
  );
}

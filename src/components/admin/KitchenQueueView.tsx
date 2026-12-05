"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  BellRing,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Utensils,
  Volume2,
  VolumeX,
} from "lucide-react";
import { playNewOrderChime } from "@/lib/counter-sound";
import { hapticSuccess, hapticTap } from "@/lib/haptics";
import { SPRING_SNAPPY } from "@/lib/motion";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { LiveOrder, LiveTableAdminView, OrderStatus } from "@/types/cafe";

interface KitchenQueueViewProps {
  cafeName: string;
  currencySymbol: string;
  initialTables: LiveTableAdminView[];
  initialOrders: LiveOrder[];
  embedded?: boolean;
}

type QueueFilter = "active" | "received" | "served" | "all";

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  received: "preparing",
  preparing: "ready",
  ready: "served",
  served: null,
};

const NEXT_STATUS_LABEL: Record<OrderStatus, string> = {
  received: "Start Preparing",
  preparing: "Mark Ready",
  ready: "Mark Served",
  served: "Completed",
};

function formatElapsed(createdAt: string, nowMs: number): {
  label: string;
  minutes: number;
} {
  const diffSec = Math.max(
    0,
    Math.floor((nowMs - new Date(createdAt).getTime()) / 1000)
  );
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return { label: `${hrs}h ${remMins}m`, minutes: mins };
  }
  return {
    label: `${mins}m ${String(secs).padStart(2, "0")}s`,
    minutes: mins,
  };
}

function formatStartTime(createdAt: string): string {
  try {
    return new Date(createdAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function KitchenQueueView({
  cafeName,
  currencySymbol,
  initialTables,
  initialOrders,
  embedded = false,
}: KitchenQueueViewProps) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const [orders, setOrders] = useState<LiveOrder[]>(initialOrders);
  const [tables, setTables] = useState<LiveTableAdminView[]>(initialTables);
  const [filter, setFilter] = useState<QueueFilter>("active");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const knownOrderIdsRef = useRef<Set<string>>(
    new Set(initialOrders.map((o) => o.id))
  );

  // Live 1-second timer for order elapsed durations
  useEffect(() => {
    const tick = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(tick);
  }, []);

  const refreshQueue = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        router.refresh();
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as {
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
      setOrders(data.orders);
      setTables(data.tables);
    } catch {
      // Retry quietly on next poll
    }
  }, [router, soundEnabled]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    const channel = supabase
      ? supabase
          .channel("kitchen-queue-live")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "live_orders" },
            () => void refreshQueue()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "live_tables" },
            () => void refreshQueue()
          )
          .subscribe()
      : null;

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshQueue();
      }
    }, 3000);

    return () => {
      clearInterval(timer);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, [refreshQueue]);

  const handleAdvanceOrder = async (orderId: string, nextStatus: OrderStatus) => {
    hapticSuccess();
    setBusyOrderId(orderId);
    try {
      await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      await refreshQueue();
    } finally {
      setBusyOrderId(null);
    }
  };

  const counts = useMemo(() => {
    let received = 0;
    let preparing = 0;
    let ready = 0;
    let served = 0;
    for (const o of orders) {
      if (o.status === "received") received += 1;
      else if (o.status === "preparing") preparing += 1;
      else if (o.status === "ready") ready += 1;
      else if (o.status === "served") served += 1;
    }
    return {
      received,
      preparing,
      ready,
      served,
      active: received + preparing + ready,
      all: orders.length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const list =
      filter === "active"
        ? orders.filter((o) => o.status !== "served")
        : filter === "received"
          ? orders.filter((o) => o.status === "received")
          : filter === "served"
            ? orders.filter((o) => o.status === "served")
            : orders;

    return [...list].sort((a, b) => {
      if (a.status === "served" && b.status !== "served") return 1;
      if (a.status !== "served" && b.status === "served") return -1;
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    });
  }, [filter, orders]);

  const activeTables = tables.filter((t) => t.status !== "free");

  return (
    <div
      className={
        embedded ? "space-y-4" : "mx-auto min-h-dvh max-w-6xl px-4 py-6 sm:px-6"
      }
    >
      {/* Header (only when standalone) */}
      {!embedded && (
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-espresso/15 pb-4">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              onClick={() => hapticTap()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-espresso/20 bg-card px-3.5 text-xs font-semibold text-espresso hover:bg-paper-deep"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.85} />
              Counter Desk
            </Link>
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-sage">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sage" />
                Live Kitchen Display · {cafeName}
              </span>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-espresso">
                Live Kitchen Queue ({counts.active})
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              hapticTap();
              setSoundEnabled((v) => !v);
            }}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-espresso/20 bg-card px-4 text-xs font-semibold text-espresso hover:bg-paper-deep"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-sage" strokeWidth={1.75} />
            ) : (
              <VolumeX className="h-4 w-4 text-crumb" strokeWidth={1.75} />
            )}
            {soundEnabled ? "Chime ON" : "Muted"}
          </button>
        </header>
      )}

      {/* 4 Status Metrics */}
      <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-terracotta/25 bg-terracotta/8 p-4">
          <span className="font-mono text-[11px] uppercase tracking-wider text-terracotta">
            Pending
          </span>
          <p className="mt-1 font-display text-3xl font-semibold text-espresso tabular-nums">
            {counts.received}
          </p>
        </div>
        <div className="rounded-2xl border border-saffron/35 bg-saffron/15 p-4">
          <span className="font-mono text-[11px] uppercase tracking-wider text-roast">
            Preparing
          </span>
          <p className="mt-1 font-display text-3xl font-semibold text-espresso tabular-nums">
            {counts.preparing}
          </p>
        </div>
        <div className="rounded-2xl border border-sage/30 bg-sage/12 p-4">
          <span className="font-mono text-[11px] uppercase tracking-wider text-sage">
            Ready to Serve
          </span>
          <p className="mt-1 font-display text-3xl font-semibold text-espresso tabular-nums">
            {counts.ready}
          </p>
        </div>
        <div className="rounded-2xl border border-espresso/15 bg-card p-4">
          <span className="font-mono text-[11px] uppercase tracking-wider text-crumb">
            Completed
          </span>
          <p className="mt-1 font-display text-3xl font-semibold text-espresso tabular-nums">
            {counts.served}
          </p>
        </div>
      </section>

      {/* Active Tables Strip */}
      {activeTables.length > 0 && (
        <section className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-espresso/12 bg-paper-deep/55 px-4 py-2.5">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-roast">
            Active Tables:
          </span>
          {activeTables.map((t) => (
            <span
              key={t.table_code}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold ${
                t.status === "bill_pending"
                  ? "bg-saffron/25 text-espresso"
                  : "bg-card text-espresso border border-espresso/15"
              }`}
            >
              {t.table_code}
              <span className="text-crumb">·</span>
              <span>{t.active_orders_count} orders</span>
            </span>
          ))}
        </section>
      )}

      {/* Filter Tabs */}
      <nav className="mt-5 flex flex-wrap gap-2">
        {(
          [
            { key: "active", label: `Pending & Active (${counts.active})` },
            { key: "received", label: `New / Pending (${counts.received})` },
            { key: "served", label: `Completed (${counts.served})` },
            { key: "all", label: `All Orders (${counts.all})` },
          ] as const
        ).map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                hapticTap();
                setFilter(tab.key);
              }}
              className={`min-h-10 rounded-full px-4 text-xs font-semibold transition-colors ${
                active
                  ? "bg-espresso text-card"
                  : "border border-espresso/15 bg-card text-espresso hover:bg-paper-deep"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Orders Grid */}
      <main className="mt-5">
        {filteredOrders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-espresso/20 bg-paper-deep/40 p-12 text-center">
            <ChefHat
              className="mx-auto mb-2.5 h-8 w-8 text-crumb"
              strokeWidth={1.6}
            />
            <p className="font-display text-xl font-medium text-espresso">
              {filter === "served"
                ? "No completed orders yet."
                : "Kitchen queue is clear."}
            </p>
            <p className="mt-1 text-xs text-roast">
              New table orders appear here live with start time and timer.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredOrders.map((order) => {
              const nextStatus = NEXT_STATUS[order.status];
              const elapsed = formatElapsed(order.created_at, nowMs);
              const timerTone =
                order.status === "served"
                  ? "bg-paper-deep text-crumb"
                  : elapsed.minutes >= 15
                    ? "bg-terracotta/15 text-terracotta"
                    : elapsed.minutes >= 8
                      ? "bg-saffron/25 text-espresso"
                      : "bg-paper-deep text-roast";

              return (
                <article
                  key={order.id}
                  className={`card-paper flex flex-col justify-between rounded-2xl p-4 ${
                    order.status === "received"
                      ? "border-terracotta/55 bg-terracotta/5"
                      : order.status === "served"
                        ? "opacity-75"
                        : ""
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-espresso px-2.5 py-1 font-mono text-xs font-bold text-card">
                          {order.table_code}
                        </span>
                        <div>
                          <span className="block font-mono text-xs font-semibold text-espresso">
                            Order #{order.order_number}
                          </span>
                          <span className="block font-mono text-[10px] text-crumb">
                            Started {formatStartTime(order.created_at)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold capitalize ${
                            order.status === "served"
                              ? "bg-sage/15 text-sage"
                              : order.status === "ready"
                                ? "bg-sage text-card"
                                : order.status === "preparing"
                                  ? "bg-saffron/30 text-espresso"
                                  : "bg-terracotta text-card"
                          }`}
                        >
                          {order.status === "preparing" ? (
                            <Flame className="h-3 w-3" strokeWidth={2} />
                          ) : order.status === "ready" || order.status === "served" ? (
                            <Utensils className="h-3 w-3" strokeWidth={2} />
                          ) : (
                            <BellRing className="h-3 w-3" strokeWidth={2} />
                          )}
                          {order.status === "received" ? "Pending" : order.status}
                        </span>

                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${timerTone}`}
                        >
                          <Clock className="h-2.5 w-2.5" strokeWidth={2} />
                          {order.status === "served"
                            ? "Done"
                            : elapsed.label}
                        </span>
                      </div>
                    </div>

                    <ul className="mt-3 space-y-2 border-t border-espresso/10 pt-3 text-sm">
                      {order.items_snapshot.map((line, idx) => (
                        <li key={`${order.id}-${idx}`}>
                          <div className="flex justify-between gap-2">
                            <span>
                              <strong className="font-mono text-terracotta">
                                {line.quantity}×{" "}
                              </strong>
                              <span className="font-semibold text-espresso">
                                {line.name}
                              </span>
                            </span>
                            <span className="font-mono text-xs text-roast tabular-nums">
                              {currencySymbol}
                              {line.line_total}
                            </span>
                          </div>
                          {line.addons.length > 0 && (
                            <p className="pl-5 text-xs text-roast">
                              + {line.addons.map((a) => a.name).join(", ")}
                            </p>
                          )}
                          {line.special_instructions && (
                            <p className="mt-0.5 pl-5 text-xs font-medium text-terracotta">
                              Note: &ldquo;{line.special_instructions}&rdquo;
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>

                    {order.notes && (
                      <p className="mt-2.5 rounded-xl bg-paper-deep/75 px-3 py-1.5 text-xs font-medium text-espresso">
                        Table note: {order.notes}
                      </p>
                    )}
                  </div>

                  {nextStatus && (
                    <motion.button
                      type="button"
                      disabled={busyOrderId === order.id}
                      whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => handleAdvanceOrder(order.id, nextStatus)}
                      className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-espresso px-4 text-xs font-semibold text-card hover:bg-terracotta disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                      {NEXT_STATUS_LABEL[order.status]}
                    </motion.button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  BellRing,
  CheckCircle2,
  ChefHat,
  Flame,
  KeyRound,
  LockKeyhole,
  Receipt,
  RefreshCw,
  Unlock,
  Utensils,
} from "lucide-react";
import { SPRING_SNAPPY } from "@/lib/motion";
import type {
  CafeSettings,
  LiveOrder,
  LiveTableAdminView,
  OrderStatus,
} from "@/types/cafe";

interface LiveCounterTabProps {
  settings: CafeSettings;
  tables: LiveTableAdminView[];
  orders: LiveOrder[];
  onRefresh: () => Promise<void>;
  onOpenBillingModal: (table: LiveTableAdminView) => void;
}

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
  served: "Served",
};

export function LiveCounterTab({
  settings,
  tables,
  orders,
  onRefresh,
  onOpenBillingModal,
}: LiveCounterTabProps) {
  const prefersReduced = useReducedMotion();
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const handleToggleGlobalPin = async () => {
    setBusyKey("global-pin");
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ require_pin: !settings.require_pin }),
    });
    await onRefresh();
    setBusyKey(null);
  };

  const handleRegeneratePin = async (tableCode: string) => {
    setBusyKey(`pin-${tableCode}`);
    await fetch(`/api/admin/tables/${tableCode}/pin`, { method: "POST" });
    await onRefresh();
    setBusyKey(null);
  };

  const handleAdvanceOrder = async (orderId: string, nextStatus: OrderStatus) => {
    setBusyKey(`order-${orderId}`);
    await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await onRefresh();
    setBusyKey(null);
  };

  const activeOrders = orders.filter((o) => o.status !== "served");
  const servedOrders = orders.filter((o) => o.status === "served");

  return (
    <div className="space-y-7">
      {/* Top Counter Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-espresso/15 bg-card p-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-crumb">
            Table Access Control
          </p>
          <p className="text-sm font-medium text-espresso">
            {settings.require_pin
              ? "Table PIN is ON — guests enter today's 4-digit PIN."
              : "Table PIN is OFF — QR/NFC scans open the menu directly."}
          </p>
        </div>

        <button
          type="button"
          disabled={busyKey === "global-pin"}
          onClick={handleToggleGlobalPin}
          className={`inline-flex min-h-12 items-center gap-2 rounded-full px-5 text-xs font-semibold transition-colors ${
            settings.require_pin
              ? "bg-terracotta text-card hover:bg-terracotta-press"
              : "border border-espresso/20 bg-paper text-espresso hover:bg-paper-deep"
          }`}
        >
          <KeyRound className="h-4 w-4" strokeWidth={1.75} />
          {settings.require_pin ? "PIN Gate: ON" : "PIN Gate: OFF"}
        </button>
      </div>

      {/* 8-Table Live Grid */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-espresso">
            Floor Tables (T1–T{settings.table_count})
          </h2>
          <span className="font-mono text-xs text-roast">
            {tables.filter((t) => t.status !== "free").length} occupied
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {tables.map((table) => {
            const isOccupied = table.status !== "free";
            const isBillPending = table.status === "bill_pending";

            return (
              <div
                key={table.table_code}
                className={`card-paper flex flex-col justify-between rounded-2xl p-4 ${
                  table.is_locked
                    ? "border-bordeaux/50 bg-bordeaux/5"
                    : isBillPending
                      ? "border-saffron bg-saffron/8"
                      : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-lg font-bold text-espresso">
                      {table.table_code}
                    </span>

                    {table.is_locked ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-bordeaux px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-card">
                        <LockKeyhole className="h-3 w-3" strokeWidth={2} />
                        Locked
                      </span>
                    ) : isBillPending ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-saffron/25 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-espresso">
                        <BellRing className="h-3 w-3 text-terracotta" strokeWidth={2} />
                        Bill Pending
                      </span>
                    ) : isOccupied ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sage/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-sage">
                        Occupied
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-paper-deep px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-crumb">
                        Free
                      </span>
                    )}
                  </div>

                  {/* Counter PIN Box */}
                  <div className="mt-3 flex items-center justify-between rounded-xl border border-espresso/12 bg-paper px-3 py-2">
                    <div>
                      <span className="block font-mono text-[10px] uppercase text-crumb">
                        Table PIN
                      </span>
                      <span className="font-mono text-lg font-bold tracking-[0.2em] text-espresso">
                        {table.pin_plain ?? "----"}
                      </span>
                    </div>

                    <motion.button
                      type="button"
                      disabled={busyKey === `pin-${table.table_code}`}
                      whileTap={prefersReduced ? undefined : { scale: 0.94 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => handleRegeneratePin(table.table_code)}
                      className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${
                        table.is_locked
                          ? "bg-bordeaux text-card"
                          : "border border-espresso/20 bg-card text-espresso hover:bg-paper-deep"
                      }`}
                    >
                      {table.is_locked ? (
                        <>
                          <Unlock className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Unlock
                        </>
                      ) : (
                        <>
                          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                          New PIN
                        </>
                      )}
                    </motion.button>
                  </div>

                  {table.wrong_attempts > 0 && !table.is_locked && (
                    <p className="mt-1.5 font-mono text-[11px] text-bordeaux">
                      {table.wrong_attempts} failed PIN{" "}
                      {table.wrong_attempts === 1 ? "try" : "tries"}
                    </p>
                  )}
                </div>

                {/* Running Total & Settle Bill */}
                <div className="mt-4 border-t border-espresso/10 pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-roast">
                      {table.active_orders_count}{" "}
                      {table.active_orders_count === 1 ? "ticket" : "tickets"}
                    </span>
                    <span className="font-mono text-sm font-bold tabular-nums text-espresso">
                      {settings.currency_symbol}
                      {table.running_total}
                    </span>
                  </div>

                  {isOccupied && (
                    <button
                      type="button"
                      onClick={() => onOpenBillingModal(table)}
                      className="mt-2.5 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-espresso px-3 text-xs font-semibold text-card hover:bg-terracotta"
                    >
                      <Receipt className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Bill &amp; Close Table
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Kitchen Order Queue */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-espresso">
            Live Kitchen Queue ({activeOrders.length})
          </h2>
          {servedOrders.length > 0 && (
            <span className="font-mono text-xs text-crumb">
              {servedOrders.length} served in active sessions
            </span>
          )}
        </div>

        {activeOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-espresso/20 bg-paper-deep/40 p-8 text-center">
            <ChefHat
              className="mx-auto mb-2 h-6 w-6 text-crumb"
              strokeWidth={1.6}
            />
            <p className="font-display text-lg font-medium text-espresso">
              Kitchen pass is clear.
            </p>
            <p className="mt-1 text-xs text-roast">
              New customer orders chime and appear here immediately.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {activeOrders.map((order) => {
              const nextStatus = NEXT_STATUS[order.status];
              return (
                <div
                  key={order.id}
                  className={`card-paper flex flex-col justify-between rounded-2xl p-4 ${
                    order.status === "received"
                      ? "border-terracotta/60 bg-terracotta/5"
                      : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-espresso px-2.5 py-1 font-mono text-xs font-bold text-card">
                          {order.table_code}
                        </span>
                        <span className="font-mono text-xs font-semibold text-roast">
                          Ticket #{order.order_number}
                        </span>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold capitalize ${
                          order.status === "ready"
                            ? "bg-sage text-card"
                            : order.status === "preparing"
                              ? "bg-saffron/25 text-espresso"
                              : "bg-terracotta text-card"
                        }`}
                      >
                        {order.status === "preparing" ? (
                          <Flame className="h-3 w-3" strokeWidth={2} />
                        ) : order.status === "ready" ? (
                          <Utensils className="h-3 w-3" strokeWidth={2} />
                        ) : (
                          <BellRing className="h-3 w-3" strokeWidth={2} />
                        )}
                        {order.status}
                      </span>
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
                              {settings.currency_symbol}
                              {line.line_total}
                            </span>
                          </div>
                          {line.addons.length > 0 && (
                            <p className="pl-5 text-xs text-roast">
                              + {line.addons.map((a) => a.name).join(", ")}
                            </p>
                          )}
                          {line.special_instructions && (
                            <p className="pl-5 font-hand text-base text-terracotta">
                              &ldquo;{line.special_instructions}&rdquo;
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>

                    {order.notes && (
                      <p className="mt-2.5 rounded-xl bg-paper-deep/75 px-3 py-1.5 font-hand text-base text-espresso">
                        Counter note: {order.notes}
                      </p>
                    )}
                  </div>

                  {nextStatus && (
                    <motion.button
                      type="button"
                      disabled={busyKey === `order-${order.id}`}
                      whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => handleAdvanceOrder(order.id, nextStatus)}
                      className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-espresso px-4 text-xs font-semibold text-card hover:bg-terracotta disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                      {NEXT_STATUS_LABEL[order.status]}
                    </motion.button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

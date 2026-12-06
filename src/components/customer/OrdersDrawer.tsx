"use client";

import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { CheckCircle2, ChefHat, Flame, Receipt, Utensils, X } from "lucide-react";
import { AnimatedPrice } from "@/components/customer/AnimatedPrice";
import { hapticTap } from "@/lib/haptics";
import { CUSTOMER_UI_COPY, type CafeLanguage } from "@/lib/i18n";
import { localizeAddonName, localizeDishName } from "@/lib/menu-i18n-hi";
import { useBodyScrollLock } from "@/lib/use-body-scroll-lock";
import { EASE_CRAFT, REDUCED_TRANSITION, SPRING_HERO } from "@/lib/motion";
import type { BillSummary, LiveOrder, OrderStatus } from "@/types/cafe";

interface OrdersDrawerProps {
  open: boolean;
  tableCode: string;
  tableStatus: string;
  orders: LiveOrder[];
  billPreview: BillSummary;
  currencySymbol: string;
  language?: CafeLanguage;
  itemSlugById?: Map<string, string>;
  addonSlugById?: Map<string, string>;
  onClose: () => void;
  onRequestBill: () => Promise<void>;
}

const STATUS_KEYS: OrderStatus[] = ["received", "preparing", "ready", "served"];

function StatusBadge({
  status,
  language = "en",
}: {
  status: OrderStatus;
  language?: CafeLanguage;
}) {
  const ui = CUSTOMER_UI_COPY[language];
  if (status === "served") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-sage/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-sage">
        <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
        {ui.statusLabels.served}
      </span>
    );
  }
  if (status === "ready") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-sage px-2.5 py-1 font-mono text-[11px] font-semibold text-card">
        <Utensils className="h-3 w-3" strokeWidth={2} />
        {ui.readyExclamation}
      </span>
    );
  }
  if (status === "preparing") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-saffron/20 px-2.5 py-1 font-mono text-[11px] font-semibold text-espresso">
        <Flame className="h-3 w-3 text-terracotta" strokeWidth={2} />
        {ui.statusLabels.preparing}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-paper-deep px-2.5 py-1 font-mono text-[11px] font-semibold text-roast">
      <ChefHat className="h-3 w-3 text-terracotta" strokeWidth={2} />
      {ui.statusLabels.received}
    </span>
  );
}

export function OrdersDrawer({
  open,
  tableCode,
  tableStatus,
  orders,
  billPreview,
  currencySymbol,
  language = "en",
  itemSlugById,
  addonSlugById,
  onClose,
  onRequestBill,
}: OrdersDrawerProps) {
  const prefersReduced = useReducedMotion();
  useBodyScrollLock(open);
  const [requesting, setRequesting] = useState(false);
  const ui = CUSTOMER_UI_COPY[language];

  const handleBill = async () => {
    if (requesting) return;
    setRequesting(true);
    await onRequestBill();
    setRequesting(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex h-dvh items-end justify-center overflow-hidden sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Your orders for ${tableCode}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_CRAFT }}
            onClick={onClose}
            className="fixed inset-0 touch-none bg-espresso/50 backdrop-blur-[3px]"
          />

          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 48 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 48 }}
            transition={prefersReduced ? REDUCED_TRANSITION : SPRING_HERO}
            className="card-paper relative z-10 flex max-h-[90dvh] w-full max-w-md flex-col rounded-t-[28px] sm:rounded-[26px_22px_28px_20px] p-5 pb-7"
          >
            <div className="flex items-center justify-between border-b border-espresso/12 pb-3.5">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-terracotta">
                  {ui.liveStatusEyebrow(tableCode)}
                </span>
                <h2 className="font-display text-2xl font-semibold text-espresso">
                  {ui.yourOrdersTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close orders tracker"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 bg-paper text-espresso hover:bg-paper-deep"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="my-4 flex-1 space-y-3.5 overflow-y-auto overscroll-contain pr-1">
              {orders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-espresso/20 bg-paper-deep/45 p-7 text-center">
                  <Receipt
                    className="mx-auto mb-2 h-6 w-6 text-crumb"
                    strokeWidth={1.6}
                  />
                  <p className="font-display text-lg font-medium text-espresso">
                    {ui.noOrdersTitle}
                  </p>
                  <p className="mt-1 text-xs text-roast">
                    {ui.noOrdersBody}
                  </p>
                </div>
              ) : (
                orders.map((order) => {
                  const activeIndex = STATUS_KEYS.indexOf(order.status);

                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-espresso/15 bg-paper p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-espresso">
                          {ui.orderNumberPrefix(order.order_number)}
                        </span>
                        <StatusBadge status={order.status} language={language} />
                      </div>

                      {/* 4-Step Live Progress Bar */}
                      <div className="mt-3 grid grid-cols-4 gap-1.5">
                        {STATUS_KEYS.map((stepKey, idx) => {
                          const done = idx <= activeIndex;
                          return (
                            <div key={stepKey} className="space-y-1">
                              <div
                                className={`h-1.5 rounded-full transition-colors ${
                                  done
                                    ? order.status === "ready" ||
                                      order.status === "served"
                                      ? "bg-sage"
                                      : "bg-terracotta"
                                    : "bg-paper-deep"
                                }`}
                              />
                              <p
                                className={`text-center font-mono text-[10px] ${
                                  done
                                    ? "font-semibold text-espresso"
                                    : "text-crumb"
                                }`}
                              >
                                {ui.statusLabels[stepKey]}
                              </p>
                            </div>
                          );
                        })}
                      </div>

                      <div className="receipt-divider my-3" />

                      <ul className="space-y-1.5 text-sm">
                        {order.items_snapshot.map((line, i) => {
                          const dishSlug = itemSlugById?.get(line.menu_item_id) ?? "";
                          const displayName = localizeDishName(
                            dishSlug,
                            line.name,
                            language
                          );
                          return (
                          <li
                            key={`${order.id}-${i}`}
                            className="flex items-start justify-between gap-2"
                          >
                            <div>
                              <span className="font-mono text-xs font-semibold text-terracotta">
                                {line.quantity}×{" "}
                              </span>
                              <span className="font-medium text-espresso">
                                {displayName}
                              </span>
                              {line.addons.length > 0 && (
                                <p className="text-xs text-roast">
                                  +{" "}
                                  {line.addons
                                    .map((a) =>
                                      localizeAddonName(
                                        addonSlugById?.get(a.id) ?? "",
                                        a.name,
                                        language
                                      )
                                    )
                                    .join(", ")}
                                </p>
                              )}
                              {line.special_instructions && (
                                <p className="font-hand text-base text-terracotta">
                                  &ldquo;{line.special_instructions}&rdquo;
                                </p>
                              )}
                            </div>
                            <span className="font-mono text-xs font-semibold tabular-nums text-espresso">
                              {currencySymbol}
                              {line.line_total}
                            </span>
                          </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })
              )}
            </div>

            {/* Running Total & Actions */}
            <div className="space-y-3 border-t border-espresso/12 pt-3.5">
              {orders.length > 0 && (
                <div className="space-y-1 rounded-2xl bg-paper-deep/65 p-3.5 text-xs">
                  <div className="flex justify-between text-roast">
                    <span>{ui.itemsSubtotal}</span>
                    <span className="font-mono tabular-nums">
                      {currencySymbol}
                      {billPreview.subtotal}
                    </span>
                  </div>
                  {billPreview.gstRate > 0 && (
                    <div className="flex justify-between text-roast">
                      <span>{ui.gstLabel(billPreview.gstRate)}</span>
                      <span className="font-mono tabular-nums">
                        {currencySymbol}
                        {billPreview.gstAmount}
                      </span>
                    </div>
                  )}
                  <div className="receipt-divider my-1.5" />
                  <div className="flex items-center justify-between text-sm font-semibold text-espresso">
                    <span>{ui.totalBill}</span>
                    <AnimatedPrice
                      value={billPreview.grandTotal}
                      currencySymbol={currencySymbol}
                      className="font-display text-lg text-terracotta"
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onClose();
                  }}
                  className="flex min-h-12 flex-1 items-center justify-center rounded-full border border-espresso/20 bg-paper px-4 text-xs font-semibold text-espresso hover:bg-paper-deep"
                >
                  {ui.orderMore}
                </button>
                {orders.length > 0 && (
                  <button
                    type="button"
                    disabled={requesting || tableStatus === "bill_pending"}
                    onClick={handleBill}
                    className="flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-espresso px-4 text-xs font-semibold text-card disabled:opacity-65"
                  >
                    <Receipt className="h-3.5 w-3.5" strokeWidth={1.8} />
                    {tableStatus === "bill_pending"
                      ? ui.billRequested
                      : requesting
                        ? ui.sending
                        : ui.requestBill}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

"use client";

import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Minus, Plus, Send, Trash2, UtensilsCrossed, X } from "lucide-react";
import { AnimatedPrice } from "@/components/customer/AnimatedPrice";
import type { HydratedCartItem } from "@/lib/order-service";
import {
  EASE_CRAFT,
  REDUCED_TRANSITION,
  SPRING_HERO,
  SPRING_SNAPPY,
} from "@/lib/motion";
import { hapticTap } from "@/lib/haptics";
import { CUSTOMER_UI_COPY, type CafeLanguage } from "@/lib/i18n";
import { localizeAddonName, localizeDishName } from "@/lib/menu-i18n-hi";
import { useBodyScrollLock } from "@/lib/use-body-scroll-lock";

interface CartDrawerProps {
  open: boolean;
  tableCode: string;
  items: HydratedCartItem[];
  subtotal: number;
  currencySymbol: string;
  language?: CafeLanguage;
  itemSlugById?: Map<string, string>;
  onClose: () => void;
  onUpdateQty: (cartItemId: string, nextQty: number) => Promise<void>;
  onPlaceOrder: (notes: string) => Promise<{ ok: boolean; error?: string }>;
}

export function CartDrawer({
  open,
  tableCode,
  items,
  subtotal,
  currencySymbol,
  language = "en",
  itemSlugById,
  onClose,
  onUpdateQty,
  onPlaceOrder,
}: CartDrawerProps) {
  const prefersReduced = useReducedMotion();
  useBodyScrollLock(open);
  const ui = CUSTOMER_UI_COPY[language];
  const [orderNotes, setOrderNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleOrder = async () => {
    if (submitting || items.length === 0) return;
    setSubmitting(true);
    setErrorMsg(null);
    const res = await onPlaceOrder(orderNotes);
    setSubmitting(false);
    if (res.ok) {
      setOrderNotes("");
      onClose();
    } else if (res.error) {
      setErrorMsg(res.error);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex h-dvh items-end justify-center overflow-hidden sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Table ${tableCode} board`}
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
            className="card-paper relative z-10 flex max-h-[88dvh] w-full max-w-md flex-col rounded-t-[28px] sm:rounded-[26px_22px_28px_20px] p-5 pb-7"
          >
            <div className="flex items-center justify-between border-b border-espresso/12 pb-3.5">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-terracotta">
                  {ui.yourOrderEyebrow(tableCode)}
                </span>
                <h2 className="font-display text-2xl font-semibold text-espresso">
                  {ui.cartTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close order summary"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 bg-paper text-espresso hover:bg-paper-deep"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="my-4 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1">
              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-espresso/20 bg-paper-deep/45 p-8 text-center">
                  <UtensilsCrossed
                    className="mx-auto mb-2.5 h-7 w-7 text-crumb"
                    strokeWidth={1.6}
                  />
                  <p className="font-display text-lg font-medium text-espresso">
                    {ui.cartEmptyTitle}
                  </p>
                  <p className="mt-1 text-xs text-roast">
                    {ui.cartEmptyBody}
                  </p>
                </div>
              ) : (
                items.map((line) => {
                  const dishSlug = itemSlugById?.get(line.menu_item_id) ?? "";
                  const displayName = localizeDishName(
                    dishSlug,
                    line.item_name,
                    language
                  );
                  return (
                  <div
                    key={line.id}
                    className="rounded-2xl border border-espresso/12 bg-paper p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-base font-semibold text-espresso">
                          {displayName}
                        </p>
                        {line.addons.length > 0 && (
                          <p className="mt-0.5 text-xs text-roast">
                            +{" "}
                            {line.addons
                              .map((a) => localizeAddonName(a.slug, a.name, language))
                              .join(", ")}
                          </p>
                        )}
                        {line.special_instructions && (
                          <p className="mt-1 font-hand text-base text-terracotta">
                            &ldquo;{line.special_instructions}&rdquo;
                          </p>
                        )}
                        {!line.is_available_today && (
                          <p className="mt-1 font-mono text-[11px] font-medium text-bordeaux">
                            {ui.outOfStockRemove}
                          </p>
                        )}
                      </div>
                      <AnimatedPrice
                        value={line.line_total}
                        currencySymbol={currencySymbol}
                        className="font-mono text-sm font-semibold text-espresso"
                      />
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-espresso/18 bg-card p-0.5">
                        <motion.button
                          type="button"
                          whileTap={prefersReduced ? undefined : { scale: 0.88 }}
                          transition={SPRING_SNAPPY}
                          onClick={() => {
                            hapticTap();
                            void onUpdateQty(line.id, line.quantity - 1);
                          }}
                          aria-label={`Decrease ${line.item_name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-espresso hover:bg-paper-deep"
                        >
                          <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </motion.button>
                        <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums text-espresso">
                          {line.quantity}
                        </span>
                        <motion.button
                          type="button"
                          whileTap={prefersReduced ? undefined : { scale: 0.88 }}
                          transition={SPRING_SNAPPY}
                          onClick={() => {
                            hapticTap();
                            void onUpdateQty(line.id, line.quantity + 1);
                          }}
                          aria-label={`Increase ${line.item_name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-espresso hover:bg-paper-deep"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </motion.button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          hapticTap();
                          void onUpdateQty(line.id, 0);
                        }}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-crumb transition-colors hover:text-bordeaux"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {ui.remove}
                      </button>
                    </div>
                  </div>
                  );
                })
              )}
            </div>

            {items.length > 0 && (
              <div className="space-y-3 border-t border-espresso/12 pt-3.5">
                <div>
                  <label
                    htmlFor="table-order-note"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-crumb"
                  >
                    {ui.cookingNoteLabel}
                  </label>
                  <input
                    id="table-order-note"
                    type="text"
                    maxLength={240}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder={ui.cookingNotePlaceholder}
                    className="mt-1.5 w-full rounded-xl border border-dashed border-espresso/25 bg-paper px-3 py-2 text-sm text-espresso placeholder:text-crumb focus:border-terracotta focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <p className="rounded-xl bg-bordeaux/10 px-3 py-2 text-xs font-medium text-bordeaux">
                    {errorMsg}
                  </p>
                )}

                <div className="flex items-center justify-between text-sm">
                  <span className="text-roast">{ui.subtotalBeforeGst}</span>
                  <AnimatedPrice
                    value={subtotal}
                    currencySymbol={currencySymbol}
                    className="font-display text-xl font-semibold text-espresso"
                  />
                </div>

                <motion.button
                  type="button"
                  disabled={submitting}
                  whileTap={
                    prefersReduced
                      ? undefined
                      : { scaleX: 1.06, scaleY: 0.91 }
                  }
                  transition={SPRING_SNAPPY}
                  onClick={handleOrder}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-terracotta px-5 text-sm font-semibold text-card hover:bg-terracotta-press disabled:opacity-60"
                >
                  <Send className="h-4 w-4" strokeWidth={1.75} />
                  {submitting ? ui.sending : ui.confirmOrder}
                </motion.button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

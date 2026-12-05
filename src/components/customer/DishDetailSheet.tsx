"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Check, Clock, Minus, Plus, X } from "lucide-react";
import { AnimatedPrice } from "@/components/customer/AnimatedPrice";
import { DishStagePreview } from "@/components/customer/DishStagePreview";
import {
  EASE_CRAFT,
  REDUCED_TRANSITION,
  SPRING_BOUNCY,
  SPRING_HERO,
  SPRING_SNAPPY,
} from "@/lib/motion";
import type { MenuAddon, MenuItem } from "@/types/cafe";

interface DishDetailSheetProps {
  item: MenuItem | null;
  currencySymbol: string;
  onClose: () => void;
  onAddToCart: (params: {
    item: MenuItem;
    quantity: number;
    selectedAddonIds: string[];
    specialInstructions: string;
    sourceRect: DOMRect | null;
  }) => Promise<boolean>;
}

export function DishDetailSheet({
  item,
  currencySymbol,
  onClose,
  onAddToCart,
}: DishDetailSheetProps) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  return (
    <AnimatePresence>
      {item && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={item.name}
        >
          {/* Staging the Focus: warm blurred espresso scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE_CRAFT }}
            onClick={onClose}
            className="fixed inset-0 bg-espresso/45 backdrop-blur-[3px]"
          />

          <motion.div
            key={item.id}
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 42, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 36, scale: 0.96 }
            }
            transition={prefersReduced ? REDUCED_TRANSITION : SPRING_HERO}
            className="card-paper relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] sm:rounded-[26px_22px_28px_20px] p-5 pb-7"
          >
            <DishDetailBody
              item={item}
              currencySymbol={currencySymbol}
              onClose={onClose}
              onAddToCart={onAddToCart}
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function DishDetailBody({
  item,
  currencySymbol,
  onClose,
  onAddToCart,
}: {
  item: MenuItem;
  currencySymbol: string;
  onClose: () => void;
  onAddToCart: DishDetailSheetProps["onAddToCart"];
}) {
  const prefersReduced = useReducedMotion();
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);

  const selectedAddons: MenuAddon[] = useMemo(() => {
    const addons = item.addons ?? [];
    const selectedSet = new Set(selectedAddonIds);
    return addons.filter((a) => selectedSet.has(a.id));
  }, [item, selectedAddonIds]);

  const totalUnitPrice = useMemo(() => {
    const addonsSum = selectedAddons.reduce((sum, a) => sum + a.price, 0);
    return (item.base_price + addonsSum) * quantity;
  }, [item, quantity, selectedAddons]);

  const toggleAddon = (addonId: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId)
        ? prev.filter((id) => id !== addonId)
        : [...prev, addonId]
    );
  };

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    const rect = ctaRef.current?.getBoundingClientRect() ?? null;
    const ok = await onAddToCart({
      item,
      quantity,
      selectedAddonIds,
      specialInstructions: notes,
      sourceRect: rect,
    });
    setSubmitting(false);
    if (ok) {
      setJustAdded(true);
      setTimeout(() => {
        onClose();
      }, prefersReduced ? 150 : 420);
    } else {
      setErrorMsg("Could not add to board—please check availability.");
    }
  };

  return (
    <>
      {/* Header & Close */}
      <div className="mb-3 flex items-center justify-between">
        <div className="inline-flex items-center gap-2 rounded-full border border-espresso/15 bg-paper-deep px-3 py-1 font-mono text-[11px] text-roast">
          <Clock className="h-3 w-3 text-terracotta" strokeWidth={1.75} />
          ~{item.prep_time_mins} min
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dish preview"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 bg-paper text-espresso transition-colors hover:bg-paper-deep"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Spotlighted Dish Stage */}
      <DishStagePreview
        item={item}
        selectedAddons={selectedAddons}
        size="hero"
      />

      {/* Dish Info */}
      <div className="mt-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold leading-tight text-espresso">
            {item.name}
          </h2>
          <AnimatedPrice
            value={item.base_price}
            currencySymbol={currencySymbol}
            className="shrink-0 font-display text-xl font-semibold text-terracotta"
          />
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-roast">
          {item.description}
        </p>
        {item.tasting_note && (
          <p className="mt-1.5 font-mono text-[11px] text-crumb">
            {item.tasting_note}
          </p>
        )}
      </div>

      {/* Staging the Focus: Add-ons arrive slightly after model settles */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          delay: prefersReduced ? 0 : 0.16,
          duration: 0.28,
          ease: EASE_CRAFT,
        }}
        className="mt-5 space-y-5"
      >
        {item.addons && item.addons.length > 0 && (
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-crumb">
              Craft Your Plate
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2">
              {item.addons
                .filter((a) => a.is_available)
                .map((addon) => {
                  const checked = selectedAddonIds.includes(addon.id);
                  return (
                    <motion.button
                      key={addon.id}
                      type="button"
                      whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => toggleAddon(addon.id)}
                      className={`flex min-h-11 items-center justify-between rounded-2xl border px-3.5 py-2 text-left transition-colors ${
                        checked
                          ? "border-terracotta bg-terracotta/10 text-espresso"
                          : "border-espresso/15 bg-paper text-roast hover:bg-paper-deep/60"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-sm font-medium">
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                            checked
                              ? "border-terracotta bg-terracotta text-card"
                              : "border-espresso/25 bg-card"
                          }`}
                        >
                          {checked && (
                            <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                          )}
                        </span>
                        {addon.name}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-espresso">
                        +{currencySymbol}
                        {addon.price}
                      </span>
                    </motion.button>
                  );
                })}
            </div>
          </div>
        )}

        {/* Handwritten Kitchen Note */}
        <div>
          <label
            htmlFor="dish-special-note"
            className="block font-hand text-xl leading-none text-terracotta"
          >
            Kitchen note (optional)
          </label>
          <input
            id="dish-special-note"
            type="text"
            maxLength={240}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., extra crisp edge, light ice, no garlic..."
            className="mt-1.5 w-full rounded-xl border border-dashed border-espresso/25 bg-paper px-3.5 py-2.5 text-sm text-espresso placeholder:text-crumb focus:border-terracotta focus:outline-none"
          />
        </div>

        {errorMsg && (
          <p className="text-xs font-medium text-bordeaux">{errorMsg}</p>
        )}

        {/* Quantity Stepper + Add CTA */}
        <div className="flex items-center gap-3 pt-1">
          <div className="flex items-center rounded-full border border-espresso/20 bg-paper p-1">
            <motion.button
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.88 }}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="flex h-10 w-10 items-center justify-center rounded-full text-espresso hover:bg-paper-deep"
            >
              <Minus className="h-4 w-4" strokeWidth={1.75} />
            </motion.button>
            <span className="w-7 text-center font-mono text-sm font-semibold tabular-nums text-espresso">
              {quantity}
            </span>
            <motion.button
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.88 }}
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              aria-label="Increase quantity"
              className="flex h-10 w-10 items-center justify-center rounded-full text-espresso hover:bg-paper-deep"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
            </motion.button>
          </div>

          <motion.button
            ref={ctaRef}
            type="button"
            disabled={submitting || justAdded}
            whileTap={
              prefersReduced ? undefined : { scaleX: 1.07, scaleY: 0.9 }
            }
            animate={
              justAdded && !prefersReduced
                ? { scale: [1, 1.06, 0.97, 1] }
                : undefined
            }
            transition={
              justAdded ? { duration: 0.32, ease: EASE_CRAFT } : SPRING_SNAPPY
            }
            onClick={handleConfirm}
            className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-card transition-colors ${
              justAdded ? "bg-sage" : "bg-terracotta hover:bg-terracotta-press"
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" strokeWidth={2.2} />
                Added!
              </>
            ) : submitting ? (
              "Adding to board..."
            ) : (
              <>
                <span>Add to Board ·</span>
                <AnimatedPrice
                  value={totalUnitPrice}
                  currencySymbol={currencySymbol}
                />
              </>
            )}
          </motion.button>
        </div>
      </motion.div>
    </>
  );
}

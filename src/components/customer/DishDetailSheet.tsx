"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Check, Clock, Minus, Plus, X } from "lucide-react";
import { AnimatedPrice } from "@/components/customer/AnimatedPrice";
import { DishStagePreview } from "@/components/customer/DishStagePreview";
import { DishTasteSummary } from "@/components/customer/DishTasteSummary";
import {
  getDishStyleChoice,
  splitDishAddons,
} from "@/lib/dish-variants";
import { CUSTOMER_UI_COPY, type CafeLanguage } from "@/lib/i18n";
import {
  localizeAddonName,
  localizeDishDescription,
  localizeDishName,
} from "@/lib/menu-i18n-hi";
import { useBodyScrollLock } from "@/lib/use-body-scroll-lock";
import { hapticError, hapticSuccess, hapticTap, hapticToggle } from "@/lib/haptics";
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
  vegOnly?: boolean;
  language?: CafeLanguage;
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
  vegOnly = false,
  language = "en",
  onClose,
  onAddToCart,
}: DishDetailSheetProps) {
  const prefersReduced = useReducedMotion();
  useBodyScrollLock(Boolean(item));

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
          className="fixed inset-0 z-50 flex h-dvh items-end justify-center overflow-hidden sm:items-center sm:p-4"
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
            className="fixed inset-0 touch-none bg-espresso/50 backdrop-blur-[3px]"
          />

          <motion.div
            key={item.id}
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 48 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 48 }
            }
            transition={prefersReduced ? REDUCED_TRANSITION : SPRING_HERO}
            className="card-paper relative z-10 flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] sm:rounded-3xl"
          >
            <DishDetailBody
              item={item}
              currencySymbol={currencySymbol}
              vegOnly={vegOnly}
              language={language}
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
  vegOnly,
  language,
  onClose,
  onAddToCart,
}: {
  item: MenuItem;
  currencySymbol: string;
  vegOnly: boolean;
  language: CafeLanguage;
  onClose: () => void;
  onAddToCart: DishDetailSheetProps["onAddToCart"];
}) {
  const prefersReduced = useReducedMotion();
  const ui = CUSTOMER_UI_COPY[language];
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [selectedStyle, setSelectedStyle] = useState<string>(() => {
    const choice = getDishStyleChoice(item, language);
    return choice ? choice.options[0] : "";
  });
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);

  const { sizeUpgrades, proteinUpgrades, extraAddons } = useMemo(
    () => splitDishAddons(item),
    [item]
  );
  const styleChoice = useMemo(
    () => getDishStyleChoice(item, language),
    [item, language]
  );

  const selectedAddons: MenuAddon[] = useMemo(() => {
    const addons = item.addons ?? [];
    const selectedSet = new Set(selectedAddonIds);
    return addons.filter((a) => selectedSet.has(a.id));
  }, [item, selectedAddonIds]);

  const unitPrice = useMemo(() => {
    const addonsSum = selectedAddons.reduce((sum, a) => sum + a.price, 0);
    return item.base_price + addonsSum;
  }, [item, selectedAddons]);

  const totalUnitPrice = useMemo(
    () => unitPrice * quantity,
    [unitPrice, quantity]
  );

  const selectExclusiveGroup = (groupIds: string[], chosenId: string | null) => {
    hapticToggle();
    const removeSet = new Set(groupIds);
    setSelectedAddonIds((prev) => {
      const filtered = prev.filter((id) => !removeSet.has(id));
      return chosenId ? [...filtered, chosenId] : filtered;
    });
  };

  const toggleAddon = (addonId: string) => {
    hapticToggle();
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
    const trimmedNotes = notes.trim();
    const combinedNotes = selectedStyle
      ? trimmedNotes
        ? `${selectedStyle} · ${trimmedNotes}`
        : selectedStyle
      : trimmedNotes;

    const rect = ctaRef.current?.getBoundingClientRect() ?? null;
    const ok = await onAddToCart({
      item,
      quantity,
      selectedAddonIds,
      specialInstructions: combinedNotes,
      sourceRect: rect,
    });
    setSubmitting(false);
    if (ok) {
      hapticSuccess();
      setJustAdded(true);
      setTimeout(() => {
        onClose();
      }, prefersReduced ? 90 : 200);
    } else {
      hapticError();
      setErrorMsg(ui.couldNotAddItem);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Header & Close */}
      <div className="flex shrink-0 items-center justify-between border-b border-espresso/10 px-5 pt-4 pb-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-espresso/15 bg-paper-deep px-3 py-1 font-mono text-[11px] text-roast">
          <Clock className="h-3 w-3 text-terracotta" strokeWidth={1.75} />
          {ui.minutesApprox(item.prep_time_mins)}
        </div>
        <button
          type="button"
          onClick={() => {
            hapticTap();
            onClose();
          }}
          aria-label="Close dish preview"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 bg-paper text-espresso transition-colors hover:bg-paper-deep"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-5">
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
              {localizeDishName(item.slug, item.name, language)}
            </h2>
            <AnimatedPrice
              value={unitPrice}
              currencySymbol={currencySymbol}
              className="shrink-0 font-display text-xl font-semibold text-terracotta"
            />
          </div>
          <DishTasteSummary
            description={localizeDishDescription(
              item.slug,
              item.description,
              language
            )}
            tastingNote={item.tasting_note}
            language={language}
          />
        </div>

        {/* Add-ons & Special Note */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: prefersReduced ? 0 : 0.12,
            duration: 0.24,
            ease: EASE_CRAFT,
          }}
          className="mt-5 space-y-5"
        >
          {/* Size Selection (8" Regular vs 11" Large Pizza) */}
          {sizeUpgrades.length > 0 && (
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-crumb">
                {ui.chooseSize}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    selectExclusiveGroup(
                      sizeUpgrades.map((s) => s.id),
                      null
                    )
                  }
                  className={`flex min-h-12 flex-col items-start justify-center rounded-2xl border px-3.5 py-2 text-left transition-colors ${
                    sizeUpgrades.every((s) => !selectedAddonIds.includes(s.id))
                      ? "border-terracotta bg-terracotta/10 text-espresso"
                      : "border-espresso/15 bg-paper text-roast"
                  }`}
                >
                  <span className="text-sm font-semibold">{ui.sizeRegular}</span>
                  <span className="font-mono text-xs text-crumb">
                    {currencySymbol}
                    {item.base_price}
                  </span>
                </button>
                {sizeUpgrades.map((size) => {
                  const active = selectedAddonIds.includes(size.id);
                  return (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() =>
                        selectExclusiveGroup(
                          sizeUpgrades.map((s) => s.id),
                          size.id
                        )
                      }
                      className={`flex min-h-12 flex-col items-start justify-center rounded-2xl border px-3.5 py-2 text-left transition-colors ${
                        active
                          ? "border-terracotta bg-terracotta/10 text-espresso"
                          : "border-espresso/15 bg-paper text-roast"
                      }`}
                    >
                      <span className="text-sm font-semibold">{ui.sizeLarge}</span>
                      <span className="font-mono text-xs text-terracotta">
                        {currencySymbol}
                        {item.base_price + size.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Protein / Base Variant Selector (Veg vs Chicken vs Seafood) */}
          {!vegOnly && proteinUpgrades.length > 0 && (
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-crumb">
                {proteinUpgrades.some((p) => p.slug.includes("seafood"))
                  ? ui.chooseVegNonVegSeafood
                  : ui.chooseVegNonVeg}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    selectExclusiveGroup(
                      proteinUpgrades.map((p) => p.id),
                      null
                    )
                  }
                  className={`flex min-h-11 flex-1 flex-col items-center justify-center rounded-2xl border px-3 py-2 text-center transition-colors ${
                    proteinUpgrades.every((p) => !selectedAddonIds.includes(p.id))
                      ? "border-terracotta bg-terracotta/10 text-espresso"
                      : "border-espresso/15 bg-paper text-roast"
                  }`}
                >
                  <span className="text-xs font-semibold">{ui.vegOption}</span>
                  <span className="font-mono text-[11px] text-crumb">
                    {currencySymbol}
                    {item.base_price}
                  </span>
                </button>
                {proteinUpgrades.map((prot) => {
                  const active = selectedAddonIds.includes(prot.id);
                  const shortName = prot.slug.includes("seafood")
                    ? ui.seafoodOption
                    : ui.chickenOption;
                  return (
                    <button
                      key={prot.id}
                      type="button"
                      onClick={() =>
                        selectExclusiveGroup(
                          proteinUpgrades.map((p) => p.id),
                          prot.id
                        )
                      }
                      className={`flex min-h-11 flex-1 flex-col items-center justify-center rounded-2xl border px-3 py-2 text-center transition-colors ${
                        active
                          ? "border-terracotta bg-terracotta/10 text-espresso"
                          : "border-espresso/15 bg-paper text-roast"
                      }`}
                    >
                      <span className="text-xs font-semibold">{shortName}</span>
                      <span className="font-mono text-[11px] text-terracotta">
                        {currencySymbol}
                        {item.base_price + prot.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Preparation Style Chips (Rice vs Noodles, Curry type, Spice) */}
          {styleChoice && (
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-crumb">
                {styleChoice.label}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {styleChoice.localizedOptions.map((opt) => {
                  const active = selectedStyle === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        hapticTap();
                        setSelectedStyle(opt.value);
                      }}
                      className={`min-h-10 rounded-full border px-4 text-xs font-semibold transition-colors ${
                        active
                          ? "border-espresso bg-espresso text-card"
                          : "border-espresso/20 bg-paper text-espresso hover:bg-paper-deep"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {extraAddons.length > 0 && (
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-crumb">
                {ui.extraToppingsHeading}
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2">
                {extraAddons.map((addon) => {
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
                        {localizeAddonName(addon.slug, addon.name, language)}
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

          {/* Kitchen Note */}
          <div>
            <label
              htmlFor="dish-special-note"
              className="block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-crumb"
            >
              {ui.specialNoteLabel}
            </label>
            <input
              id="dish-special-note"
              type="text"
              maxLength={240}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={ui.specialNotePlaceholder}
              className="mt-1.5 w-full rounded-xl border border-dashed border-espresso/25 bg-paper px-3.5 py-2.5 text-sm text-espresso placeholder:text-crumb focus:border-terracotta focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-bordeaux">{errorMsg}</p>
          )}
        </motion.div>
      </div>

      {/* Sticky Bottom Footer: Quantity + Add to Order always visible */}
      <div className="shrink-0 border-t border-espresso/12 bg-card/95 px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-full border border-espresso/20 bg-paper p-1">
            <motion.button
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.88 }}
              onClick={() => {
                hapticTap();
                setQuantity((q) => Math.max(1, q - 1));
              }}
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
              onClick={() => {
                hapticTap();
                setQuantity((q) => Math.min(20, q + 1));
              }}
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
            className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-card shadow-sm transition-colors ${
              justAdded ? "bg-sage" : "bg-terracotta hover:bg-terracotta-press"
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" strokeWidth={2.2} />
                {ui.added}
              </>
            ) : submitting ? (
              ui.adding
            ) : (
              <>
                <span>{ui.addToOrder}</span>
                <AnimatedPrice
                  value={totalUnitPrice}
                  currencySymbol={currencySymbol}
                />
              </>
            )}
          </motion.button>
        </div>
      </div>
    </div>
  );
}

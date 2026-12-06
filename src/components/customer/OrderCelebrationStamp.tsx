"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChefHat, Flame, Sparkles, X } from "lucide-react";
import { EASE_CRAFT, REDUCED_TRANSITION, SPRING_BOUNCY } from "@/lib/motion";
import { CUSTOMER_UI_COPY, type CafeLanguage } from "@/lib/i18n";
import { useBodyScrollLock } from "@/lib/use-body-scroll-lock";

interface OrderCelebrationStampProps {
  orderNumber: number | null;
  language?: CafeLanguage;
  onTrackClick: () => void;
  onClose?: () => void;
}

export function OrderCelebrationStamp({
  orderNumber,
  language = "en",
  onTrackClick,
  onClose,
}: OrderCelebrationStampProps) {
  const prefersReduced = useReducedMotion();
  useBodyScrollLock(Boolean(orderNumber));
  const ui = CUSTOMER_UI_COPY[language];

  return (
    <AnimatePresence>
      {orderNumber && (
        <div
          className="fixed inset-0 z-50 flex h-dvh items-center justify-center overflow-hidden p-5"
          role="dialog"
          aria-modal="true"
          aria-label={`Order #${orderNumber} confirmed`}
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
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.88, y: 24 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.92, y: 16 }
            }
            transition={prefersReduced ? REDUCED_TRANSITION : SPRING_BOUNCY}
            className="card-paper relative z-10 w-full max-w-sm rounded-3xl p-6 text-center shadow-2xl"
          >
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close confirmation"
                className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full border border-espresso/15 bg-paper text-espresso hover:bg-paper-deep"
              >
                <X className="h-4 w-4" strokeWidth={1.8} />
              </button>
            )}

            {/* Animated Kitchen Badge */}
            <div className="relative mx-auto mb-4 flex h-20 w-20 items-center justify-center">
              {!prefersReduced && (
                <motion.span
                  animate={{ scale: [1, 1.24, 1], opacity: [0.45, 0.12, 0.45] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute inset-0 rounded-full bg-sage/25"
                />
              )}
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-sage/30 bg-sage/15 text-sage shadow-xs">
                <ChefHat className="h-8 w-8" strokeWidth={1.75} />
                <motion.span
                  animate={prefersReduced ? undefined : { y: [0, -3, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-terracotta text-card shadow-xs"
                >
                  <Flame className="h-3.5 w-3.5" strokeWidth={2} />
                </motion.span>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 rounded-full bg-saffron/20 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-espresso">
              <Sparkles className="h-3 w-3 text-terracotta" strokeWidth={2} />
              {ui.orderConfirmedBadge(orderNumber)}
            </span>

            <h2 className="mt-3 font-display text-2xl font-semibold text-espresso">
              {ui.orderPreparingTitle}
            </h2>
            <p className="mt-1.5 text-sm text-roast">
              {ui.orderPreparingBody}
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onTrackClick();
                }}
                className="min-h-11 flex-1 rounded-full border border-espresso/20 bg-paper px-4 text-xs font-semibold text-espresso transition-colors hover:bg-paper-deep"
              >
                {ui.trackLiveStatus}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 flex-1 rounded-full bg-terracotta px-4 text-xs font-semibold text-card shadow-xs transition-colors hover:bg-terracotta-press"
              >
                {ui.backToMenu}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { CornerDownLeft, Delete, KeyRound, LockKeyhole } from "lucide-react";
import {
  EASE_CRAFT,
  pinPadVariants,
  REDUCED_TRANSITION,
  SPRING_BOUNCY,
  SPRING_SNAPPY,
} from "@/lib/motion";

interface TablePinGateProps {
  tableCode: string;
  cafeName: string;
  tagline: string;
  initialLocked: boolean;
  initialAttemptsRemaining: number;
}

const KEYPAD_KEYS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "clear",
  "0",
  "back",
] as const;

export function TablePinGate({
  tableCode,
  cafeName,
  tagline,
  initialLocked,
  initialAttemptsRemaining,
}: TablePinGateProps) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const [pin, setPin] = useState("");
  const [locked, setLocked] = useState(initialLocked);
  const [attemptsRemaining, setAttemptsRemaining] = useState(
    initialAttemptsRemaining
  );
  const [statusMessage, setStatusMessage] = useState<string>(
    initialLocked
      ? "Five misses put this table on pause. Wave at the counter for a fresh PIN."
      : `Table ${tableCode} has a PIN today. Ask the counter—we don't bite.`
  );
  const [padState, setPadState] = useState<
    "idle" | "error" | "locked" | "success"
  >(initialLocked ? "locked" : "idle");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);

  const submitPin = useCallback(
    async (candidate: string) => {
      if (submittingRef.current || locked || candidate.length !== 4) return;
      submittingRef.current = true;
      setIsSubmitting(true);

      try {
        const res = await fetch(`/api/tables/${tableCode}/verify-pin`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: candidate }),
        });

        const data = (await res.json()) as {
          ok: boolean;
          locked: boolean;
          attemptsRemaining: number;
          message: string;
        };

        if (res.ok && data.ok) {
          setPadState("success");
          setStatusMessage(data.message);
          setTimeout(() => {
            router.refresh();
          }, prefersReduced ? 120 : 340);
          return;
        }

        if (data.locked || res.status === 423) {
          setLocked(true);
          setAttemptsRemaining(0);
          setPadState("locked");
          setStatusMessage(data.message);
          setPin("");
          return;
        }

        setAttemptsRemaining(data.attemptsRemaining);
        setStatusMessage(data.message);
        setPadState("error");
        setPin("");
        setTimeout(() => {
          setPadState((current) => (current === "error" ? "idle" : current));
        }, 480);
      } catch {
        setStatusMessage(
          "Signal dipped for a moment. Check Wi-Fi and try those 4 digits again."
        );
        setPadState("error");
        setTimeout(() => setPadState("idle"), 450);
      } finally {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [locked, prefersReduced, router, tableCode]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (locked || isSubmitting) return;
      setPin((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          // Slight anticipation beat before verifying
          setTimeout(() => submitPin(next), 120);
        }
        return next;
      });
    },
    [isSubmitting, locked, submitPin]
  );

  const handleBackspace = useCallback(() => {
    if (locked || isSubmitting) return;
    setPin((prev) => prev.slice(0, -1));
  }, [isSubmitting, locked]);

  const handleClear = useCallback(() => {
    if (locked || isSubmitting) return;
    setPin("");
  }, [isSubmitting, locked]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") {
        handleDigit(e.key);
      } else if (e.key === "Backspace") {
        handleBackspace();
      } else if (e.key === "Escape") {
        handleClear();
      } else if (e.key === "Enter" && pin.length === 4) {
        submitPin(pin);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleBackspace, handleClear, handleDigit, pin, submitPin]);

  const transition = prefersReduced ? REDUCED_TRANSITION : SPRING_SNAPPY;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-between px-5 py-7">
      {/* Boutique Table Tent Header */}
      <header className="flex items-start justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-crumb">
            Table Stand
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-espresso">
            {cafeName}
          </h1>
          <p className="mt-0.5 text-xs text-roast">{tagline}</p>
        </div>

        <motion.div
          initial={prefersReduced ? false : { rotate: -3, scale: 0.92 }}
          animate={{ rotate: -2, scale: 1 }}
          transition={SPRING_BOUNCY}
          className="rounded-[12px_14px_10px_13px] border border-espresso/20 bg-paper-deep px-3.5 py-2 text-center shadow-xs"
        >
          <span className="block font-mono text-[10px] uppercase tracking-wider text-roast">
            Table
          </span>
          <span className="font-mono text-lg font-semibold text-terracotta">
            {tableCode}
          </span>
        </motion.div>
      </header>

      {/* Main PIN Card */}
      <motion.section
        variants={pinPadVariants}
        animate={prefersReduced ? "idle" : padState}
        className="card-paper relative my-6 rounded-[24px_20px_26px_19px] p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-espresso/15 bg-paper-deep px-3 py-1">
            {locked ? (
              <LockKeyhole className="h-3.5 w-3.5 text-bordeaux" strokeWidth={1.75} />
            ) : (
              <KeyRound className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
            )}
            <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-espresso">
              {locked ? "Table Paused" : "Counter PIN"}
            </span>
          </div>

          {!locked && (
            <span className="font-hand text-lg text-roast">
              {attemptsRemaining} of 5 tries left
            </span>
          )}
        </div>

        <AnimatePresence mode="wait">
          <motion.p
            key={statusMessage}
            initial={prefersReduced ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: EASE_CRAFT }}
            className={`mt-4 min-h-12 text-[15px] leading-snug ${
              locked
                ? "font-medium text-bordeaux"
                : padState === "error"
                  ? "font-medium text-bordeaux"
                  : padState === "success"
                    ? "font-medium text-sage"
                    : "text-roast"
            }`}
          >
            {statusMessage}
          </motion.p>
        </AnimatePresence>

        {/* 4 PIN Digit Wells */}
        <div
          className="my-5 grid grid-cols-4 gap-3"
          aria-label="4-digit table PIN entry"
        >
          {[0, 1, 2, 3].map((slotIndex) => {
            const digit = pin[slotIndex];
            const isFilled = Boolean(digit);
            const isCurrent = pin.length === slotIndex && !locked;

            return (
              <motion.div
                key={slotIndex}
                animate={
                  prefersReduced
                    ? undefined
                    : isFilled
                      ? { scale: [1, 1.09, 0.97, 1] }
                      : { scale: 1 }
                }
                transition={{ duration: 0.28, ease: EASE_CRAFT }}
                className={`flex h-16 items-center justify-center rounded-[14px_16px_13px_15px] border-2 font-mono text-2xl font-semibold transition-colors ${
                  locked
                    ? "border-bordeaux/30 bg-bordeaux/5 text-bordeaux"
                    : isFilled
                      ? "border-terracotta bg-paper text-espresso"
                      : isCurrent
                        ? "border-espresso/45 bg-paper-deep/70 text-espresso"
                        : "border-espresso/15 bg-paper-deep/40 text-crumb"
                }`}
              >
                {locked ? "·" : digit ?? ""}
              </motion.div>
            );
          })}
        </div>

        {locked ? (
          <motion.div
            initial={prefersReduced ? false : { scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={SPRING_BOUNCY}
            className="rounded-2xl border border-bordeaux/25 bg-bordeaux/5 p-5 text-center"
          >
            <LockKeyhole
              className="mx-auto mb-2.5 h-8 w-8 text-bordeaux"
              strokeWidth={1.75}
            />
            <p className="font-display text-lg font-semibold text-espresso">
              Ask the counter to unlock {tableCode}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-roast">
              Once they tap &ldquo;New PIN&rdquo; on the register, refresh this
              page and enter the fresh 4 digits.
            </p>
            <button
              type="button"
              onClick={() => router.refresh()}
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full border border-espresso/20 bg-card px-5 text-xs font-semibold text-espresso transition-transform active:scale-95"
            >
              Check if unlocked
            </button>
          </motion.div>
        ) : (
          /* Tactile Numeric Keypad */
          <div className="grid grid-cols-3 gap-2.5">
            {KEYPAD_KEYS.map((keyVal) => {
              if (keyVal === "clear") {
                return (
                  <motion.button
                    key="clear"
                    type="button"
                    disabled={isSubmitting || pin.length === 0}
                    whileTap={prefersReduced ? undefined : { scale: 0.92 }}
                    transition={transition}
                    onClick={handleClear}
                    className="flex min-h-14 items-center justify-center rounded-2xl border border-espresso/15 bg-paper-deep/60 text-xs font-semibold uppercase tracking-wider text-roast transition-colors hover:bg-paper-deep disabled:opacity-40"
                  >
                    Clear
                  </motion.button>
                );
              }
              if (keyVal === "back") {
                return (
                  <motion.button
                    key="back"
                    type="button"
                    disabled={isSubmitting || pin.length === 0}
                    whileTap={prefersReduced ? undefined : { scale: 0.92 }}
                    transition={transition}
                    onClick={handleBackspace}
                    aria-label="Delete last digit"
                    className="flex min-h-14 items-center justify-center rounded-2xl border border-espresso/15 bg-paper-deep/60 text-espresso transition-colors hover:bg-paper-deep disabled:opacity-40"
                  >
                    <Delete className="h-5 w-5" strokeWidth={1.75} />
                  </motion.button>
                );
              }
              return (
                <motion.button
                  key={keyVal}
                  type="button"
                  disabled={isSubmitting}
                  whileTap={
                    prefersReduced
                      ? undefined
                      : { scaleX: 1.05, scaleY: 0.91 }
                  }
                  transition={transition}
                  onClick={() => handleDigit(keyVal)}
                  className="flex min-h-14 items-center justify-center rounded-2xl border border-espresso/18 bg-paper font-mono text-xl font-semibold text-espresso shadow-[0_2px_0_rgba(35,25,20,0.12)] transition-colors hover:bg-paper-deep active:shadow-none disabled:opacity-50"
                >
                  {keyVal}
                </motion.button>
              );
            })}
          </div>
        )}

        {!locked && pin.length === 4 && (
          <motion.button
            type="button"
            disabled={isSubmitting}
            initial={prefersReduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            whileTap={prefersReduced ? undefined : { scaleX: 1.04, scaleY: 0.93 }}
            transition={SPRING_SNAPPY}
            onClick={() => submitPin(pin)}
            className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-terracotta px-5 text-sm font-semibold text-card"
          >
            <CornerDownLeft className="h-4 w-4" strokeWidth={1.75} />
            {isSubmitting ? "Checking with counter..." : "Open table menu"}
          </motion.button>
        )}
      </motion.section>

      <footer className="text-center text-xs text-crumb">
        Everyone seated at {tableCode} shares one live cart once unlocked.
      </footer>
    </main>
  );
}

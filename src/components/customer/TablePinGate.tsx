"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { CornerDownLeft, Delete, Globe, KeyRound, LockKeyhole } from "lucide-react";
import {
  type CafeLanguage,
  persistLanguagePreference,
  TABLE_GATE_COPY,
} from "@/lib/i18n";
import {
  EASE_CRAFT,
  pinPadVariants,
  REDUCED_TRANSITION,
  SPRING_BOUNCY,
  SPRING_SNAPPY,
} from "@/lib/motion";
import { hapticError, hapticSuccess, hapticTap } from "@/lib/haptics";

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

  const [step, setStep] = useState<"language" | "pin">("language");
  const [language, setLanguage] = useState<CafeLanguage>("en");
  const copy = TABLE_GATE_COPY[language];

  const [pin, setPin] = useState("");
  const [locked, setLocked] = useState(initialLocked);
  const [attemptsRemaining, setAttemptsRemaining] = useState(
    initialAttemptsRemaining
  );
  const [statusMessage, setStatusMessage] = useState<string>(
    initialLocked
      ? TABLE_GATE_COPY.en.lockedMessage
      : TABLE_GATE_COPY.en.enterPinMessage(tableCode)
  );
  const [padState, setPadState] = useState<
    "idle" | "error" | "locked" | "success"
  >(initialLocked ? "locked" : "idle");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);

  const handleSelectLanguage = useCallback(
    (selected: CafeLanguage) => {
      hapticTap();
      persistLanguagePreference(selected);
      setLanguage(selected);
      const nextCopy = TABLE_GATE_COPY[selected];
      setStatusMessage(
        locked ? nextCopy.lockedMessage : nextCopy.enterPinMessage(tableCode)
      );
      setStep("pin");
    },
    [locked, tableCode]
  );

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
          hapticSuccess();
          setPadState("success");
          setStatusMessage(
            language === "hi" ? copy.pinVerifiedMessage : data.message
          );
          setTimeout(() => {
            router.refresh();
          }, prefersReduced ? 120 : 340);
          return;
        }

        if (data.locked || res.status === 423) {
          hapticError();
          setLocked(true);
          setAttemptsRemaining(0);
          setPadState("locked");
          setStatusMessage(
            language === "hi" ? copy.lockedMessage : data.message
          );
          setPin("");
          return;
        }

        hapticError();
        setAttemptsRemaining(data.attemptsRemaining);
        setStatusMessage(
          language === "hi"
            ? copy.wrongPinMessage(data.attemptsRemaining)
            : data.message
        );
        setPadState("error");
        setPin("");
        setTimeout(() => {
          setPadState((current) => (current === "error" ? "idle" : current));
        }, 480);
      } catch {
        hapticError();
        setStatusMessage(copy.networkErrorMessage);
        setPadState("error");
        setTimeout(() => setPadState("idle"), 450);
      } finally {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [copy, language, locked, prefersReduced, router, tableCode]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (locked || isSubmitting) return;
      hapticTap();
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
    hapticTap();
    setPin((prev) => prev.slice(0, -1));
  }, [isSubmitting, locked]);

  const handleClear = useCallback(() => {
    if (locked || isSubmitting) return;
    hapticTap();
    setPin("");
  }, [isSubmitting, locked]);

  useEffect(() => {
    if (step !== "pin") return;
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
  }, [handleBackspace, handleClear, handleDigit, pin, step, submitPin]);

  const transition = prefersReduced ? REDUCED_TRANSITION : SPRING_SNAPPY;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-between px-5 py-7">
      {/* Boutique Table Tent Header */}
      <header className="flex items-start justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-crumb">
            {copy.tableStand}
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-espresso">
            {cafeName}
          </h1>
          <p className="mt-0.5 text-xs text-roast">{tagline}</p>
        </div>

        <div className="rounded-2xl border border-espresso/20 bg-paper-deep px-3.5 py-2 text-center shadow-xs">
          <span className="block font-mono text-[10px] uppercase tracking-wider text-roast">
            {copy.tableLabel}
          </span>
          <span className="font-mono text-lg font-semibold text-terracotta">
            {tableCode}
          </span>
        </div>
      </header>

      {/* Main Card: Step 1 Language -> Step 2 4-Digit PIN */}
      {step === "language" ? (
        <motion.section
          key="language-step"
          initial={prefersReduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={transition}
          className="card-paper relative my-6 rounded-3xl p-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-espresso/15 bg-paper-deep px-3 py-1">
            <Globe className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
            <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-espresso">
              {copy.chooseLanguageBadge}
            </span>
          </div>

          <h2 className="mt-4 font-display text-xl font-semibold text-espresso">
            Choose your language / अपनी भाषा चुनें
          </h2>
          <p className="mt-1.5 text-sm leading-snug text-roast">
            Select English or Hindi before entering the 4-digit table PIN.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3">
            <motion.button
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.98 }}
              transition={transition}
              onClick={() => handleSelectLanguage("en")}
              className="flex items-center justify-between rounded-2xl border-2 border-espresso/18 bg-paper px-5 py-4 text-left shadow-[0_2px_0_rgba(35,25,20,0.12)] transition-colors hover:border-terracotta hover:bg-paper-deep"
            >
              <div>
                <span className="block font-display text-lg font-semibold text-espresso">
                  {TABLE_GATE_COPY.en.englishLabel}
                </span>
                <span className="block text-xs text-roast">
                  {TABLE_GATE_COPY.en.englishSub}
                </span>
              </div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-terracotta">
                EN →
              </span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.98 }}
              transition={transition}
              onClick={() => handleSelectLanguage("hi")}
              className="flex items-center justify-between rounded-2xl border-2 border-espresso/18 bg-paper px-5 py-4 text-left shadow-[0_2px_0_rgba(35,25,20,0.12)] transition-colors hover:border-terracotta hover:bg-paper-deep"
            >
              <div>
                <span className="block font-display text-lg font-semibold text-espresso">
                  {TABLE_GATE_COPY.hi.hindiLabel}
                </span>
                <span className="block text-xs text-roast">
                  {TABLE_GATE_COPY.hi.hindiSub}
                </span>
              </div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-terracotta">
                HI →
              </span>
            </motion.button>
          </div>
        </motion.section>
      ) : (
        <motion.section
          key="pin-step"
          variants={pinPadVariants}
          animate={prefersReduced ? "idle" : padState}
          className="card-paper relative my-6 rounded-3xl p-6"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-espresso/15 bg-paper-deep px-3 py-1">
              {locked ? (
                <LockKeyhole className="h-3.5 w-3.5 text-bordeaux" strokeWidth={1.75} />
              ) : (
                <KeyRound className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
              )}
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-espresso">
                {locked ? copy.tableLocked : copy.tablePin}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {!locked && (
                <span className="font-mono text-[11px] font-medium text-roast">
                  {copy.triesLeft(attemptsRemaining)}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  setStep("language");
                }}
                className="inline-flex items-center gap-1 rounded-full border border-espresso/15 bg-paper-deep px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-espresso transition-colors hover:bg-paper"
              >
                <Globe className="h-3 w-3 text-terracotta" strokeWidth={1.75} />
                {copy.changeLanguage}
              </button>
            </div>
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
              {copy.lockedHeading(tableCode)}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-roast">
              {copy.lockedBody}
            </p>
            <button
              type="button"
              onClick={() => router.refresh()}
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full border border-espresso/20 bg-card px-5 text-xs font-semibold text-espresso transition-transform active:scale-95"
            >
              {copy.checkUnlocked}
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
                    {copy.clear}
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
            {isSubmitting ? copy.checkingPin : copy.unlockTable}
          </motion.button>
        )}
      </motion.section>
      )}

      <footer className="text-center text-xs text-crumb">
        {copy.footerNote(tableCode)}
      </footer>
    </main>
  );
}

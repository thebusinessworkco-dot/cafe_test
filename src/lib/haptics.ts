"use client";

function canVibrate(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  if (typeof navigator.vibrate !== "function") {
    return false;
  }
  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return false;
  }
  return true;
}

function vibratePattern(pattern: number | number[]) {
  if (!canVibrate()) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore on browsers that block vibration without user gesture
  }
}

/** Light tap for keypad digits, tabs, and +/- quantity controls. */
export function hapticTap() {
  vibratePattern(14);
}

/** Medium pulse for toggling extra toppings or add-ons. */
export function hapticToggle() {
  vibratePattern(22);
}

/** Celebratory double-pulse for PIN unlock, add to order, and order confirmation. */
export function hapticSuccess() {
  vibratePattern([18, 40, 28]);
}

/** Sharp double-buzz for invalid PIN or error feedback. */
export function hapticError() {
  vibratePattern([40, 45, 40]);
}

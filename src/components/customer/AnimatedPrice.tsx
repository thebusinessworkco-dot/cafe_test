"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

interface AnimatedPriceProps {
  value: number;
  currencySymbol?: string;
  className?: string;
}

export function AnimatedPrice({
  value,
  currencySymbol = "₹",
  className = "",
}: AnimatedPriceProps) {
  const prefersReduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    if (prefersReduced) {
      currentRef.current = value;
      return;
    }

    const start = currentRef.current;
    const end = value;
    if (start === end) return;

    const duration = 240;
    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = start + (end - start) * eased;
      currentRef.current = next;
      setDisplayValue(Math.round(next));

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        currentRef.current = end;
        setDisplayValue(end);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [prefersReduced, value]);

  const shown = prefersReduced ? value : displayValue;

  return (
    <span className={`tabular-nums ${className}`}>
      {currencySymbol}
      {Math.round(shown).toLocaleString("en-IN")}
    </span>
  );
}

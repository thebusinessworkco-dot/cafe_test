"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useReducedMotion } from "framer-motion";
import { Flame } from "lucide-react";

interface OrderCelebrationStampProps {
  orderNumber: number | null;
  onTrackClick: () => void;
}

export function OrderCelebrationStamp({
  orderNumber,
  onTrackClick,
}: OrderCelebrationStampProps) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const sealRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!orderNumber || !cardRef.current || !sealRef.current) return;

    const ctx = gsap.context(() => {
      if (prefersReduced) {
        gsap.fromTo(
          cardRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.2, ease: "power2.out" }
        );
        return;
      }

      const tl = gsap.timeline();
      tl.fromTo(
        cardRef.current,
        { y: -16, opacity: 0, scale: 0.96 },
        { y: 0, opacity: 1, scale: 1, duration: 0.32, ease: "power3.out" }
      ).fromTo(
        sealRef.current,
        { scale: 1.55, rotation: -16, opacity: 0 },
        {
          scale: 1,
          rotation: -4,
          opacity: 1,
          duration: 0.42,
          ease: "back.out(2.1)",
        },
        "-=0.14"
      );
    }, cardRef);

    return () => ctx.revert();
  }, [orderNumber, prefersReduced]);

  if (!orderNumber) return null;

  return (
    <div
      ref={cardRef}
      role="status"
      aria-live="polite"
      className="mx-5 mt-4 flex items-center justify-between gap-3 rounded-2xl border border-sage/35 bg-sage/12 px-4 py-3 text-xs text-espresso"
    >
      <div className="flex items-center gap-2.5">
        <span
          ref={sealRef}
          className="inline-flex items-center gap-1 rounded-md border border-terracotta/50 bg-card px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-terracotta shadow-2xs"
        >
          <Flame className="h-3 w-3" strokeWidth={2} />
          Fired
        </span>
        <span>
          <strong className="text-sage">Sent to kitchen!</strong> Ticket #
          {orderNumber} is warming up.
        </span>
      </div>

      <button
        type="button"
        onClick={onTrackClick}
        className="shrink-0 font-mono text-[11px] font-semibold text-espresso underline"
      >
        Track
      </button>
    </div>
  );
}

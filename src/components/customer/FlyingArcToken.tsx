"use client";

import { useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Utensils } from "lucide-react";
import { EASE_CRAFT } from "@/lib/motion";

export interface FlyingArcPayload {
  id: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  label: string;
}

export function FlyingArcLayer({
  tokens,
  onComplete,
}: {
  tokens: FlyingArcPayload[];
  onComplete: (id: number) => void;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {tokens.map((token) => (
        <ArcToken key={token.id} token={token} onComplete={onComplete} />
      ))}
    </div>
  );
}

function ArcToken({
  token,
  onComplete,
}: {
  token: FlyingArcPayload;
  onComplete: (id: number) => void;
}) {
  useEffect(() => {
    const timer = setTimeout(() => onComplete(token.id), 620);
    return () => clearTimeout(timer);
  }, [onComplete, token.id]);

  // Midpoint lifted upward for parabolic arc (Principle 7: Moving in Arcs)
  const midX = (token.startX + token.endX) / 2 - 22;
  const midY = Math.min(token.startY, token.endY) - 96;

  // Anticipation dip point (Principle 2)
  const dipX = token.startX - 8;
  const dipY = token.startY + 12;

  return (
    <motion.div
      initial={{
        x: token.startX - 20,
        y: token.startY - 20,
        scaleX: 1,
        scaleY: 1,
        opacity: 1,
      }}
      animate={{
        x: [token.startX - 20, dipX - 20, midX - 20, token.endX - 20],
        y: [token.startY - 20, dipY - 20, midY - 20, token.endY - 20],
        // Squash on dip, stretch mid-flight, squash on cart impact (Principle 1)
        scaleX: [1, 1.18, 0.86, 1.25, 0.7],
        scaleY: [1, 0.82, 1.18, 0.78, 0.7],
        rotate: [0, -12, 14, -4],
        opacity: [1, 1, 1, 0.9, 0],
      }}
      transition={{
        duration: 0.58,
        times: [0, 0.16, 0.56, 0.92, 1],
        ease: EASE_CRAFT,
      }}
      className="fixed top-0 left-0 flex h-10 w-10 items-center justify-center rounded-full border-2 border-espresso bg-terracotta text-card shadow-md"
      aria-hidden="true"
    >
      <Utensils className="h-4 w-4" strokeWidth={1.75} />
    </motion.div>
  );
}

import type { Transition, Variants } from "framer-motion";

/**
 * Hearth & Pour Motion Tokens (DESIGN.md)
 * Zero linear easing on UI transitions.
 */
export const EASE_CRAFT = [0.22, 1, 0.36, 1] as const;
export const EASE_ANTICIPATE = [0.36, 0, 0.66, -0.56] as const;

export const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 460,
  damping: 28,
  mass: 0.8,
};

export const SPRING_BOUNCY: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 18,
  mass: 0.9,
};

export const SPRING_HERO: Transition = {
  type: "spring",
  stiffness: 180,
  damping: 22,
  mass: 1.1,
};

export const TWEEN_UI: Transition = {
  duration: 0.24,
  ease: EASE_CRAFT,
};

export const TWEEN_STAGE: Transition = {
  duration: 0.58,
  ease: EASE_CRAFT,
};

export const REDUCED_TRANSITION: Transition = {
  duration: 0.16,
  ease: EASE_CRAFT,
};

export const pinPadVariants: Variants = {
  idle: { x: 0, scale: 1 },
  error: {
    x: [0, -11, 10, -8, 6, -3, 0],
    transition: { duration: 0.42, ease: EASE_CRAFT },
  },
  locked: {
    scale: [1, 0.96, 1.02, 1],
    transition: { duration: 0.45, ease: EASE_CRAFT },
  },
  success: {
    scale: [1, 0.95, 1.03, 1],
    transition: { duration: 0.36, ease: EASE_CRAFT },
  },
};

export const squashTapVariants: Variants = {
  rest: { scaleX: 1, scaleY: 1, y: 0 },
  hover: { scaleX: 1.015, scaleY: 0.985, y: -1, transition: SPRING_SNAPPY },
  tap: { scaleX: 1.07, scaleY: 0.9, y: 1, transition: SPRING_SNAPPY },
};

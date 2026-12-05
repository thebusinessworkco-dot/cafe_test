export interface Device3DCapability {
  supported: boolean;
  lowPower: boolean;
  reason: string | null;
}

/**
 * Evaluates WebGL availability and low-power heuristics for safe 3D rendering.
 * Runs client-side only.
 */
export function detect3DCapability(): Device3DCapability {
  if (typeof window === "undefined") {
    return { supported: false, lowPower: true, reason: "ssr" };
  }

  const prefersReduced = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  if (prefersReduced) {
    return {
      supported: true,
      lowPower: true,
      reason: "reduced-motion",
    };
  }

  let webglAvailable = false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: true });
    webglAvailable = Boolean(gl);
  } catch {
    webglAvailable = false;
  }

  if (!webglAvailable) {
    return {
      supported: false,
      lowPower: true,
      reason: "no-webgl",
    };
  }

  const cores = navigator.hardwareConcurrency ?? 4;
  const mem =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;

  if (cores <= 2 || mem <= 2) {
    return {
      supported: true,
      lowPower: true,
      reason: "low-power-device",
    };
  }

  return { supported: true, lowPower: false, reason: null };
}

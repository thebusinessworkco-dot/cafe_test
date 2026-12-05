import { describe, expect, it } from "vitest";
import { detect3DCapability } from "@/lib/webgl-capability";

describe("Phase 4 — 3D Capability & Fallback Safety", () => {
  it("returns safe SSR fallback when window is undefined", () => {
    const cap = detect3DCapability();
    expect(cap).toEqual({
      supported: false,
      lowPower: true,
      reason: "ssr",
    });
  });
});

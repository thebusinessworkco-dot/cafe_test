import { beforeEach, describe, expect, it } from "vitest";
import { getDevMemoryState, resetDevMemoryState } from "@/lib/dev-memory-store";
import {
  generateRandomPin,
  hashPin,
  isValidPinFormat,
  MAX_PIN_ATTEMPTS,
  verifyPinHash,
} from "@/lib/pin-security";
import { calculateBillSummary, calculateLineTotal } from "@/lib/pricing";
import { checkMemoryRateLimit, resetMemoryRateLimits } from "@/lib/rate-limit";
import {
  createTableSessionToken,
  verifyTableSessionToken,
} from "@/lib/session-token";
import {
  closeTableSession,
  getTableGateState,
  joinOpenTableSession,
  regenerateTablePin,
  verifyTablePin,
} from "@/lib/table-service";
import {
  buildTablePath,
  getAllTableCodes,
  isValidCafeSlug,
  parseTableCode,
} from "@/lib/table-utils";

describe("Phase 1 — Table & URL routing rules", () => {
  it("accepts strictly T1..T8 and rejects out-of-range or malformed IDs", () => {
    for (let i = 1; i <= 8; i++) {
      expect(parseTableCode(`T${i}`)).toEqual({
        tableCode: `T${i}`,
        tableNumber: i,
      });
    }
    expect(parseTableCode("T0")).toBeNull();
    expect(parseTableCode("T9")).toBeNull();
    expect(parseTableCode("T10")).toBeNull();
    expect(parseTableCode("t1")).toBeNull();
    expect(parseTableCode("table-1")).toBeNull();
    expect(parseTableCode("")).toBeNull();
  });

  it("validates cafe slug and generates 8 table codes & paths", () => {
    expect(getAllTableCodes(8)).toEqual([
      "T1",
      "T2",
      "T3",
      "T4",
      "T5",
      "T6",
      "T7",
      "T8",
    ]);
    expect(isValidCafeSlug("hearth-and-pour", "hearth-and-pour")).toBe(true);
    expect(isValidCafeSlug("other-cafe", "hearth-and-pour")).toBe(false);
    expect(buildTablePath("T3", "hearth-and-pour")).toBe("/hearth-and-pour/T3");
  });
});

describe("Phase 1 — PIN cryptography & format safety", () => {
  it("generates non-trivial 4-digit PINs and verifies constant-time HMAC hashes", () => {
    for (let i = 0; i < 20; i++) {
      const pin = generateRandomPin();
      expect(isValidPinFormat(pin)).toBe(true);
      expect(["0000", "1111", "1234", "4321"]).not.toContain(pin);
    }

    const digest = hashPin("T2", "4829", "test-pepper-minimum-32-chars-long!");
    expect(verifyPinHash("T2", "4829", digest, "test-pepper-minimum-32-chars-long!")).toBe(true);
    expect(verifyPinHash("T2", "4828", digest, "test-pepper-minimum-32-chars-long!")).toBe(false);
    expect(verifyPinHash("T3", "4829", digest, "test-pepper-minimum-32-chars-long!")).toBe(false);
  });
});

describe("Phase 1 — Signed session tokens & rate limiting", () => {
  beforeEach(() => {
    resetMemoryRateLimits();
  });

  it("signs, verifies, and rejects tampered, expired, or mismatched table tokens", () => {
    const secret = "test-secret-with-plenty-of-entropy-123456";
    const token = createTableSessionToken(
      { tableCode: "T1", sessionId: "sess-abc", tokenVersion: 1, ttlSeconds: 600 },
      secret,
      1000
    );

    expect(verifyTableSessionToken(token, "T1", secret, 1100)?.sessionId).toBe("sess-abc");
    expect(verifyTableSessionToken(token, "T2", secret, 1100)).toBeNull();
    expect(verifyTableSessionToken(token, "T1", secret, 1601)).toBeNull();
    expect(verifyTableSessionToken(`${token}x`, "T1", secret, 1100)).toBeNull();
  });

  it("blocks requests exceeding rate limit window and recovers after cooldown", () => {
    const opts = { maxRequests: 3, windowMs: 10000, blockDurationMs: 5000 };
    expect(checkMemoryRateLimit("k1", { ...opts, nowMs: 1000 }).allowed).toBe(true);
    expect(checkMemoryRateLimit("k1", { ...opts, nowMs: 1100 }).allowed).toBe(true);
    expect(checkMemoryRateLimit("k1", { ...opts, nowMs: 1200 }).allowed).toBe(true);

    const blocked = checkMemoryRateLimit("k1", { ...opts, nowMs: 1300 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(5);

    // Still blocked during cooldown
    expect(checkMemoryRateLimit("k1", { ...opts, nowMs: 4000 }).allowed).toBe(false);
    // Allowed after cooldown + window elapse
    expect(checkMemoryRateLimit("k1", { ...opts, nowMs: 12000 }).allowed).toBe(true);
  });
});

describe("Phase 1 — Table PIN lockout, shared session sync & bill close", () => {
  beforeEach(() => {
    resetDevMemoryState();
    resetMemoryRateLimits();
  });

  it("locks table after 5 wrong PINs and unlocks only when admin regenerates PIN", async () => {
    const store = getDevMemoryState();
    const realPin = store.secrets.get("T3")!.pin_plain;
    const wrongPin = realPin === "9981" ? "9982" : "9981";

    for (let attempt = 1; attempt <= MAX_PIN_ATTEMPTS - 1; attempt++) {
      const res = await verifyTablePin({
        tableCode: "T3",
        candidatePin: wrongPin,
        clientIp: `10.0.0.${attempt}`,
      });
      expect(res.ok).toBe(false);
      expect(res.locked).toBe(false);
      expect(res.attemptsRemaining).toBe(MAX_PIN_ATTEMPTS - attempt);
    }

    // 5th wrong attempt triggers hard lock
    const fifth = await verifyTablePin({
      tableCode: "T3",
      candidatePin: wrongPin,
      clientIp: "10.0.0.5",
    });
    expect(fifth.ok).toBe(false);
    expect(fifth.locked).toBe(true);
    expect(fifth.attemptsRemaining).toBe(0);

    // Even the real PIN is rejected while locked
    const whileLocked = await verifyTablePin({
      tableCode: "T3",
      candidatePin: realPin,
      clientIp: "10.0.0.6",
    });
    expect(whileLocked.ok).toBe(false);
    expect(whileLocked.locked).toBe(true);

    // Admin regenerates PIN -> unlocks & resets counter
    const { pin: freshPin } = await regenerateTablePin("T3");
    expect(isValidPinFormat(freshPin)).toBe(true);

    const unlocked = await verifyTablePin({
      tableCode: "T3",
      candidatePin: freshPin,
      clientIp: "10.0.0.7",
    });
    expect(unlocked.ok).toBe(true);
    expect(unlocked.sessionId).toBeTruthy();
  });

  it("shares one session across multiple phones on same table and invalidates on bill close", async () => {
    const store = getDevMemoryState();
    const pin = store.secrets.get("T1")!.pin_plain;

    const phoneA = await verifyTablePin({
      tableCode: "T1",
      candidatePin: pin,
      clientIp: "192.168.1.10",
    });
    const phoneB = await verifyTablePin({
      tableCode: "T1",
      candidatePin: pin,
      clientIp: "192.168.1.11",
    });

    expect(phoneA.ok).toBe(true);
    expect(phoneB.ok).toBe(true);
    expect(phoneA.sessionId).toBe(phoneB.sessionId);

    const tokenA = createTableSessionToken({
      tableCode: "T1",
      sessionId: phoneA.sessionId!,
      tokenVersion: phoneA.tokenVersion!,
    });

    const activeGate = await getTableGateState("T1", tokenA);
    expect(activeGate?.hasActiveSession).toBe(true);

    // Closing the bill ends session & rotates PIN so old cookies cannot re-enter
    const closed = await closeTableSession("T1");
    expect(closed.closedSessionId).toBe(phoneA.sessionId);

    const afterCloseGate = await getTableGateState("T1", tokenA);
    expect(afterCloseGate?.hasActiveSession).toBe(false);
    expect(afterCloseGate?.table.status).toBe("free");
  });

  it("supports PIN-off mode joining and blocks open-join when PIN is required", async () => {
    const blocked = await joinOpenTableSession("T4");
    expect(blocked.ok).toBe(false);

    const store = getDevMemoryState();
    store.settings.require_pin = false;

    const joined = await joinOpenTableSession("T4");
    expect(joined.ok).toBe(true);
    expect(joined.session?.table_code).toBe("T4");
  });
});

describe("Phase 1 — Server-authoritative pricing & GST calculations", () => {
  it("computes line totals and CGST/SGST splits cleanly", () => {
    const line = calculateLineTotal({
      basePrice: 440,
      addonPrices: [70, 45],
      quantity: 2,
    });
    expect(line).toBe(1110);

    const bill = calculateBillSummary({
      subtotal: 1110,
      discount: 210,
      settings: {
        gst_enabled: true,
        gst_rate: 5,
        cgst_sgst_split: true,
      },
    });
    expect(bill.taxableAmount).toBe(900);
    expect(bill.gstAmount).toBe(45);
    expect(bill.cgstAmount).toBe(22.5);
    expect(bill.sgstAmount).toBe(22.5);
    expect(bill.grandTotal).toBe(945);
  });
});

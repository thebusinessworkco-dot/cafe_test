import crypto from "crypto";
import { getSessionSigningSecret } from "@/lib/env";

export const SESSION_COOKIE_PREFIX = "hp_tbl_sess_";
const DEFAULT_TTL_SECONDS = 12 * 60 * 60; // 12 hours

export interface TableSessionTokenPayload {
  tableCode: string;
  sessionId: string;
  tokenVersion: number;
  iat: number;
  exp: number;
}

export function getTableSessionCookieName(tableCode: string): string {
  return `${SESSION_COOKIE_PREFIX}${tableCode}`;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  const normalized = mod === 0 ? padded : padded + "=".repeat(4 - mod);
  return Buffer.from(normalized, "base64").toString("utf8");
}

function signSegment(
  encodedPayload: string,
  secret: string = getSessionSigningSecret()
): string {
  return base64UrlEncode(
    crypto.createHmac("sha256", secret).update(encodedPayload).digest()
  );
}

/**
 * Signs a table session token bound to tableCode, sessionId, and tokenVersion.
 */
export function createTableSessionToken(
  params: {
    tableCode: string;
    sessionId: string;
    tokenVersion: number;
    ttlSeconds?: number;
  },
  secret: string = getSessionSigningSecret(),
  nowSeconds: number = Math.floor(Date.now() / 1000)
): string {
  const payload: TableSessionTokenPayload = {
    tableCode: params.tableCode,
    sessionId: params.sessionId,
    tokenVersion: params.tokenVersion,
    iat: nowSeconds,
    exp: nowSeconds + (params.ttlSeconds ?? DEFAULT_TTL_SECONDS),
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = signSegment(encoded, secret);
  return `${encoded}.${sig}`;
}

/**
 * Verifies signature, expiration, and optional tableCode match.
 */
export function verifyTableSessionToken(
  token: string | undefined | null,
  expectedTableCode?: string,
  secret: string = getSessionSigningSecret(),
  nowSeconds: number = Math.floor(Date.now() / 1000)
): TableSessionTokenPayload | null {
  if (!token || typeof token !== "string") {
    return null;
  }
  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) {
    return null;
  }

  const expectedSig = signSegment(encoded, secret);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length === 0 ||
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(encoded)) as TableSessionTokenPayload;
    if (
      !parsed ||
      typeof parsed.tableCode !== "string" ||
      typeof parsed.sessionId !== "string" ||
      typeof parsed.tokenVersion !== "number" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp <= nowSeconds) {
      return null;
    }
    if (expectedTableCode && parsed.tableCode !== expectedTableCode) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

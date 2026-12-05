import crypto from "crypto";
import { getPinHashPepper } from "@/lib/env";

export const MAX_PIN_ATTEMPTS = 5;

const TRIVIAL_PINS = new Set([
  "0000",
  "1111",
  "2222",
  "3333",
  "4444",
  "5555",
  "6666",
  "7777",
  "8888",
  "9999",
  "1234",
  "4321",
  "0123",
  "9876",
]);

/**
 * Validates strictly 4 ASCII decimal digits.
 */
export function isValidPinFormat(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

/**
 * Generates a random 4-digit table PIN using CSPRNG, skipping trivial sequences.
 */
export function generateRandomPin(): string {
  for (let i = 0; i < 20; i++) {
    const num = crypto.randomInt(0, 10000);
    const pin = num.toString().padStart(4, "0");
    if (!TRIVIAL_PINS.has(pin)) {
      return pin;
    }
  }
  return crypto.randomInt(1000, 9999).toString();
}

/**
 * Computes a server-peppered HMAC-SHA256 digest bound to the table code.
 */
export function hashPin(
  tableCode: string,
  pin: string,
  pepper: string = getPinHashPepper()
): string {
  if (!isValidPinFormat(pin)) {
    throw new Error("PIN must be exactly 4 digits.");
  }
  return crypto
    .createHmac("sha256", pepper)
    .update(`${tableCode}:${pin}`)
    .digest("hex");
}

/**
 * Constant-time PIN hash comparison safe against timing side-channels.
 */
export function verifyPinHash(
  tableCode: string,
  candidatePin: string,
  expectedHash: string,
  pepper: string = getPinHashPepper()
): boolean {
  if (!isValidPinFormat(candidatePin) || !expectedHash) {
    return false;
  }
  const candidateHash = hashPin(tableCode, candidatePin, pepper);
  const a = Buffer.from(candidateHash, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length === 0 || a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

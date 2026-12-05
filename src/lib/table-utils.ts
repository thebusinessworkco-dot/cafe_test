import { getCafeSlug, getDefaultTableCount } from "@/lib/env";

const TABLE_CODE_PATTERN = /^T([1-9]\d*)$/;

/**
 * Validates a table parameter from URL path (`T1`..`T8` by default).
 * Returns normalized table code (`"T1"`) and 1-based number, or `null` if invalid.
 */
export function parseTableCode(
  raw: string,
  maxTables: number = getDefaultTableCount()
): { tableCode: string; tableNumber: number } | null {
  if (!raw || typeof raw !== "string") {
    return null;
  }
  const match = TABLE_CODE_PATTERN.exec(raw.trim());
  if (!match) {
    return null;
  }
  const tableNumber = Number.parseInt(match[1], 10);
  if (!Number.isInteger(tableNumber) || tableNumber < 1 || tableNumber > maxTables) {
    return null;
  }
  return {
    tableCode: `T${tableNumber}`,
    tableNumber,
  };
}

/**
 * Generates ordered table codes `["T1", ..., "T8"]`.
 */
export function getAllTableCodes(
  tableCount: number = getDefaultTableCount()
): string[] {
  const bounded = Math.max(1, Math.min(24, Math.floor(tableCount)));
  return Array.from({ length: bounded }, (_, idx) => `T${idx + 1}`);
}

/**
 * Checks whether the URL cafe slug matches the configured cafe slug.
 */
export function isValidCafeSlug(
  slug: string,
  expectedSlug: string = getCafeSlug()
): boolean {
  if (!slug || !expectedSlug) return false;
  return slug.trim().toLowerCase() === expectedSlug.trim().toLowerCase();
}

/**
 * Builds canonical relative table URL: `/{cafeSlug}/T1`.
 */
export function buildTablePath(
  tableCode: string,
  cafeSlug: string = getCafeSlug()
): string {
  return `/${encodeURIComponent(cafeSlug)}/${encodeURIComponent(tableCode)}`;
}

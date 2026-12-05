const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Adds exactly 2 calendar months to a YYYY-MM-DD date string,
 * clamping the day to the last day of the target month (e.g. Dec 30 -> Feb 28).
 */
export function addTwoMonths(dateKey: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateKey.trim());
  if (!match) return "";
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1; // 0-based
  const day = Number(match[3]);

  const targetMonthTotal = monthIndex + 2;
  const targetYear = year + Math.floor(targetMonthTotal / 12);
  const targetMonth = targetMonthTotal % 12;
  const daysInTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(day, daysInTargetMonth);

  return `${targetYear}-${String(targetMonth + 1).padStart(2, "0")}-${String(
    clampedDay
  ).padStart(2, "0")}`;
}

export function isLoyaltyExpired(
  lastVisitDate: string | null | undefined,
  todayKey: string = getTodayDateKey()
): boolean {
  if (!lastVisitDate) return false;
  const expiryKey = addTwoMonths(lastVisitDate);
  if (!expiryKey) return false;
  return todayKey > expiryKey;
}

export function formatDisplayDate(dateKey: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateKey.trim());
  if (!match) return dateKey;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const day = match[3];
  const monthName = MONTH_NAMES[monthIdx] ?? match[2];
  return `${day} ${monthName} ${year}`;
}

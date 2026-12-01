export const APP_TIMEZONE = "Asia/Manila";

export const DEFAULT_CYCLE_START = "2026-12-05";
export const DEFAULT_CYCLE_END = "2027-01-04";

/**
 * Formats a Date into YYYY-MM-DD in the Asia/Manila timezone (or a custom IANA timezone).
 */
export function toDateKeyInTimezone(date: Date = new Date(), timeZone: string = APP_TIMEZONE): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "12";
  const day = parts.find((p) => p.type === "day")?.value ?? "05";
  return `${year}-${month}-${day}`;
}

export function getManilaNowInfo(date: Date = new Date()): {
  dateKey: string;
  timeLabel: string;
  hour: number;
} {
  const dateKey = toDateKeyInTimezone(date, APP_TIMEZONE);
  const timeLabel = new Intl.DateTimeFormat("en-PH", {
    timeZone: APP_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
  const hourStr = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIMEZONE,
    hour: "2-digit",
    hour12: false,
  }).format(date);
  return {
    dateKey,
    timeLabel,
    hour: Number.parseInt(hourStr, 10) || 0,
  };
}

/**
 * Adds whole days to a YYYY-MM-DD string safely without DST issues (Manila has no DST).
 */
export function addDaysToDateKey(dateKey: string, offsetDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d + offsetDays);
  const dt = new Date(utc);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function diffDateKeys(fromKey: string, toKey: string): number {
  const [y1, m1, d1] = fromKey.split("-").map(Number);
  const [y2, m2, d2] = toKey.split("-").map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86_400_000);
}

/**
 * Computes consecutive active study days ending today or yesterday in Asia/Manila.
 */
export function computeStudyStreak(
  activityDateKeys: string[],
  todayKey: string = toDateKeyInTimezone(new Date(), APP_TIMEZONE)
): number {
  if (activityDateKeys.length === 0) return 0;
  const unique = new Set(activityDateKeys);

  let cursor = todayKey;
  if (!unique.has(cursor)) {
    const yesterday = addDaysToDateKey(todayKey, -1);
    if (!unique.has(yesterday)) {
      return 0;
    }
    cursor = yesterday;
  }

  let streak = 0;
  while (unique.has(cursor)) {
    streak += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }
  return streak;
}

export function formatReadableDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(dt);
}

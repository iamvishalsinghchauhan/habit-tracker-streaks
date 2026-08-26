import { DateTime } from "luxon";

export const DATE_FORMAT = "yyyy-LL-dd";

export function assertValidTimezone(timezone: string) {
  const dt = DateTime.now().setZone(timezone);
  if (!dt.isValid) throw new Error("Invalid IANA timezone");
  return timezone;
}

export function parseLocalDate(localDate: string, timezone: string): DateTime {
  const dt = DateTime.fromFormat(localDate, DATE_FORMAT, { zone: timezone }).startOf("day");
  if (!dt.isValid || dt.toFormat(DATE_FORMAT) !== localDate) {
    throw new Error("Invalid local date. Expected YYYY-MM-DD");
  }
  return dt;
}

export function getTodayLocalDate(timezone: string, now = DateTime.now()): string {
  return now.setZone(timezone).toFormat(DATE_FORMAT);
}

export function getHabitCreationLocalDate(createdAt: Date, timezone: string): string {
  return DateTime.fromJSDate(createdAt).setZone(timezone).toFormat(DATE_FORMAT);
}

export function localDateToCompletedAt(localDate: string, timezone: string): Date {
  // Backfilled dates have no user-supplied clock time. Store local noon converted to UTC.
  // Noon avoids most DST transition edge cases while localDate remains the streak authority.
  return parseLocalDate(localDate, timezone).set({ hour: 12 }).toUTC().toJSDate();
}

export function isFutureLocalDate(localDate: string, timezone: string, now = DateTime.now()): boolean {
  return parseLocalDate(localDate, timezone) > parseLocalDate(getTodayLocalDate(timezone, now), timezone);
}

export function isBeforeLocalDate(a: string, b: string, timezone: string): boolean {
  return parseLocalDate(a, timezone) < parseLocalDate(b, timezone);
}

export function previousLocalDate(localDate: string, timezone: string): string {
  return parseLocalDate(localDate, timezone).minus({ days: 1 }).toFormat(DATE_FORMAT);
}

export function nextLocalDate(localDate: string, timezone: string): string {
  return parseLocalDate(localDate, timezone).plus({ days: 1 }).toFormat(DATE_FORMAT);
}

export function getCurrentStreak(
  localDates: string[],
  timezone: string,
  today = getTodayLocalDate(timezone)
): number {
  const dates = new Set(localDates);
  let cursor: string;

  if (dates.has(today)) cursor = today;
  else {
    const yesterday = previousLocalDate(today, timezone);
    if (!dates.has(yesterday)) return 0;
    cursor = yesterday;
  }

  let streak = 0;
  while (dates.has(cursor)) {
    streak++;
    cursor = previousLocalDate(cursor, timezone);
  }
  return streak;
}

export function getLongestStreak(localDates: string[], timezone: string): number {
  const unique = [...new Set(localDates)].sort();
  if (unique.length === 0) return 0;

  let longest = 1;
  let current = 1;

  for (let i = 1; i < unique.length; i++) {
    if (nextLocalDate(unique[i - 1], timezone) === unique[i]) current++;
    else current = 1;
    longest = Math.max(longest, current);
  }
  return longest;
}

export function calculateStreaks(localDates: string[], timezone: string) {
  return {
    currentStreak: getCurrentStreak(localDates, timezone),
    longestStreak: getLongestStreak(localDates, timezone)
  };
}

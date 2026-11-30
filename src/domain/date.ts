export const HISTORY_RETENTION_DAYS = 30;

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = padTwo(date.getMonth() + 1);
  const day = padTwo(date.getDate());
  return `${year}-${month}-${day}`;
}

export function getTodayDateKey(): string {
  return formatLocalDateKey(new Date());
}

export function parseLocalDateKey(dateKey: string): Date {
  const [yearStr, monthStr, dayStr] = dateKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  return new Date(year, month - 1, day);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const date = parseLocalDateKey(dateKey);
  date.setDate(date.getDate() + deltaDays);
  return formatLocalDateKey(date);
}

export function getRecentDateKeys(endDateKey: string, days: number): string[] {
  if (!Number.isFinite(days) || days <= 0) {
    return [];
  }

  const count = Math.floor(days);
  const keys: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    keys.push(shiftDateKey(endDateKey, -offset));
  }
  return keys;
}

export function getWeekDateKeys(referenceDateKey: string): string[] {
  const date = parseLocalDateKey(referenceDateKey);
  const day = date.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const mondayKey = shiftDateKey(referenceDateKey, diffToMonday);

  const keys: string[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    keys.push(shiftDateKey(mondayKey, offset));
  }
  return keys;
}

export function getEarliestHistoryDateKey(todayDateKey: string = getTodayDateKey()): string {
  return shiftDateKey(todayDateKey, -(HISTORY_RETENTION_DAYS - 1));
}

export function isWithinHistoryWindow(
  dateKey: string,
  todayDateKey: string = getTodayDateKey(),
): boolean {
  return dateKey >= getEarliestHistoryDateKey(todayDateKey);
}

export interface LocalTimeSnapshot {
  timeText: string;
  timeZoneAbbr: string;
  locationLabel: string;
  isoDateTime: string;
}

export function getUserTimeZone(): string | undefined {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (typeof timeZone === 'string') {
      const trimmed = timeZone.trim();
      return trimmed.length > 0 ? trimmed : undefined;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

export function formatLocationLabel(timeZone?: string): string {
  const trimmed = timeZone?.trim();
  if (!trimmed) {
    return 'Local Time';
  }

  if (trimmed === 'UTC' || trimmed === 'Etc/UTC') {
    return 'UTC';
  }

  if (trimmed === 'GMT' || trimmed === 'Etc/GMT') {
    return 'GMT';
  }

  if (/^Etc\/GMT[+-]\d+$/i.test(trimmed)) {
    return 'Local Time';
  }

  const segments = trimmed.split('/').filter(Boolean);
  const lastSegment = segments[segments.length - 1];
  if (!lastSegment) {
    return 'Local Time';
  }

  return lastSegment.replace(/_/g, ' ');
}

function formatTimeParts(
  date: Date,
  locale: string | undefined,
  timeZone: string | undefined,
): { timeText: string; timeZoneAbbr: string } {
  const formatter = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
    ...(timeZone ? { timeZone } : {}),
  });

  const parts = formatter.formatToParts(date);
  let timeZoneAbbr = '';
  const timeFragments: string[] = [];

  for (const part of parts) {
    if (part.type === 'timeZoneName') {
      timeZoneAbbr = part.value.trim();
    } else {
      timeFragments.push(part.value);
    }
  }

  const timeText = timeFragments.join('').replace(/\s+/g, ' ').trim();
  return { timeText, timeZoneAbbr };
}

export function formatLocalTimeSnapshot(
  date: Date,
  options?: { timeZone?: string; locale?: string },
): LocalTimeSnapshot {
  const isoDateTime = date.toISOString();
  const locale = options?.locale;
  const requestedTimeZone = options?.timeZone?.trim() || undefined;

  if (requestedTimeZone) {
    try {
      const { timeText, timeZoneAbbr } = formatTimeParts(date, locale, requestedTimeZone);
      return {
        timeText,
        timeZoneAbbr,
        locationLabel: formatLocationLabel(requestedTimeZone),
        isoDateTime,
      };
    } catch {
      // Fall back to system local time when an invalid IANA timezone is provided.
    }
  }

  const { timeText, timeZoneAbbr } = formatTimeParts(date, locale, undefined);
  return {
    timeText,
    timeZoneAbbr,
    locationLabel: 'Local Time',
    isoDateTime,
  };
}

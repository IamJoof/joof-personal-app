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

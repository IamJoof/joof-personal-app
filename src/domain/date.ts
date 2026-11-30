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

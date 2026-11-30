import {
  formatLocalDateKey,
  formatLocalTimeSnapshot,
  formatLocationLabel,
  getEarliestHistoryDateKey,
  getRecentDateKeys,
  getTodayDateKey,
  getUserTimeZone,
  getWeekDateKeys,
  HISTORY_RETENTION_DAYS,
  isWithinHistoryWindow,
  parseLocalDateKey,
  shiftDateKey,
} from './date';

describe('date domain utilities', () => {
  describe('formatLocalDateKey', () => {
    it('formats early local morning without shifting to previous day', () => {
      expect(formatLocalDateKey(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
    });

    it('formats late local night on year boundary without shifting to next day', () => {
      expect(formatLocalDateKey(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
    });
  });

  describe('getTodayDateKey', () => {
    it('returns the local YYYY-MM-DD key for today', () => {
      expect(getTodayDateKey()).toBe(formatLocalDateKey(new Date()));
    });
  });

  describe('parseLocalDateKey', () => {
    it('parses YYYY-MM-DD into a local midnight Date', () => {
      const parsed = parseLocalDateKey('2026-03-15');
      expect(parsed.getFullYear()).toBe(2026);
      expect(parsed.getMonth()).toBe(2);
      expect(parsed.getDate()).toBe(15);
      expect(parsed.getHours()).toBe(0);
      expect(parsed.getMinutes()).toBe(0);
      expect(parsed.getSeconds()).toBe(0);
    });
  });

  describe('shiftDateKey', () => {
    it('shifts backward across year boundaries', () => {
      expect(shiftDateKey('2026-01-01', -1)).toBe('2025-12-31');
    });

    it('handles leap year transitions accurately', () => {
      expect(shiftDateKey('2024-02-28', 1)).toBe('2024-02-29');
    });
  });

  describe('getRecentDateKeys', () => {
    it('returns ascending local date keys ending at endDateKey', () => {
      expect(getRecentDateKeys('2026-01-03', 7)).toEqual([
        '2025-12-28',
        '2025-12-29',
        '2025-12-30',
        '2025-12-31',
        '2026-01-01',
        '2026-01-02',
        '2026-01-03',
      ]);
    });

    it('returns an empty array when days is zero, negative, or non-finite', () => {
      expect(getRecentDateKeys('2026-01-03', 0)).toEqual([]);
      expect(getRecentDateKeys('2026-01-03', -5)).toEqual([]);
      expect(getRecentDateKeys('2026-01-03', Number.NaN)).toEqual([]);
      expect(getRecentDateKeys('2026-01-03', Number.POSITIVE_INFINITY)).toEqual([]);
    });
  });

  describe('getWeekDateKeys', () => {
    it('returns Monday through Sunday when reference date is a Monday (including month rollover)', () => {
      expect(getWeekDateKeys('2026-11-30')).toEqual([
        '2026-11-30',
        '2026-12-01',
        '2026-12-02',
        '2026-12-03',
        '2026-12-04',
        '2026-12-05',
        '2026-12-06',
      ]);
    });

    it('returns Monday through Sunday when reference date is mid-week Wednesday (including year rollover)', () => {
      expect(getWeekDateKeys('2025-12-31')).toEqual([
        '2025-12-29',
        '2025-12-30',
        '2025-12-31',
        '2026-01-01',
        '2026-01-02',
        '2026-01-03',
        '2026-01-04',
      ]);
    });

    it('returns Monday through Sunday ending on the reference date when it is a Sunday', () => {
      expect(getWeekDateKeys('2026-11-29')).toEqual([
        '2026-11-23',
        '2026-11-24',
        '2026-11-25',
        '2026-11-26',
        '2026-11-27',
        '2026-11-28',
        '2026-11-29',
      ]);
    });
  });

  describe('history retention window', () => {
    it('defines HISTORY_RETENTION_DAYS as 30', () => {
      expect(HISTORY_RETENTION_DAYS).toBe(30);
    });

    it('returns the earliest date key for a 30-day inclusive window', () => {
      expect(getEarliestHistoryDateKey('2026-11-30')).toBe('2026-11-01');
      expect(getEarliestHistoryDateKey('2026-01-15')).toBe('2025-12-17');
    });

    it('checks whether a date key falls within the 30-day history window', () => {
      expect(isWithinHistoryWindow('2026-11-30', '2026-11-30')).toBe(true);
      expect(isWithinHistoryWindow('2026-11-01', '2026-11-30')).toBe(true);
      expect(isWithinHistoryWindow('2026-10-31', '2026-11-30')).toBe(false);
    });
  });

  describe('getUserTimeZone', () => {
    it('returns a non-empty string or undefined without throwing', () => {
      const tz = getUserTimeZone();
      expect(tz === undefined || (typeof tz === 'string' && tz.length > 0)).toBe(true);
    });
  });

  describe('formatLocationLabel', () => {
    it('extracts and humanizes the city segment from standard IANA timezones', () => {
      expect(formatLocationLabel('Asia/Manila')).toBe('Manila');
      expect(formatLocationLabel('America/New_York')).toBe('New York');
      expect(formatLocationLabel('America/Argentina/Buenos_Aires')).toBe('Buenos Aires');
    });

    it('handles UTC and GMT identifiers cleanly', () => {
      expect(formatLocationLabel('UTC')).toBe('UTC');
      expect(formatLocationLabel('Etc/UTC')).toBe('UTC');
      expect(formatLocationLabel('GMT')).toBe('GMT');
      expect(formatLocationLabel('Etc/GMT')).toBe('GMT');
    });

    it('falls back to Local Time for Etc/GMT offset zones and missing/empty values', () => {
      expect(formatLocationLabel('Etc/GMT+8')).toBe('Local Time');
      expect(formatLocationLabel('Etc/GMT-5')).toBe('Local Time');
      expect(formatLocationLabel(undefined)).toBe('Local Time');
      expect(formatLocationLabel('')).toBe('Local Time');
      expect(formatLocationLabel('   ')).toBe('Local Time');
    });
  });

  describe('formatLocalTimeSnapshot', () => {
    it('formats a deterministic UTC timestamp for a given timezone and locale', () => {
      // 2026-11-30T07:45:00.000Z -> 3:45 PM in Asia/Manila (UTC+8)
      const instant = new Date('2026-11-30T07:45:00.000Z');
      const snapshot = formatLocalTimeSnapshot(instant, {
        timeZone: 'Asia/Manila',
        locale: 'en-US',
      });

      expect(snapshot.timeText).toBe('3:45 PM');
      expect(snapshot.locationLabel).toBe('Manila');
      expect(snapshot.isoDateTime).toBe('2026-11-30T07:45:00.000Z');
      expect(snapshot.timeZoneAbbr.length).toBeGreaterThan(0);
    });

    it('falls back gracefully to local system time when given an invalid timezone', () => {
      const instant = new Date('2026-11-30T07:45:00.000Z');
      const snapshot = formatLocalTimeSnapshot(instant, {
        timeZone: 'Invalid/Zone',
        locale: 'en-US',
      });

      expect(snapshot.locationLabel).toBe('Local Time');
      expect(snapshot.timeText.length).toBeGreaterThan(0);
      expect(snapshot.isoDateTime).toBe('2026-11-30T07:45:00.000Z');
    });
  });
});

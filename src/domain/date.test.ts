import {
  formatLocalDateKey,
  getRecentDateKeys,
  getTodayDateKey,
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
});

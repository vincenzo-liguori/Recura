import { describe, expect, it } from 'vitest';
import {
  addMonths,
  diffDays,
  formatDateShort,
  formatLocalDate,
  formatMonthLabel,
  getDaysInMonth,
  getMonthGrid,
  getTodayLocal,
  isValidDateString,
  parseLocalDate,
  toMonthString,
} from './dates';

describe('local date formatting and parsing', () => {
  it('formats a Date using local calendar fields', () => {
    const d = new Date(2026, 0, 5, 23, 59, 59);
    expect(formatLocalDate(d)).toBe('2026-01-05');
  });

  it('returns a valid YYYY-MM-DD string for getTodayLocal', () => {
    expect(isValidDateString(getTodayLocal())).toBe(true);
  });

  it('validates real dates and rejects impossible ones', () => {
    expect(parseLocalDate('2026-12-13')).not.toBeNull();
    expect(isValidDateString('2024-02-29')).toBe(true);
    expect(isValidDateString('2026-02-29')).toBe(false);
    expect(isValidDateString('2026-04-31')).toBe(false);
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString('13-12-2026')).toBe(false);
  });

  it('extracts month string and formats short date', () => {
    expect(toMonthString('2026-12-13')).toBe('2026-12');
    expect(formatDateShort('2026-03-07')).toBe('07/03/2026');
    expect(() => formatDateShort('invalid')).toThrow();
  });

  it('formats month label in Italian', () => {
    expect(formatMonthLabel('2026-12').toLowerCase()).toBe('dicembre 2026');
  });
});

describe('month navigation and calendar grid', () => {
  it('returns correct days in month including leap years', () => {
    expect(getDaysInMonth('2024-02')).toBe(29);
    expect(getDaysInMonth('2026-02')).toBe(28);
    expect(getDaysInMonth('2026-04')).toBe(30);
    expect(getDaysInMonth('2026-12')).toBe(31);
  });

  it('adds and subtracts months across year boundaries', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-06', 3)).toBe('2026-09');
  });

  it('builds a Monday-first calendar grid padded to full weeks', () => {
    // 2026-12-01 is Tuesday -> 1 leading null (Monday)
    const grid = getMonthGrid('2026-12');
    expect(grid.length % 7).toBe(0);
    expect(grid[0]).toBeNull();
    expect(grid[1]).toBe('2026-12-01');
    expect(grid.filter((c) => c !== null)).toHaveLength(31);
    expect(grid[31]).toBe('2026-12-31');
    // 2026-12-31 is Thursday -> 3 trailing nulls (Fri, Sat, Sun)
    expect(grid[32]).toBeNull();
    expect(grid[33]).toBeNull();
    expect(grid[34]).toBeNull();
    expect(grid).toHaveLength(35);
  });

  it('throws on invalid month strings', () => {
    expect(() => getDaysInMonth('2026-13')).toThrow();
    expect(() => addMonths('invalid', 1)).toThrow();
  });
});

describe('diffDays', () => {
  it('returns 0 for the same day', () => {
    expect(diffDays('2026-12-13', '2026-12-13')).toBe(0);
  });

  it('computes signed day differences', () => {
    expect(diffDays('2026-12-10', '2026-12-13')).toBe(3);
    expect(diffDays('2026-12-13', '2026-12-10')).toBe(-3);
  });

  it('handles DST transitions accurately', () => {
    // Europe DST transitions in 2026: March 29 and October 25
    expect(diffDays('2026-03-28', '2026-03-30')).toBe(2);
    expect(diffDays('2026-10-24', '2026-10-26')).toBe(2);
  });

  it('throws on invalid dates', () => {
    expect(() => diffDays('bad', '2026-12-13')).toThrow();
  });
});

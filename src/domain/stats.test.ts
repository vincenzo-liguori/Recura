import { describe, expect, it } from 'vitest';
import {
  getCategoryPopupStats,
  getCategoryReport,
  getDailyTotals,
  getDayTotalCents,
  getMonthComparison,
  getMonthTotalCents,
  sumExpenses,
} from './stats';
import type { CategoryId, Expense } from './types';

function makeExpense(
  id: string,
  date: string,
  amountCents: number,
  categoryId: CategoryId,
): Expense {
  return {
    id,
    date,
    amountCents,
    categoryId,
    createdAt: `${date}T10:00:00.000Z`,
    updatedAt: `${date}T10:00:00.000Z`,
  };
}

const sampleExpenses: Expense[] = [
  makeExpense('e1', '2026-11-15', 3000, 'supermarket'),
  makeExpense('e2', '2026-11-28', 1500, 'transport'),
  makeExpense('e3', '2026-12-01', 2500, 'supermarket'),
  makeExpense('e4', '2026-12-10', 1200, 'restaurants'),
  makeExpense('e5', '2026-12-13', 800, 'supermarket'),
  makeExpense('e6', '2026-12-13', 1000, 'supermarket'),
  makeExpense('e7', '2026-12-20', 5000, 'supermarket'),
];

describe('totals and comparison', () => {
  it('sums all expenses', () => {
    expect(sumExpenses([])).toBe(0);
    expect(sumExpenses(sampleExpenses)).toBe(15000);
  });

  it('computes day total cents', () => {
    expect(getDayTotalCents(sampleExpenses, '2026-12-13')).toBe(1800);
    expect(getDayTotalCents(sampleExpenses, '2026-12-02')).toBe(0);
  });

  it('computes month total and comparison with previous month', () => {
    expect(getMonthTotalCents(sampleExpenses, '2026-12')).toBe(10500);
    expect(getMonthTotalCents(sampleExpenses, '2026-11')).toBe(4500);
    expect(getMonthComparison(sampleExpenses, '2026-12')).toEqual({
      currentCents: 10500,
      previousCents: 4500,
      diffCents: 6000,
    });
  });

  it('builds daily totals for every day in the month', () => {
    const daily = getDailyTotals(sampleExpenses, '2026-12');
    expect(daily).toHaveLength(31);
    expect(daily[0]).toEqual({ date: '2026-12-01', day: 1, totalCents: 2500 });
    expect(daily[1]).toEqual({ date: '2026-12-02', day: 2, totalCents: 0 });
    expect(daily[12]).toEqual({ date: '2026-12-13', day: 13, totalCents: 1800 });
    expect(daily[19]).toEqual({ date: '2026-12-20', day: 20, totalCents: 5000 });
  });
});

describe('getCategoryPopupStats', () => {
  it('includes same-day expenses, excludes future expenses, and returns daysSinceLast = 0', () => {
    const stats = getCategoryPopupStats(sampleExpenses, 'supermarket', '2026-12-13');
    expect(stats).toEqual({
      lastExpenseDate: '2026-12-13',
      daysSinceLast: 0,
      // e3 (2500) + e5 (800) + e6 (1000); e7 (2026-12-20) is future
      monthTotalCents: 4300,
    });
  });

  it('excludes the expense being edited while keeping other same-day expenses', () => {
    const stats = getCategoryPopupStats(sampleExpenses, 'supermarket', '2026-12-13', 'e6');
    expect(stats).toEqual({
      lastExpenseDate: '2026-12-13',
      daysSinceLast: 0,
      // e3 (2500) + e5 (800); e6 excluded
      monthTotalCents: 3300,
    });
  });

  it('looks back to previous months for lastExpenseDate while keeping monthTotalCents scoped', () => {
    const stats = getCategoryPopupStats(sampleExpenses, 'transport', '2026-12-13');
    expect(stats).toEqual({
      lastExpenseDate: '2026-11-28',
      daysSinceLast: 15,
      monthTotalCents: 0,
    });
  });

  it('returns nulls and 0 when category has no prior expenses', () => {
    const stats = getCategoryPopupStats(sampleExpenses, 'health', '2026-12-13');
    expect(stats).toEqual({
      lastExpenseDate: null,
      daysSinceLast: null,
      monthTotalCents: 0,
    });
  });

  it('falls back to previous expense when the only same-day expense is excluded', () => {
    const expenses = [
      makeExpense('a', '2026-12-01', 1500, 'bills'),
      makeExpense('b', '2026-12-13', 2000, 'bills'),
    ];
    const stats = getCategoryPopupStats(expenses, 'bills', '2026-12-13', 'b');
    expect(stats).toEqual({
      lastExpenseDate: '2026-12-01',
      daysSinceLast: 12,
      monthTotalCents: 1500,
    });
  });
});

describe('getCategoryReport', () => {
  it('includes categories with expenses in either month with previous total and diff', () => {
    const report = getCategoryReport(sampleExpenses, '2026-12');
    expect(report).toEqual([
      {
        categoryId: 'supermarket',
        totalCents: 9300,
        previousTotalCents: 3000,
        diffCents: 6300,
        count: 4,
        lastExpenseDate: '2026-12-20',
      },
      {
        categoryId: 'restaurants',
        totalCents: 1200,
        previousTotalCents: 0,
        diffCents: 1200,
        count: 1,
        lastExpenseDate: '2026-12-10',
      },
      {
        categoryId: 'transport',
        totalCents: 0,
        previousTotalCents: 1500,
        diffCents: -1500,
        count: 0,
        lastExpenseDate: null,
      },
    ]);
  });

  it('returns an empty array when neither month has expenses', () => {
    expect(getCategoryReport(sampleExpenses, '2026-01')).toEqual([]);
  });
});

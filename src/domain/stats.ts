import { addMonths, diffDays, getDaysInMonth, toMonthString } from './dates';
import type {
  CategoryId,
  CategoryPopupStats,
  CategoryReportItem,
  DailyTotal,
  DateString,
  Expense,
  MonthComparison,
  MonthString,
} from './types';

export function sumExpenses(expenses: readonly Expense[]): number {
  return expenses.reduce((sum, expense) => sum + expense.amountCents, 0);
}

export function getDayTotalCents(expenses: readonly Expense[], date: DateString): number {
  let total = 0;
  for (const expense of expenses) {
    if (expense.date === date) {
      total += expense.amountCents;
    }
  }
  return total;
}

export function getMonthTotalCents(expenses: readonly Expense[], month: MonthString): number {
  let total = 0;
  for (const expense of expenses) {
    if (toMonthString(expense.date) === month) {
      total += expense.amountCents;
    }
  }
  return total;
}

export function getMonthComparison(
  expenses: readonly Expense[],
  month: MonthString,
): MonthComparison {
  const previousMonth = addMonths(month, -1);
  const currentCents = getMonthTotalCents(expenses, month);
  const previousCents = getMonthTotalCents(expenses, previousMonth);
  return {
    currentCents,
    previousCents,
    diffCents: currentCents - previousCents,
  };
}

export function getDailyTotals(expenses: readonly Expense[], month: MonthString): DailyTotal[] {
  const daysInMonth = getDaysInMonth(month);
  const totalsByDay = new Map<number, number>();

  for (const expense of expenses) {
    if (toMonthString(expense.date) === month) {
      const day = Number.parseInt(expense.date.slice(8, 10), 10);
      totalsByDay.set(day, (totalsByDay.get(day) ?? 0) + expense.amountCents);
    }
  }

  const result: DailyTotal[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    result.push({
      date: `${month}-${String(day).padStart(2, '0')}`,
      day,
      totalCents: totalsByDay.get(day) ?? 0,
    });
  }
  return result;
}

export function getCategoryPopupStats(
  expenses: readonly Expense[],
  categoryId: CategoryId,
  upToDate: DateString,
  excludeExpenseId?: string,
): CategoryPopupStats {
  const targetMonth = toMonthString(upToDate);
  let lastExpenseDate: DateString | null = null;
  let monthTotalCents = 0;

  for (const expense of expenses) {
    if (expense.categoryId !== categoryId) {
      continue;
    }
    if (excludeExpenseId !== undefined && expense.id === excludeExpenseId) {
      continue;
    }
    if (expense.date > upToDate) {
      continue;
    }

    if (lastExpenseDate === null || expense.date > lastExpenseDate) {
      lastExpenseDate = expense.date;
    }
    if (toMonthString(expense.date) === targetMonth) {
      monthTotalCents += expense.amountCents;
    }
  }

  return {
    lastExpenseDate,
    daysSinceLast: lastExpenseDate === null ? null : diffDays(lastExpenseDate, upToDate),
    monthTotalCents,
  };
}

export function getCategoryReport(
  expenses: readonly Expense[],
  month: MonthString,
): CategoryReportItem[] {
  const previousMonth = addMonths(month, -1);
  const byCategory = new Map<
    CategoryId,
    {
      totalCents: number;
      previousTotalCents: number;
      count: number;
      lastExpenseDate: DateString | null;
    }
  >();

  const ensureEntry = (categoryId: CategoryId) => {
    const existing = byCategory.get(categoryId);
    if (existing) {
      return existing;
    }
    const created = {
      totalCents: 0,
      previousTotalCents: 0,
      count: 0,
      lastExpenseDate: null,
    };
    byCategory.set(categoryId, created);
    return created;
  };

  for (const expense of expenses) {
    const expenseMonth = toMonthString(expense.date);
    if (expenseMonth === month) {
      const entry = ensureEntry(expense.categoryId);
      entry.totalCents += expense.amountCents;
      entry.count += 1;
      if (entry.lastExpenseDate === null || expense.date > entry.lastExpenseDate) {
        entry.lastExpenseDate = expense.date;
      }
    } else if (expenseMonth === previousMonth) {
      const entry = ensureEntry(expense.categoryId);
      entry.previousTotalCents += expense.amountCents;
    }
  }

  return Array.from(byCategory.entries())
    .map(([categoryId, data]) => ({
      categoryId,
      totalCents: data.totalCents,
      previousTotalCents: data.previousTotalCents,
      diffCents: data.totalCents - data.previousTotalCents,
      count: data.count,
      lastExpenseDate: data.lastExpenseDate,
    }))
    .sort((a, b) => {
      if (b.totalCents !== a.totalCents) {
        return b.totalCents - a.totalCents;
      }
      return b.previousTotalCents - a.previousTotalCents;
    });
}

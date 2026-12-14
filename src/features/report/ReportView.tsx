import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '../../components';
import { expenseRepository } from '../../data';
import {
  addMonths,
  formatCents,
  formatDateShort,
  formatMonthLabel,
  getCategoryById,
  getCategoryReport,
  getDailyTotals,
  getMonthComparison,
  getTodayLocal,
  toMonthString,
  type Expense,
  type MonthString,
} from '../../domain';

export interface ReportViewProps {
  readonly month: MonthString;
  readonly onMonthChange: (month: MonthString) => void;
  readonly onBack: () => void;
}

const MIN_YEAR = 2020;
const MIN_MONTH: MonthString = `${MIN_YEAR}-01`;

function capitalize(value: string): string {
  if (value.length === 0) {
    return value;
  }
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatSignedDiffCents(diffCents: number): string {
  if (diffCents > 0) {
    return `+${formatCents(diffCents)}`;
  }
  if (diffCents < 0) {
    return `−${formatCents(Math.abs(diffCents))}`;
  }
  return formatCents(0);
}

function formatTooltipCurrency(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return formatCents(Math.round(value));
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return formatCents(Math.round(parsed));
    }
  }
  return formatCents(0);
}

export function ReportView({ month, onMonthChange, onBack }: ReportViewProps) {
  const [reportData, setReportData] = useState<{
    readonly month: MonthString;
    readonly currentExpenses: Expense[];
    readonly previousExpenses: Expense[];
    readonly errorMessage: string | null;
  } | null>(null);

  const currentYear = Number.parseInt(toMonthString(getTodayLocal()).slice(0, 4), 10);
  const maxMonth: MonthString = `${currentYear + 5}-12`;
  const canGoPrev = month > MIN_MONTH;
  const canGoNext = month < maxMonth;
  const previousMonth = addMonths(month, -1);
  const monthLabel = capitalize(formatMonthLabel(month));
  const previousMonthLabel = formatMonthLabel(previousMonth);

  const isLoading = reportData?.month !== month;
  const currentExpenses = reportData?.month === month ? reportData.currentExpenses : [];
  const previousExpenses = reportData?.month === month ? reportData.previousExpenses : [];
  const errorMessage = reportData?.month === month ? reportData.errorMessage : null;

  useEffect(() => {
    let cancelled = false;
    const prevMonth = addMonths(month, -1);

    Promise.all([expenseRepository.getByMonth(month), expenseRepository.getByMonth(prevMonth)])
      .then(([current, previous]) => {
        if (cancelled) {
          return;
        }
        setReportData({
          month,
          currentExpenses: current,
          previousExpenses: previous,
          errorMessage: null,
        });
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setReportData({
          month,
          currentExpenses: [],
          previousExpenses: [],
          errorMessage: 'Impossibile caricare i dati del resoconto.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [month]);

  const combinedExpenses = [...currentExpenses, ...previousExpenses];
  const comparison = getMonthComparison(combinedExpenses, month);
  const categoryReport = getCategoryReport(combinedExpenses, month);
  const dailyTotals = getDailyTotals(currentExpenses, month);

  const donutData = categoryReport
    .filter((item) => item.totalCents > 0)
    .map((item) => {
      const category = getCategoryById(item.categoryId);
      return {
        categoryId: item.categoryId,
        name: category.label,
        value: item.totalCents,
        color: category.colorVar,
      };
    });

  const hasAnyExpensesInBothMonths = categoryReport.length > 0;

  return (
    <section className="flex flex-col gap-6">
      <header className="flex items-center justify-between gap-2">
        <Button variant="ghost" onClick={onBack} className="-ml-3">
          ← Calendario
        </Button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-text">Resoconto</h1>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            aria-label="Mese precedente"
            disabled={!canGoPrev}
            onClick={() => onMonthChange(addMonths(month, -1))}
            className="px-0"
          >
            <span aria-hidden="true" className="text-lg leading-none">
              ‹
            </span>
          </Button>
          <span className="min-w-36 text-center text-sm font-medium text-text sm:text-base">
            {monthLabel}
          </span>
          <Button
            variant="ghost"
            aria-label="Mese successivo"
            disabled={!canGoNext}
            onClick={() => onMonthChange(addMonths(month, 1))}
            className="px-0"
          >
            <span aria-hidden="true" className="text-lg leading-none">
              ›
            </span>
          </Button>
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-border bg-surface p-4 text-sm text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      {isLoading ? (
        <p className="rounded-[var(--radius-lg)] border border-border bg-surface p-6 text-center text-sm text-text-muted">
          Caricamento…
        </p>
      ) : (
        <>
          <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-5">
            <p className="text-xs font-medium text-text-muted">Totale {monthLabel}</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-text">
              {formatCents(comparison.currentCents)}
            </p>
            <p className="mt-2 text-sm tabular-nums text-text-muted">
              {comparison.diffCents === 0
                ? `In linea con ${previousMonthLabel} (${formatCents(comparison.previousCents)})`
                : `${formatSignedDiffCents(comparison.diffCents)} rispetto a ${previousMonthLabel} (${formatCents(comparison.previousCents)})`}
            </p>
          </div>

          {!hasAnyExpensesInBothMonths ? (
            <p className="rounded-[var(--radius-lg)] border border-border bg-surface p-6 text-center text-sm text-text-muted">
              Nessuna spesa registrata per {monthLabel} né per {previousMonthLabel}.
            </p>
          ) : (
            <>
              {donutData.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
                    <h2 className="mb-2 text-sm font-medium text-text-muted">Per categoria</h2>
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={donutData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius="55%"
                            outerRadius="85%"
                            paddingAngle={2}
                            stroke="none"
                          >
                            {donutData.map((entry) => (
                              <Cell key={entry.categoryId} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(value) => [formatTooltipCurrency(value), 'Totale']}
                            contentStyle={{
                              backgroundColor: 'var(--color-surface)',
                              borderColor: 'var(--color-border)',
                              borderRadius: '0.5rem',
                              color: 'var(--color-text)',
                            }}
                            itemStyle={{ color: 'var(--color-text)' }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
                    <h2 className="mb-2 text-sm font-medium text-text-muted">Per giorno</h2>
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={dailyTotals}
                          margin={{ top: 8, right: 4, left: -16, bottom: 0 }}
                        >
                          <XAxis
                            dataKey="day"
                            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
                            axisLine={{ stroke: 'var(--color-border)' }}
                            tickLine={false}
                            interval="preserveStartEnd"
                          />
                          <YAxis
                            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(val: number) => String(Math.round(val / 100))}
                          />
                          <Tooltip
                            labelFormatter={(label) => `Giorno ${String(label)}`}
                            formatter={(value) => [formatTooltipCurrency(value), 'Totale']}
                            contentStyle={{
                              backgroundColor: 'var(--color-surface)',
                              borderColor: 'var(--color-border)',
                              borderRadius: '0.5rem',
                              color: 'var(--color-text)',
                            }}
                            labelStyle={{ color: 'var(--color-text-muted)' }}
                            itemStyle={{ color: 'var(--color-text)' }}
                          />
                          <Bar
                            dataKey="totalCents"
                            fill="var(--color-accent)"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="rounded-[var(--radius-lg)] border border-border bg-surface p-4 text-center text-sm text-text-muted">
                  Nessuna spesa nel mese corrente. Confronto basato su {previousMonthLabel}.
                </p>
              )}

              <div className="flex flex-col gap-3">
                <h2 className="text-sm font-medium text-text-muted">Dettaglio per categoria</h2>
                <ul className="flex flex-col gap-2">
                  {categoryReport.map((item) => {
                    const category = getCategoryById(item.categoryId);
                    const countLabel =
                      item.count === 1 ? '1 spesa' : `${item.count} spese`;
                    const lastDateLabel = item.lastExpenseDate
                      ? `ultima ${formatDateShort(item.lastExpenseDate)}`
                      : 'nessuna spesa questo mese';

                    return (
                      <li
                        key={item.categoryId}
                        className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-border bg-surface p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className="h-3 w-3 shrink-0 rounded-full"
                              style={{ backgroundColor: category.colorVar }}
                            />
                            <span className="truncate text-sm font-medium text-text">
                              {category.label}
                            </span>
                          </div>
                          <span className="shrink-0 text-base font-semibold tabular-nums text-text">
                            {formatCents(item.totalCents)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs tabular-nums text-text-muted">
                          <span>
                            {countLabel} · {lastDateLabel}
                          </span>
                          <span>
                            Prec. {formatCents(item.previousTotalCents)} ·{' '}
                            <span className="font-medium text-text">
                              {formatSignedDiffCents(item.diffCents)}
                            </span>
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}

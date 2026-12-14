import { useEffect, useState } from 'react';
import { Button } from '../../components';
import { expenseRepository } from '../../data';
import {
  addMonths,
  formatMonthLabel,
  getMonthGrid,
  getTodayLocal,
  toMonthString,
  type DateString,
  type MonthString,
} from '../../domain';

export interface CalendarViewProps {
  readonly month: MonthString;
  readonly onMonthChange: (month: MonthString) => void;
  readonly onSelectDate: (date: DateString) => void;
  readonly onOpenReport: (month: MonthString) => void;
  readonly onOpenBackup: () => void;
}

const WEEKDAY_LABELS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'] as const;
const MONTH_LABELS = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre',
] as const;

const MIN_YEAR = 2020;
const MIN_MONTH: MonthString = `${MIN_YEAR}-01`;

function buildYearOptions(currentYear: number, selectedYear: number): number[] {
  const start = Math.min(MIN_YEAR, selectedYear);
  const end = Math.max(currentYear + 5, selectedYear);
  const years: number[] = [];
  for (let year = start; year <= end; year += 1) {
    years.push(year);
  }
  return years;
}

function formatYearMonth(year: number, monthIndex: number): MonthString {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

function capitalize(value: string): string {
  if (value.length === 0) {
    return value;
  }
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function CalendarView({
  month,
  onMonthChange,
  onSelectDate,
  onOpenReport,
  onOpenBackup,
}: CalendarViewProps) {
  const [monthData, setMonthData] = useState<{
    readonly month: MonthString;
    readonly daysWithExpenses: ReadonlySet<DateString>;
    readonly errorMessage: string | null;
  } | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const today = getTodayLocal();
  const currentMonth = toMonthString(today);
  const currentYear = Number.parseInt(currentMonth.slice(0, 4), 10);
  const selectedYear = Number.parseInt(month.slice(0, 4), 10);
  const selectedMonthIndex = Number.parseInt(month.slice(5, 7), 10) - 1;
  const maxYear = currentYear + 5;
  const maxMonth: MonthString = `${maxYear}-12`;
  const canGoPrev = month > MIN_MONTH;
  const canGoNext = month < maxMonth;
  const yearOptions = buildYearOptions(currentYear, selectedYear);
  const isCurrentMonth = month === currentMonth;
  const cells = getMonthGrid(month);
  const monthLabel = capitalize(formatMonthLabel(month));

  const isLoading = monthData?.month !== month;
  const daysWithExpenses =
    monthData?.month === month ? monthData.daysWithExpenses : new Set<DateString>();
  const errorMessage = monthData?.month === month ? monthData.errorMessage : null;

  useEffect(() => {
    let cancelled = false;

    expenseRepository
      .getByMonth(month)
      .then((expenses) => {
        if (cancelled) {
          return;
        }
        const days = new Set<DateString>();
        for (const expense of expenses) {
          days.add(expense.date);
        }
        setMonthData({ month, daysWithExpenses: days, errorMessage: null });
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setMonthData({
          month,
          daysWithExpenses: new Set(),
          errorMessage: 'Impossibile caricare le spese del mese.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [month]);

  return (
    <section className="flex flex-col gap-6">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold tracking-tight text-text">Recura</h1>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={onOpenBackup}>
            Backup
          </Button>
          <Button variant="secondary" onClick={() => onOpenReport(month)}>
            Resoconto
          </Button>
        </div>
      </header>

      <div
        className="flex flex-col gap-3"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && isPickerOpen) {
            setIsPickerOpen(false);
          }
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              aria-label="Mese precedente"
              disabled={!canGoPrev}
              onClick={() => {
                setIsPickerOpen(false);
                onMonthChange(addMonths(month, -1));
              }}
              className="px-0"
            >
              <span aria-hidden="true" className="text-lg leading-none">
                ‹
              </span>
            </Button>
            <Button
              variant="ghost"
              aria-expanded={isPickerOpen}
              aria-label={`${monthLabel}, seleziona mese e anno`}
              onClick={() => setIsPickerOpen((open) => !open)}
              className="min-w-36 justify-center px-3 text-base font-medium text-text sm:min-w-44 sm:text-lg"
            >
              {monthLabel}
            </Button>
            <Button
              variant="ghost"
              aria-label="Mese successivo"
              disabled={!canGoNext}
              onClick={() => {
                setIsPickerOpen(false);
                onMonthChange(addMonths(month, 1));
              }}
              className="px-0"
            >
              <span aria-hidden="true" className="text-lg leading-none">
                ›
              </span>
            </Button>
          </div>

          <Button
            variant="ghost"
            onClick={() => {
              setIsPickerOpen(false);
              onMonthChange(currentMonth);
            }}
            disabled={isCurrentMonth}
          >
            Oggi
          </Button>
        </div>

        {isPickerOpen ? (
          <div className="flex flex-wrap items-end gap-3 rounded-[var(--radius-md)] border border-border bg-surface p-3">
            <label className="flex min-w-36 flex-1 flex-col gap-1 text-xs font-medium text-text-muted">
              Mese
              <select
                value={selectedMonthIndex}
                onChange={(event) => {
                  const nextMonthIndex = Number.parseInt(event.target.value, 10);
                  onMonthChange(formatYearMonth(selectedYear, nextMonthIndex));
                }}
                className="min-h-11 rounded-[var(--radius-sm)] border border-border bg-bg px-3 text-sm text-text"
              >
                {MONTH_LABELS.map((label, index) => (
                  <option key={label} value={index}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex min-w-24 flex-col gap-1 text-xs font-medium text-text-muted">
              Anno
              <select
                value={selectedYear}
                onChange={(event) => {
                  const nextYear = Number.parseInt(event.target.value, 10);
                  onMonthChange(formatYearMonth(nextYear, selectedMonthIndex));
                }}
                className="min-h-11 rounded-[var(--radius-sm)] border border-border bg-bg px-3 text-sm tabular-nums text-text"
              >
                {yearOptions.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>

            <Button variant="secondary" onClick={() => setIsPickerOpen(false)}>
              Chiudi
            </Button>
          </div>
        ) : null}
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-border bg-surface p-4 text-sm text-text"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-2 sm:p-4">
        <div className="grid grid-cols-7 gap-1 pb-2">
          {WEEKDAY_LABELS.map((label) => (
            <div
              key={label}
              className="py-1 text-center text-xs font-medium text-text-muted"
              aria-hidden="true"
            >
              {label}
            </div>
          ))}
        </div>

        <div
          className="grid grid-cols-7 gap-1"
          role="grid"
          aria-label={`Calendario di ${monthLabel}`}
          aria-busy={isLoading}
        >
          {cells.map((dateStr, index) => {
            if (dateStr === null) {
              return <div key={`empty-${index}`} className="min-h-11" aria-hidden="true" />;
            }

            const dayNumber = Number.parseInt(dateStr.slice(8, 10), 10);
            const isToday = dateStr === today;
            const hasExpenses = daysWithExpenses.has(dateStr);
            const ariaLabel = hasExpenses
              ? `${dayNumber} ${monthLabel}, con spese`
              : `${dayNumber} ${monthLabel}`;

            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => onSelectDate(dateStr)}
                aria-label={ariaLabel}
                aria-current={isToday ? 'date' : undefined}
                className={`relative flex min-h-11 w-full cursor-pointer flex-col items-center justify-center rounded-[var(--radius-sm)] text-sm tabular-nums transition-colors duration-150 hover:bg-bg ${
                  isToday
                    ? 'font-semibold text-accent ring-1 ring-accent/40'
                    : 'font-normal text-text'
                }`}
              >
                <span>{dayNumber}</span>
                <span
                  aria-hidden="true"
                  className={`mt-0.5 h-1.5 w-1.5 rounded-full transition-opacity duration-150 ${
                    hasExpenses ? 'bg-accent opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

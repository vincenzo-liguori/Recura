import type { DateString, MonthString } from './types';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_PATTERN = /^(\d{4})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const monthFormatter = new Intl.DateTimeFormat('it-IT', {
  month: 'long',
  year: 'numeric',
});

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatLocalDate(date: Date): DateString {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

export function getTodayLocal(): DateString {
  return formatLocalDate(new Date());
}

export function parseLocalDate(dateStr: DateString): Date | null {
  const match = DATE_PATTERN.exec(dateStr);
  if (!match) {
    return null;
  }

  const year = Number.parseInt(match[1] ?? '', 10);
  const month = Number.parseInt(match[2] ?? '', 10);
  const day = Number.parseInt(match[3] ?? '', 10);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  return date;
}

export function isValidDateString(value: string): value is DateString {
  return parseLocalDate(value) !== null;
}

export function toMonthString(dateStr: DateString): MonthString {
  return dateStr.slice(0, 7);
}

function parseMonth(month: MonthString): { year: number; monthIndex: number } {
  const match = MONTH_PATTERN.exec(month);
  if (!match) {
    throw new Error(`Formato mese non valido: ${month}`);
  }
  const year = Number.parseInt(match[1] ?? '', 10);
  const monthNumber = Number.parseInt(match[2] ?? '', 10);
  if (monthNumber < 1 || monthNumber > 12) {
    throw new Error(`Mese non valido: ${month}`);
  }
  return { year, monthIndex: monthNumber - 1 };
}

export function getDaysInMonth(month: MonthString): number {
  const { year, monthIndex } = parseMonth(month);
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function getMonthGrid(month: MonthString): Array<DateString | null> {
  const { year, monthIndex } = parseMonth(month);
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  // Settimana da lunedì (0 = lunedì, 6 = domenica)
  const leadingEmpty = (firstDay.getDay() + 6) % 7;
  const cells: Array<DateString | null> = Array.from({ length: leadingEmpty }, () => null);

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(`${year}-${pad2(monthIndex + 1)}-${pad2(day)}`);
  }

  const trailingEmpty = (7 - (cells.length % 7)) % 7;
  for (let i = 0; i < trailingEmpty; i += 1) {
    cells.push(null);
  }

  return cells;
}

export function addMonths(month: MonthString, delta: number): MonthString {
  const { year, monthIndex } = parseMonth(month);
  const target = new Date(year, monthIndex + delta, 1);
  return `${target.getFullYear()}-${pad2(target.getMonth() + 1)}`;
}

export function diffDays(fromDate: DateString, toDate: DateString): number {
  const from = parseLocalDate(fromDate);
  const to = parseLocalDate(toDate);
  if (!from || !to) {
    throw new Error(`Date non valide per diffDays: ${fromDate}, ${toDate}`);
  }

  const fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((toUtc - fromUtc) / MS_PER_DAY);
}

export function formatMonthLabel(month: MonthString): string {
  const { year, monthIndex } = parseMonth(month);
  return monthFormatter.format(new Date(year, monthIndex, 1));
}

export function formatDateShort(dateStr: DateString): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) {
    throw new Error(`Data non valida: ${dateStr}`);
  }
  return `${pad2(parsed.getDate())}/${pad2(parsed.getMonth() + 1)}/${parsed.getFullYear()}`;
}

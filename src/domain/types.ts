export type DateString = string;

export type MonthString = string;

export type CategoryId =
  | 'supermarket'
  | 'restaurants'
  | 'transport'
  | 'car_fuel'
  | 'car_maintenance'
  | 'home'
  | 'bills'
  | 'health'
  | 'leisure'
  | 'subscriptions'
  | 'takeaway'
  | 'other';

export interface Category {
  readonly id: CategoryId;
  readonly label: string;
  readonly colorVar: string;
}

export interface Expense {
  readonly id: string;
  readonly date: DateString;
  readonly amountCents: number;
  readonly categoryId: CategoryId;
  readonly description?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface MonthComparison {
  readonly currentCents: number;
  readonly previousCents: number;
  readonly diffCents: number;
}

export interface DailyTotal {
  readonly date: DateString;
  readonly day: number;
  readonly totalCents: number;
}

export interface CategoryPopupStats {
  readonly lastExpenseDate: DateString | null;
  readonly daysSinceLast: number | null;
  readonly monthTotalCents: number;
}

export interface CategoryReportItem {
  readonly categoryId: CategoryId;
  readonly totalCents: number;
  readonly previousTotalCents: number;
  readonly diffCents: number;
  readonly count: number;
  readonly lastExpenseDate: DateString | null;
}

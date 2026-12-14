import { useEffect, useState } from 'react';
import { expenseRepository } from '../../data';
import {
  formatCents,
  formatDateShort,
  getCategoryById,
  getCategoryPopupStats,
  type CategoryId,
  type CategoryPopupStats,
  type DateString,
} from '../../domain';

export interface CategoryStatsBoxProps {
  readonly categoryId: CategoryId;
  readonly date: DateString;
  readonly excludeExpenseId?: string;
  readonly refreshKey: number;
}

function formatDaysSince(days: number): string {
  if (days === 0) {
    return 'Oggi';
  }
  if (days === 1) {
    return '1 giorno fa';
  }
  return `${days} giorni fa`;
}

export function CategoryStatsBox({
  categoryId,
  date,
  excludeExpenseId,
  refreshKey,
}: CategoryStatsBoxProps) {
  const requestKey = `${categoryId}|${date}|${excludeExpenseId ?? ''}|${refreshKey}`;
  const [state, setState] = useState<{
    readonly requestKey: string;
    readonly stats: CategoryPopupStats | null;
    readonly errorMessage: string | null;
  } | null>(null);

  const category = getCategoryById(categoryId);
  const isLoading = state?.requestKey !== requestKey;
  const stats = state?.requestKey === requestKey ? state.stats : null;
  const errorMessage = state?.requestKey === requestKey ? state.errorMessage : null;

  useEffect(() => {
    let cancelled = false;

    expenseRepository
      .getByCategoryUpToDate(categoryId, date, excludeExpenseId)
      .then((expenses) => {
        if (cancelled) {
          return;
        }
        const computed = getCategoryPopupStats(expenses, categoryId, date, excludeExpenseId);
        setState({ requestKey, stats: computed, errorMessage: null });
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setState({
          requestKey,
          stats: null,
          errorMessage: 'Impossibile caricare le statistiche della categoria.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [categoryId, date, excludeExpenseId, requestKey]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-[var(--radius-md)] border border-border bg-bg p-3 text-sm"
    >
      <div className="mb-2 flex items-center gap-2">
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: category.colorVar }}
        />
        <span className="font-medium text-text">{category.label}</span>
      </div>

      {isLoading ? (
        <p className="text-xs text-text-muted">Caricamento statistiche…</p>
      ) : errorMessage ? (
        <p className="text-xs text-danger">{errorMessage}</p>
      ) : stats === null || stats.lastExpenseDate === null || stats.daysSinceLast === null ? (
        <p className="text-xs text-text-muted">
          Nessuna spesa precedente registrata in questa categoria.
        </p>
      ) : (
        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
          <div className="flex items-baseline justify-between gap-2 sm:flex-col sm:gap-0.5">
            <dt className="text-xs text-text-muted">Ultima spesa</dt>
            <dd className="font-medium tabular-nums text-text">
              {formatDateShort(stats.lastExpenseDate)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-2 sm:flex-col sm:gap-0.5">
            <dt className="text-xs text-text-muted">Giorni trascorsi</dt>
            <dd className="font-medium tabular-nums text-text">
              {formatDaysSince(stats.daysSinceLast)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-2 sm:flex-col sm:gap-0.5">
            <dt className="text-xs text-text-muted">Totale del mese</dt>
            <dd className="font-medium tabular-nums text-text">
              {formatCents(stats.monthTotalCents)}
            </dd>
          </div>
        </dl>
      )}
    </div>
  );
}

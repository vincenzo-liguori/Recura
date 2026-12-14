import { useCallback, useEffect, useState } from 'react';
import { Button, ConfirmDialog } from '../../components';
import { expenseRepository, type CreateExpenseInput } from '../../data';
import {
  formatCents,
  formatDateShort,
  getCategoryById,
  getDayTotalCents,
  type DateString,
  type Expense,
} from '../../domain';
import { ExpenseForm } from './ExpenseForm';

export interface DayViewProps {
  readonly date: DateString;
  readonly onBack: () => void;
}

export function DayView({ date, onBack }: DayViewProps) {
  const [dayData, setDayData] = useState<{
    readonly date: DateString;
    readonly expenses: Expense[];
    readonly errorMessage: string | null;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const isLoading = dayData?.date !== date;
  const expenses = dayData?.date === date ? dayData.expenses : [];
  const loadError = dayData?.date === date ? dayData.errorMessage : null;
  const totalCents = getDayTotalCents(expenses, date);
  const visibleError = actionError ?? loadError;

  const reloadExpenses = useCallback(async (targetDate: DateString) => {
    const items = await expenseRepository.getByDate(targetDate);
    setDayData({ date: targetDate, expenses: items, errorMessage: null });
  }, []);

  useEffect(() => {
    let cancelled = false;

    expenseRepository
      .getByDate(date)
      .then((items) => {
        if (cancelled) {
          return;
        }
        setDayData({ date, expenses: items, errorMessage: null });
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setDayData({
          date,
          expenses: [],
          errorMessage: 'Impossibile caricare le spese di questo giorno.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [date]);

  async function handleSubmit(input: CreateExpenseInput): Promise<void> {
    setActionError(null);
    setIsSubmitting(true);
    try {
      if (editingExpense) {
        await expenseRepository.update(editingExpense.id, input);
        setEditingExpense(null);
      } else {
        await expenseRepository.create(input);
      }
      await reloadExpenses(date);
      setRefreshKey((value) => value + 1);
    } catch {
      setActionError('Impossibile salvare la spesa. Riprova.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!expenseToDelete) {
      return;
    }

    setActionError(null);
    setIsDeleting(true);
    try {
      await expenseRepository.remove(expenseToDelete.id);
      if (editingExpense?.id === expenseToDelete.id) {
        setEditingExpense(null);
      }
      setExpenseToDelete(null);
      await reloadExpenses(date);
      setRefreshKey((value) => value + 1);
    } catch {
      setActionError('Impossibile eliminare la spesa. Riprova.');
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <section className="flex flex-col gap-6">
      <header className="flex items-center justify-between gap-2">
        <Button variant="ghost" onClick={onBack} className="-ml-3">
          ← Calendario
        </Button>
      </header>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight tabular-nums text-text">
          {formatDateShort(date)}
        </h1>
        <p className="text-xl font-semibold tabular-nums text-text" aria-label="Totale del giorno">
          {formatCents(totalCents)}
        </p>
      </div>

      {visibleError ? (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-border bg-surface p-4 text-sm text-danger"
        >
          {visibleError}
        </div>
      ) : null}

      <ExpenseForm
        key={editingExpense?.id ?? `new-${date}`}
        date={date}
        editingExpense={editingExpense}
        isSubmitting={isSubmitting}
        refreshKey={refreshKey}
        onSubmit={handleSubmit}
        onCancelEdit={() => setEditingExpense(null)}
      />

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-text-muted">
          Spese del giorno{expenses.length > 0 ? ` (${expenses.length})` : ''}
        </h2>

        {isLoading ? (
          <p className="rounded-[var(--radius-lg)] border border-border bg-surface p-6 text-center text-sm text-text-muted">
            Caricamento…
          </p>
        ) : expenses.length === 0 ? (
          <p className="rounded-[var(--radius-lg)] border border-border bg-surface p-6 text-center text-sm text-text-muted">
            Nessuna spesa registrata per questo giorno.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {expenses.map((expense) => {
              const category = getCategoryById(expense.categoryId);
              const isBeingEdited = editingExpense?.id === expense.id;

              return (
                <li
                  key={expense.id}
                  className={`flex flex-col gap-3 rounded-[var(--radius-lg)] border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between ${
                    isBeingEdited ? 'border-accent' : 'border-border'
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: category.colorVar }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text">{category.label}</p>
                      {expense.description ? (
                        <p className="mt-0.5 break-words text-sm text-text-muted">
                          {expense.description}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 sm:justify-end">
                    <span className="text-base font-semibold tabular-nums text-text">
                      {formatCents(expense.amountCents)}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setActionError(null);
                          setEditingExpense(expense);
                        }}
                        aria-label={`Modifica spesa ${category.label} da ${formatCents(expense.amountCents)}`}
                      >
                        Modifica
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setExpenseToDelete(expense)}
                        aria-label={`Elimina spesa ${category.label} da ${formatCents(expense.amountCents)}`}
                        className="text-danger hover:text-danger-hover"
                      >
                        Elimina
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={expenseToDelete !== null}
        title="Eliminare questa spesa?"
        message={
          expenseToDelete
            ? `${getCategoryById(expenseToDelete.categoryId).label} · ${formatCents(expenseToDelete.amountCents)}. L'operazione non può essere annullata.`
            : ''
        }
        confirmLabel={isDeleting ? 'Eliminazione…' : 'Elimina'}
        destructive
        isPending={isDeleting}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
        onCancel={() => setExpenseToDelete(null)}
      />
    </section>
  );
}

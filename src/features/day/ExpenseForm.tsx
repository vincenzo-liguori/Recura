import { useState, type FormEvent } from 'react';
import { Button } from '../../components';
import type { CreateExpenseInput } from '../../data';
import {
  CATEGORIES,
  centsToInputString,
  getCategoryById,
  isCategoryId,
  parseAmountToCents,
  type CategoryId,
  type DateString,
  type Expense,
} from '../../domain';

import { CategoryStatsBox } from './CategoryStatsBox';

export interface ExpenseFormProps {
  readonly date: DateString;
  readonly editingExpense: Expense | null;
  readonly isSubmitting: boolean;
  readonly refreshKey: number;
  readonly onSubmit: (input: CreateExpenseInput) => Promise<void>;
  readonly onCancelEdit: () => void;
}

export function ExpenseForm({
  date,
  editingExpense,
  isSubmitting,
  refreshKey,
  onSubmit,
  onCancelEdit,
}: ExpenseFormProps) {
  const [amountInput, setAmountInput] = useState(() =>
    editingExpense ? centsToInputString(editingExpense.amountCents) : '',
  );
  const [categoryId, setCategoryId] = useState<CategoryId | ''>(
    () => editingExpense?.categoryId ?? '',
  );
  const [description, setDescription] = useState(() => editingExpense?.description ?? '');
  const [amountError, setAmountError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  const selectedCategory = categoryId !== '' ? getCategoryById(categoryId) : null;
  const isEditing = editingExpense !== null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsedAmount = parseAmountToCents(amountInput);
    const nextAmountError =
      parsedAmount === null ? 'Inserisci un importo valido maggiore di zero (es. 12,50).' : null;
    const nextCategoryError =
      categoryId === '' || !isCategoryId(categoryId) ? 'Seleziona una categoria.' : null;

    setAmountError(nextAmountError);
    setCategoryError(nextCategoryError);

    if (parsedAmount === null || nextCategoryError !== null || categoryId === '') {
      return;
    }

    await onSubmit({
      date,
      amountCents: parsedAmount,
      categoryId,
      description,
    });

    if (!isEditing) {
      setAmountInput('');
      setCategoryId('');
      setDescription('');
    }
  }

  return (
    <form
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
      noValidate
      className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-border bg-surface p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-text">
          {isEditing ? 'Modifica spesa' : 'Nuova spesa'}
        </h2>
        {isEditing ? (
          <Button variant="ghost" onClick={onCancelEdit} disabled={isSubmitting}>
            Annulla
          </Button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-text">
          Importo (€)
          <input
            type="text"
            inputMode="decimal"
            value={amountInput}
            onChange={(event) => {
              setAmountInput(event.target.value);
              if (amountError) {
                setAmountError(null);
              }
            }}
            placeholder="0,00"
            disabled={isSubmitting}
            aria-invalid={amountError !== null}
            aria-describedby={amountError ? 'expense-amount-error' : undefined}
            className="min-h-11 rounded-[var(--radius-sm)] border border-border bg-bg px-3 text-base font-normal tabular-nums text-text placeholder:text-text-muted"
          />
          {amountError ? (
            <span id="expense-amount-error" role="alert" className="text-xs text-danger">
              {amountError}
            </span>
          ) : null}
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium text-text">
          <span className="flex items-center gap-2">
            Categoria
            {selectedCategory ? (
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: selectedCategory.colorVar }}
              />
            ) : null}
          </span>
          <select
            value={categoryId}
            onChange={(event) => {
              const nextValue = event.target.value;
              setCategoryId(isCategoryId(nextValue) ? nextValue : '');
              if (categoryError) {
                setCategoryError(null);
              }
            }}
            disabled={isSubmitting}
            aria-invalid={categoryError !== null}
            aria-describedby={categoryError ? 'expense-category-error' : undefined}
            className={`min-h-11 rounded-[var(--radius-sm)] border border-border bg-bg px-3 text-base font-normal ${
              categoryId === '' ? 'text-text-muted' : 'text-text'
            }`}
          >
            <option value="">Seleziona categoria</option>
            {CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
          {categoryError ? (
            <span id="expense-category-error" role="alert" className="text-xs text-danger">
              {categoryError}
            </span>
          ) : null}
        </label>
      </div>

      {categoryId !== '' ? (
        <CategoryStatsBox
          categoryId={categoryId}
          date={date}
          excludeExpenseId={editingExpense?.id}
          refreshKey={refreshKey}
        />
      ) : null}

      <label className="flex flex-col gap-1.5 text-sm font-medium text-text">
        <span>
          Descrizione <span className="font-normal text-text-muted">(facoltativa)</span>
        </span>
        <input
          type="text"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Es. Spesa settimanale"
          disabled={isSubmitting}
          className="min-h-11 rounded-[var(--radius-sm)] border border-border bg-bg px-3 text-base font-normal text-text placeholder:text-text-muted"
        />
      </label>

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        {isEditing ? (
          <Button variant="secondary" onClick={onCancelEdit} disabled={isSubmitting}>
            Annulla
          </Button>
        ) : null}
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? 'Salvataggio…' : isEditing ? 'Salva modifiche' : 'Aggiungi spesa'}
        </Button>
      </div>
    </form>
  );
}

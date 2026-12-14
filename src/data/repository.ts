import { isCategoryId, isValidDateString } from '../domain';
import type { CategoryId, DateString, Expense, MonthString } from '../domain';
import { db, type RecuraDatabase } from './db';

export interface CreateExpenseInput {
  readonly date: DateString;
  readonly amountCents: number;
  readonly categoryId: CategoryId;
  readonly description?: string;
}

export interface UpdateExpenseInput {
  readonly date?: DateString;
  readonly amountCents?: number;
  readonly categoryId?: CategoryId;
  readonly description?: string;
}

export interface ExpenseRepository {
  getAll(): Promise<Expense[]>;
  getById(id: string): Promise<Expense | undefined>;
  getByDate(date: DateString): Promise<Expense[]>;
  getByMonth(month: MonthString): Promise<Expense[]>;
  getByCategory(categoryId: CategoryId): Promise<Expense[]>;
  getByCategoryUpToDate(
    categoryId: CategoryId,
    upToDate: DateString,
    excludeId?: string,
  ): Promise<Expense[]>;
  create(input: CreateExpenseInput): Promise<Expense>;
  update(id: string, input: UpdateExpenseInput): Promise<Expense>;
  remove(id: string): Promise<void>;
  replaceAll(expenses: readonly Expense[]): Promise<void>;
}

function assertValidAmountCents(amountCents: number): void {
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    throw new Error(`Importo non valido (attesi centesimi interi > 0): ${amountCents}`);
  }
}

function assertValidDate(date: DateString): void {
  if (!isValidDateString(date)) {
    throw new Error(`Data non valida: ${date}`);
  }
}

function assertValidCategoryId(categoryId: string): asserts categoryId is CategoryId {
  if (!isCategoryId(categoryId)) {
    throw new Error(`Categoria non valida: ${categoryId}`);
  }
}

function normalizeDescription(description: string | undefined): string | undefined {
  if (description === undefined) {
    return undefined;
  }
  const trimmed = description.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function sortByDateDesc(expenses: Expense[]): Expense[] {
  return expenses.sort((a, b) => {
    if (a.date !== b.date) {
      return a.date > b.date ? -1 : 1;
    }
    if (a.createdAt !== b.createdAt) {
      return a.createdAt > b.createdAt ? -1 : 1;
    }
    return 0;
  });
}

function sanitizeExpense(expense: Expense): Expense {
  if (typeof expense.id !== 'string' || expense.id.trim().length === 0) {
    throw new Error('ID spesa non valido');
  }
  assertValidDate(expense.date);
  assertValidAmountCents(expense.amountCents);
  assertValidCategoryId(expense.categoryId);

  if (typeof expense.createdAt !== 'string' || expense.createdAt.trim().length === 0) {
    throw new Error(`Timestamp createdAt non valido per spesa ${expense.id}`);
  }
  if (typeof expense.updatedAt !== 'string' || expense.updatedAt.trim().length === 0) {
    throw new Error(`Timestamp updatedAt non valido per spesa ${expense.id}`);
  }

  const description = normalizeDescription(expense.description);
  return {
    id: expense.id,
    date: expense.date,
    amountCents: expense.amountCents,
    categoryId: expense.categoryId,
    ...(description !== undefined ? { description } : {}),
    createdAt: expense.createdAt,
    updatedAt: expense.updatedAt,
  };
}

export function createDexieExpenseRepository(database: RecuraDatabase): ExpenseRepository {
  return {
    async getAll(): Promise<Expense[]> {
      const items = await database.expenses.toArray();
      return sortByDateDesc(items);
    },

    async getById(id: string): Promise<Expense | undefined> {
      return database.expenses.get(id);
    },

    async getByDate(date: DateString): Promise<Expense[]> {
      const items = await database.expenses.where('date').equals(date).toArray();
      return sortByDateDesc(items);
    },

    async getByMonth(month: MonthString): Promise<Expense[]> {
      const items = await database.expenses
        .where('date')
        .between(`${month}-01`, `${month}-31`, true, true)
        .toArray();
      return sortByDateDesc(items);
    },

    async getByCategory(categoryId: CategoryId): Promise<Expense[]> {
      const items = await database.expenses.where('categoryId').equals(categoryId).toArray();
      return sortByDateDesc(items);
    },

    async getByCategoryUpToDate(
      categoryId: CategoryId,
      upToDate: DateString,
      excludeId?: string,
    ): Promise<Expense[]> {
      const items = await database.expenses
        .where('[categoryId+date]')
        .between([categoryId, '0000-01-01'], [categoryId, upToDate], true, true)
        .toArray();
      const filtered =
        excludeId !== undefined ? items.filter((item) => item.id !== excludeId) : items;
      return sortByDateDesc(filtered);
    },

    async create(input: CreateExpenseInput): Promise<Expense> {
      assertValidDate(input.date);
      assertValidAmountCents(input.amountCents);
      assertValidCategoryId(input.categoryId);

      const now = new Date().toISOString();
      const description = normalizeDescription(input.description);
      const expense: Expense = {
        id: crypto.randomUUID(),
        date: input.date,
        amountCents: input.amountCents,
        categoryId: input.categoryId,
        ...(description !== undefined ? { description } : {}),
        createdAt: now,
        updatedAt: now,
      };

      await database.expenses.add(expense);
      return expense;
    },

    async update(id: string, input: UpdateExpenseInput): Promise<Expense> {
      return database.transaction('rw', database.expenses, async () => {
        const existing = await database.expenses.get(id);
        if (!existing) {
          throw new Error(`Spesa non trovata: ${id}`);
        }

        const date = input.date ?? existing.date;
        const amountCents = input.amountCents ?? existing.amountCents;
        const categoryId = input.categoryId ?? existing.categoryId;
        assertValidDate(date);
        assertValidAmountCents(amountCents);
        assertValidCategoryId(categoryId);

        const rawDescription =
          'description' in input ? input.description : existing.description;
        const description = normalizeDescription(rawDescription);

        const updated: Expense = {
          id: existing.id,
          date,
          amountCents,
          categoryId,
          ...(description !== undefined ? { description } : {}),
          createdAt: existing.createdAt,
          updatedAt: new Date().toISOString(),
        };

        await database.expenses.put(updated);
        return updated;
      });
    },

    async remove(id: string): Promise<void> {
      await database.expenses.delete(id);
    },

    async replaceAll(expenses: readonly Expense[]): Promise<void> {
      const sanitized = expenses.map(sanitizeExpense);

      await database.transaction('rw', database.expenses, async () => {
        await database.expenses.clear();
        if (sanitized.length > 0) {
          await database.expenses.bulkPut(sanitized);
        }
      });
    },
  };
}

export const expenseRepository: ExpenseRepository = createDexieExpenseRepository(db);

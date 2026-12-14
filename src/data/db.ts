import Dexie, { type EntityTable } from 'dexie';
import type { Expense } from '../domain';

export class RecuraDatabase extends Dexie {
  expenses!: EntityTable<Expense, 'id'>;

  constructor(name = 'recura') {
    super(name);
    this.version(1).stores({
      expenses: 'id, date, categoryId, [categoryId+date]',
    });
  }
}

export function createDatabase(name = 'recura'): RecuraDatabase {
  return new RecuraDatabase(name);
}

export const db = createDatabase();

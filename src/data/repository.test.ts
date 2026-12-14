import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Expense } from '../domain';
import { createDatabase, type RecuraDatabase } from './db';
import { createDexieExpenseRepository, type ExpenseRepository } from './repository';

let database: RecuraDatabase;
let repo: ExpenseRepository;
let dbCounter = 0;

beforeEach(() => {
  dbCounter += 1;
  database = createDatabase(`recura-test-${dbCounter}`);
  repo = createDexieExpenseRepository(database);
});

afterEach(async () => {
  await database.delete();
});

describe('expenseRepository CRUD', () => {
  it('creates, reads, updates, and removes an expense', async () => {
    const created = await repo.create({
      date: '2026-12-14',
      amountCents: 1250,
      categoryId: 'supermarket',
      description: '  Spesa settimanale  ',
    });

    expect(created.id).toBeTruthy();
    expect(created.description).toBe('Spesa settimanale');
    expect(created.createdAt).toBeTruthy();
    expect(created.updatedAt).toBe(created.createdAt);

    const found = await repo.getById(created.id);
    expect(found).toEqual(created);

    const updated = await repo.update(created.id, {
      amountCents: 1500,
      description: '   ',
    });
    expect(updated.amountCents).toBe(1500);
    expect(updated.description).toBeUndefined();
    expect(updated.createdAt).toBe(created.createdAt);

    await repo.remove(created.id);
    expect(await repo.getById(created.id)).toBeUndefined();
  });

  it('omits empty description on create', async () => {
    const created = await repo.create({
      date: '2026-12-14',
      amountCents: 500,
      categoryId: 'transport',
      description: '   ',
    });
    expect('description' in created).toBe(false);
  });

  it('validates amountCents and date on create and update', async () => {
    await expect(
      repo.create({ date: '2026-12-14', amountCents: 0, categoryId: 'other' }),
    ).rejects.toThrow();
    await expect(
      repo.create({ date: '2026-12-14', amountCents: 12.5, categoryId: 'other' }),
    ).rejects.toThrow();
    await expect(
      repo.create({ date: '2026-02-30', amountCents: 100, categoryId: 'other' }),
    ).rejects.toThrow();

    await expect(repo.update('missing-id', { amountCents: 200 })).rejects.toThrow();
  });
});

describe('expenseRepository queries', () => {
  it('queries by date, month, category, and category up to date', async () => {
    const e1 = await repo.create({
      date: '2026-11-30',
      amountCents: 3000,
      categoryId: 'supermarket',
    });
    const e2 = await repo.create({
      date: '2026-12-01',
      amountCents: 1200,
      categoryId: 'supermarket',
    });
    const e3 = await repo.create({
      date: '2026-12-14',
      amountCents: 800,
      categoryId: 'supermarket',
    });
    const e4 = await repo.create({
      date: '2026-12-14',
      amountCents: 1500,
      categoryId: 'restaurants',
    });
    const e5 = await repo.create({
      date: '2026-12-31',
      amountCents: 900,
      categoryId: 'supermarket',
    });

    const all = await repo.getAll();
    expect(all).toHaveLength(5);

    const onDec14 = await repo.getByDate('2026-12-14');
    expect(onDec14.map((e) => e.id).sort()).toEqual([e3.id, e4.id].sort());

    const inDec = await repo.getByMonth('2026-12');
    expect(inDec.map((e) => e.id).sort()).toEqual([e2.id, e3.id, e4.id, e5.id].sort());

    const inNov = await repo.getByMonth('2026-11');
    expect(inNov.map((e) => e.id)).toEqual([e1.id]);

    const supermarket = await repo.getByCategory('supermarket');
    expect(supermarket.map((e) => e.id)).toEqual([e5.id, e3.id, e2.id, e1.id]);

    const upToDec14 = await repo.getByCategoryUpToDate('supermarket', '2026-12-14');
    expect(upToDec14.map((e) => e.id)).toEqual([e3.id, e2.id, e1.id]);

    const upToDec14Excluded = await repo.getByCategoryUpToDate('supermarket', '2026-12-14', e3.id);
    expect(upToDec14Excluded.map((e) => e.id)).toEqual([e2.id, e1.id]);
  });
});

describe('expenseRepository replaceAll', () => {
  it('replaces all existing expenses when input is valid', async () => {
    await repo.create({ date: '2026-12-01', amountCents: 1000, categoryId: 'home' });

    const replacement: Expense[] = [
      {
        id: 'new-1',
        date: '2026-12-10',
        amountCents: 2500,
        categoryId: 'bills',
        description: 'Bolletta luce',
        createdAt: '2026-12-10T09:00:00.000Z',
        updatedAt: '2026-12-10T09:00:00.000Z',
      },
    ];

    await repo.replaceAll(replacement);
    expect(await repo.getAll()).toEqual(replacement);
  });

  it('keeps existing data untouched if validation fails', async () => {
    const existing = await repo.create({
      date: '2026-12-01',
      amountCents: 1000,
      categoryId: 'home',
    });

    const invalidReplacement: Expense[] = [
      {
        id: 'valid-1',
        date: '2026-12-10',
        amountCents: 2500,
        categoryId: 'bills',
        createdAt: '2026-12-10T09:00:00.000Z',
        updatedAt: '2026-12-10T09:00:00.000Z',
      },
      {
        id: 'invalid-1',
        date: '2026-12-11',
        amountCents: -50,
        categoryId: 'bills',
        createdAt: '2026-12-11T09:00:00.000Z',
        updatedAt: '2026-12-11T09:00:00.000Z',
      },
    ];

    await expect(repo.replaceAll(invalidReplacement)).rejects.toThrow();
    expect(await repo.getAll()).toEqual([existing]);
  });

  it('rolls back and keeps existing data untouched if bulkPut fails mid-transaction', async () => {
    const existing = await repo.create({
      date: '2026-12-02',
      amountCents: 4200,
      categoryId: 'supermarket',
      description: 'Esistente',
    });

    const bulkPutSpy = vi
      .spyOn(database.expenses, 'bulkPut')
      .mockRejectedValueOnce(new Error('Simulated storage failure'));

    const replacement: Expense[] = [
      {
        id: 'new-1',
        date: '2026-12-10',
        amountCents: 2500,
        categoryId: 'bills',
        createdAt: '2026-12-10T09:00:00.000Z',
        updatedAt: '2026-12-10T09:00:00.000Z',
      },
    ];

    await expect(repo.replaceAll(replacement)).rejects.toThrow('Simulated storage failure');
    bulkPutSpy.mockRestore();

    expect(await repo.getAll()).toEqual([existing]);
  });
});

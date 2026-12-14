import { describe, expect, it } from 'vitest';
import { BACKUP_VERSION, parseAndValidateBackup, serializeBackup } from './backup';
import type { Expense } from './types';

const sampleExpenses: Expense[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    date: '2026-12-10',
    amountCents: 1250,
    categoryId: 'supermarket',
    description: 'Spesa settimanale',
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    date: '2026-12-11',
    amountCents: 800,
    categoryId: 'transport',
    createdAt: '2026-12-11T09:00:00.000Z',
    updatedAt: '2026-12-11T09:00:00.000Z',
  },
];

describe('backup serialization and validation', () => {
  it('round-trips a valid backup', () => {
    const raw = serializeBackup(sampleExpenses, '2026-12-14T12:00:00.000Z');
    const result = parseAndValidateBackup(raw);
    expect(result).toEqual({
      ok: true,
      payload: {
        version: BACKUP_VERSION,
        exportedAt: '2026-12-14T12:00:00.000Z',
        expenses: sampleExpenses,
      },
    });
  });

  it('accepts an empty expenses array', () => {
    const raw = serializeBackup([], '2026-12-14T12:00:00.000Z');
    const result = parseAndValidateBackup(raw);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.payload.expenses).toEqual([]);
    }
  });

  it('normalizes empty description strings', () => {
    const raw = JSON.stringify({
      version: 1,
      exportedAt: '2026-12-14T12:00:00.000Z',
      expenses: [
        {
          id: 'id-1',
          date: '2026-12-10',
          amountCents: 500,
          categoryId: 'other',
          description: '   ',
          createdAt: '2026-12-10T10:00:00.000Z',
          updatedAt: '2026-12-10T10:00:00.000Z',
        },
      ],
    });
    const result = parseAndValidateBackup(raw);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect('description' in (result.payload.expenses[0] ?? {})).toBe(false);
    }
  });

  it('rejects malformed JSON and invalid top-level structure', () => {
    expect(parseAndValidateBackup('{not json')).toMatchObject({ ok: false });
    expect(parseAndValidateBackup('[]')).toMatchObject({ ok: false });
    expect(
      parseAndValidateBackup(JSON.stringify({ version: 2, exportedAt: '2026-12-14T12:00:00.000Z', expenses: [] })),
    ).toMatchObject({ ok: false });
    expect(
      parseAndValidateBackup(JSON.stringify({ version: 1, exportedAt: 'invalid', expenses: [] })),
    ).toMatchObject({ ok: false });
    expect(
      parseAndValidateBackup(
        JSON.stringify({ version: 1, exportedAt: '2026-12-14T12:00:00.000Z', expenses: {} }),
      ),
    ).toMatchObject({ ok: false });
  });

  it('rejects duplicate ids, invalid amounts, dates, categories, and timestamps', () => {
    const base = {
      id: 'id-1',
      date: '2026-12-10',
      amountCents: 500,
      categoryId: 'other',
      createdAt: '2026-12-10T10:00:00.000Z',
      updatedAt: '2026-12-10T10:00:00.000Z',
    };

    const wrap = (expenses: unknown[]) =>
      JSON.stringify({ version: 1, exportedAt: '2026-12-14T12:00:00.000Z', expenses });

    expect(parseAndValidateBackup(wrap([base, base]))).toMatchObject({ ok: false });
    expect(parseAndValidateBackup(wrap([{ ...base, id: '' }]))).toMatchObject({ ok: false });
    expect(parseAndValidateBackup(wrap([{ ...base, date: '2026-02-30' }]))).toMatchObject({
      ok: false,
    });
    expect(parseAndValidateBackup(wrap([{ ...base, amountCents: 0 }]))).toMatchObject({
      ok: false,
    });
    expect(parseAndValidateBackup(wrap([{ ...base, amountCents: 12.5 }]))).toMatchObject({
      ok: false,
    });
    expect(parseAndValidateBackup(wrap([{ ...base, categoryId: 'invalid' }]))).toMatchObject({
      ok: false,
    });
    expect(parseAndValidateBackup(wrap([{ ...base, description: 123 }]))).toMatchObject({
      ok: false,
    });
    expect(parseAndValidateBackup(wrap([{ ...base, createdAt: 'nope' }]))).toMatchObject({
      ok: false,
    });
    expect(parseAndValidateBackup(wrap([{ ...base, updatedAt: '' }]))).toMatchObject({
      ok: false,
    });
  });
});

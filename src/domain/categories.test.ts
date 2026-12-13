import { describe, expect, it } from 'vitest';
import { CATEGORIES, CATEGORY_BY_ID, getCategoryById, isCategoryId } from './categories';

describe('categories', () => {
  it('defines the 12 fixed categories from the specification', () => {
    expect(CATEGORIES).toHaveLength(12);
    expect(CATEGORIES.map((c) => c.label)).toEqual([
      'Supermercato',
      'Ristoranti e bar',
      'Trasporti',
      'Macchina: rifornimento',
      'Macchina: manutenzione',
      'Casa',
      'Bollette',
      'Salute',
      'Svago',
      'Abbonamenti',
      'Asporto',
      'Altro',
    ]);
  });

  it('uses unique ids and CSS color variables', () => {
    const ids = new Set(CATEGORIES.map((c) => c.id));
    const colors = new Set(CATEGORIES.map((c) => c.colorVar));
    expect(ids.size).toBe(12);
    expect(colors.size).toBe(12);
    for (const category of CATEGORIES) {
      expect(category.colorVar).toMatch(/^var\(--color-cat-[a-z-]+\)$/);
    }
  });

  it('validates and looks up categories by id', () => {
    expect(isCategoryId('supermarket')).toBe(true);
    expect(isCategoryId('unknown')).toBe(false);
    expect(getCategoryById('bills')).toBe(CATEGORY_BY_ID.bills);
    expect(getCategoryById('bills').label).toBe('Bollette');
  });
});

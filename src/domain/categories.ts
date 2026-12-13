import type { Category, CategoryId } from './types';

export const CATEGORIES: readonly Category[] = [
  { id: 'supermarket', label: 'Supermercato', colorVar: 'var(--color-cat-supermarket)' },
  { id: 'restaurants', label: 'Ristoranti e bar', colorVar: 'var(--color-cat-restaurants)' },
  { id: 'transport', label: 'Trasporti', colorVar: 'var(--color-cat-transport)' },
  { id: 'car_fuel', label: 'Macchina: rifornimento', colorVar: 'var(--color-cat-car-fuel)' },
  {
    id: 'car_maintenance',
    label: 'Macchina: manutenzione',
    colorVar: 'var(--color-cat-car-maintenance)',
  },
  { id: 'home', label: 'Casa', colorVar: 'var(--color-cat-home)' },
  { id: 'bills', label: 'Bollette', colorVar: 'var(--color-cat-bills)' },
  { id: 'health', label: 'Salute', colorVar: 'var(--color-cat-health)' },
  { id: 'leisure', label: 'Svago', colorVar: 'var(--color-cat-leisure)' },
  { id: 'subscriptions', label: 'Abbonamenti', colorVar: 'var(--color-cat-subscriptions)' },
  { id: 'takeaway', label: 'Asporto', colorVar: 'var(--color-cat-takeaway)' },
  { id: 'other', label: 'Altro', colorVar: 'var(--color-cat-other)' },
] as const;

export const CATEGORY_BY_ID: Readonly<Record<CategoryId, Category>> = CATEGORIES.reduce(
  (acc, category) => {
    acc[category.id] = category;
    return acc;
  },
  {} as Record<CategoryId, Category>,
);

export function isCategoryId(value: string): value is CategoryId {
  return Object.prototype.hasOwnProperty.call(CATEGORY_BY_ID, value);
}

export function getCategoryById(id: CategoryId): Category {
  return CATEGORY_BY_ID[id];
}

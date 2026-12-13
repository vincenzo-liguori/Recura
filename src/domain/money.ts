const AMOUNT_PATTERN = /^\d+(?:[.,]\d{1,2})?$/;

const eurFormatter = new Intl.NumberFormat('it-IT', {
  style: 'currency',
  currency: 'EUR',
});

export function parseAmountToCents(input: string): number | null {
  const trimmed = input.trim();
  if (!AMOUNT_PATTERN.test(trimmed)) {
    return null;
  }

  const normalized = trimmed.replace(',', '.');
  const [integerPart = '0', fractionalPart = ''] = normalized.split('.');
  const euros = Number.parseInt(integerPart, 10);
  const cents = Number.parseInt(fractionalPart.padEnd(2, '0'), 10);

  if (!Number.isSafeInteger(euros) || !Number.isSafeInteger(cents)) {
    return null;
  }

  const total = euros * 100 + cents;
  if (!Number.isSafeInteger(total) || total <= 0) {
    return null;
  }

  return total;
}

export function formatCents(cents: number): string {
  return eurFormatter.format(cents / 100);
}

export function centsToInputString(cents: number): string {
  const abs = Math.abs(Math.trunc(cents));
  const euros = Math.floor(abs / 100);
  const remainder = String(abs % 100).padStart(2, '0');
  const sign = cents < 0 ? '-' : '';
  return `${sign}${euros},${remainder}`;
}

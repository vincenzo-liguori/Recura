import { describe, expect, it } from 'vitest';
import { centsToInputString, formatCents, parseAmountToCents } from './money';

describe('parseAmountToCents', () => {
  it('accepts comma decimal separator', () => {
    expect(parseAmountToCents('12,50')).toBe(1250);
    expect(parseAmountToCents('12,5')).toBe(1250);
    expect(parseAmountToCents('0,05')).toBe(5);
    expect(parseAmountToCents('19,99')).toBe(1999);
    expect(parseAmountToCents('0,29')).toBe(29);
  });

  it('accepts dot decimal separator', () => {
    expect(parseAmountToCents('12.50')).toBe(1250);
    expect(parseAmountToCents('12.5')).toBe(1250);
    expect(parseAmountToCents('19.99')).toBe(1999);
  });

  it('accepts integers and trims whitespace', () => {
    expect(parseAmountToCents('12')).toBe(1200);
    expect(parseAmountToCents('  7,30  ')).toBe(730);
    expect(parseAmountToCents('1200')).toBe(120000);
  });

  it('rejects thousands separators in input', () => {
    expect(parseAmountToCents('1.200,50')).toBeNull();
    expect(parseAmountToCents('1,200.50')).toBeNull();
    expect(parseAmountToCents('1.200')).toBeNull();
    expect(parseAmountToCents('1,200')).toBeNull();
    expect(parseAmountToCents('1 200,50')).toBeNull();
  });

  it('rejects zero, negative, empty, non-numeric, and >2 decimals', () => {
    expect(parseAmountToCents('')).toBeNull();
    expect(parseAmountToCents('   ')).toBeNull();
    expect(parseAmountToCents('0')).toBeNull();
    expect(parseAmountToCents('0,00')).toBeNull();
    expect(parseAmountToCents('0.00')).toBeNull();
    expect(parseAmountToCents('-5,00')).toBeNull();
    expect(parseAmountToCents('12,345')).toBeNull();
    expect(parseAmountToCents('12.345')).toBeNull();
    expect(parseAmountToCents('12,')).toBeNull();
    expect(parseAmountToCents(',50')).toBeNull();
    expect(parseAmountToCents('12€')).toBeNull();
    expect(parseAmountToCents('abc')).toBeNull();
  });
});

describe('formatCents', () => {
  it('formats cents in it-IT EUR format', () => {
    const normalized = formatCents(1250).replace(/\u00a0/g, ' ');
    expect(normalized).toBe('12,50 €');

    const zero = formatCents(0).replace(/\u00a0/g, ' ');
    expect(zero).toBe('0,00 €');
  });
});

describe('centsToInputString', () => {
  it('formats cents with comma for form editing', () => {
    expect(centsToInputString(1250)).toBe('12,50');
    expect(centsToInputString(5)).toBe('0,05');
    expect(centsToInputString(10000)).toBe('100,00');
  });
});

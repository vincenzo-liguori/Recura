import { describe, expect, it } from 'vitest';
import { parseHash, routeToHash } from './routing';

describe('parseHash', () => {
  it('returns calendar for empty or root hashes', () => {
    expect(parseHash('')).toEqual({ name: 'calendar' });
    expect(parseHash('#')).toEqual({ name: 'calendar' });
    expect(parseHash('#/')).toEqual({ name: 'calendar' });
    expect(parseHash('/')).toEqual({ name: 'calendar' });
  });

  it('parses valid day routes', () => {
    expect(parseHash('#/day/2026-12-14')).toEqual({ name: 'day', date: '2026-12-14' });
    expect(parseHash('#/day/2024-02-29/')).toEqual({ name: 'day', date: '2024-02-29' });
  });

  it('falls back to calendar for invalid day routes', () => {
    expect(parseHash('#/day')).toEqual({ name: 'calendar' });
    expect(parseHash('#/day/2026-02-30')).toEqual({ name: 'calendar' });
    expect(parseHash('#/day/not-a-date')).toEqual({ name: 'calendar' });
    expect(parseHash('#/day/2026-12-14/extra')).toEqual({ name: 'calendar' });
  });

  it('parses valid report routes', () => {
    expect(parseHash('#/report/2026-12')).toEqual({ name: 'report', month: '2026-12' });
    expect(parseHash('#/report/2026-01')).toEqual({ name: 'report', month: '2026-01' });
  });

  it('falls back to calendar for invalid report routes', () => {
    expect(parseHash('#/report')).toEqual({ name: 'calendar' });
    expect(parseHash('#/report/2026-13')).toEqual({ name: 'calendar' });
    expect(parseHash('#/report/2026-00')).toEqual({ name: 'calendar' });
    expect(parseHash('#/report/2026-12/extra')).toEqual({ name: 'calendar' });
  });

  it('parses backup route and rejects extra segments', () => {
    expect(parseHash('#/backup')).toEqual({ name: 'backup' });
    expect(parseHash('#/backup/extra')).toEqual({ name: 'calendar' });
  });

  it('falls back to calendar for unknown routes', () => {
    expect(parseHash('#/unknown')).toEqual({ name: 'calendar' });
    expect(parseHash('#/settings/theme')).toEqual({ name: 'calendar' });
  });
});

describe('routeToHash', () => {
  it('serializes all routes and round-trips through parseHash', () => {
    const routes = [
      { name: 'calendar' as const },
      { name: 'day' as const, date: '2026-12-14' },
      { name: 'report' as const, month: '2026-12' },
      { name: 'backup' as const },
    ];

    for (const route of routes) {
      const hash = routeToHash(route);
      expect(parseHash(hash)).toEqual(route);
    }
  });
});

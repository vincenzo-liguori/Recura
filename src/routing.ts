import { useCallback, useEffect, useState } from 'react';
import { isValidDateString, type DateString, type MonthString } from './domain';

export type Route =
  | { readonly name: 'calendar' }
  | { readonly name: 'day'; readonly date: DateString }
  | { readonly name: 'report'; readonly month: MonthString }
  | { readonly name: 'backup' };

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function isValidMonthString(value: string): value is MonthString {
  return MONTH_PATTERN.test(value);
}

export function parseHash(hash: string): Route {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const path = raw.replace(/^\/+/, '').replace(/\/+$/, '');

  if (path === '') {
    return { name: 'calendar' };
  }

  const segments = path.split('/');

  if (segments[0] === 'day' && segments.length === 2) {
    const date = segments[1] ?? '';
    if (isValidDateString(date)) {
      return { name: 'day', date };
    }
    return { name: 'calendar' };
  }

  if (segments[0] === 'report' && segments.length === 2) {
    const month = segments[1] ?? '';
    if (isValidMonthString(month)) {
      return { name: 'report', month };
    }
    return { name: 'calendar' };
  }

  if (segments[0] === 'backup' && segments.length === 1) {
    return { name: 'backup' };
  }

  return { name: 'calendar' };
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'calendar':
      return '#/';
    case 'day':
      return `#/day/${route.date}`;
    case 'report':
      return `#/report/${route.month}`;
    case 'backup':
      return '#/backup';
  }
}

export function useHashRoute(): {
  readonly route: Route;
  readonly navigate: (route: Route) => void;
} {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseHash(window.location.hash));
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  const navigate = useCallback((nextRoute: Route) => {
    const nextHash = routeToHash(nextRoute);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute(nextRoute);
    }
  }, []);

  return { route, navigate };
}

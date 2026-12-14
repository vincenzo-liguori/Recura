import { useState } from 'react';
import { Button } from './components';
import {
  formatDateShort,
  formatMonthLabel,
  getTodayLocal,
  toMonthString,
  type MonthString,
} from './domain';
import { CalendarView } from './features/calendar';
import { useHashRoute, type Route } from './routing';

function getRouteMonth(route: Route): MonthString | null {
  if (route.name === 'day') {
    return toMonthString(route.date);
  }
  if (route.name === 'report') {
    return route.month;
  }
  return null;
}

export function App() {
  const { route, navigate } = useHashRoute();
  const [lastCalendarMonth, setLastCalendarMonth] = useState<MonthString>(
    () => getRouteMonth(route) ?? toMonthString(getTodayLocal()),
  );

  const routeMonth = getRouteMonth(route);
  if (routeMonth !== null && routeMonth !== lastCalendarMonth) {
    setLastCalendarMonth(routeMonth);
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[var(--spacing-container-max)] px-4 py-6 sm:px-6 sm:py-10">
      {route.name === 'calendar' ? (
        <CalendarView
          month={lastCalendarMonth}
          onMonthChange={setLastCalendarMonth}
          onSelectDate={(date) => navigate({ name: 'day', date })}
          onOpenReport={(month) => navigate({ name: 'report', month })}
        />
      ) : null}

      {route.name === 'day' ? (
        <section className="flex flex-col gap-6">
          <header className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => navigate({ name: 'calendar' })}>
              ← Calendario
            </Button>
          </header>
          <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-6">
            <h1 className="text-xl font-semibold text-text tabular-nums">
              {formatDateShort(route.date)}
            </h1>
            <p className="mt-2 text-sm text-text-muted">
              La schermata delle spese del giorno sarà disponibile nella prossima versione.
            </p>
          </div>
        </section>
      ) : null}

      {route.name === 'report' ? (
        <section className="flex flex-col gap-6">
          <header className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => navigate({ name: 'calendar' })}>
              ← Calendario
            </Button>
          </header>
          <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-6">
            <h1 className="text-xl font-semibold text-text">
              Resoconto · {formatMonthLabel(route.month)}
            </h1>
            <p className="mt-2 text-sm text-text-muted">
              Il resoconto mensile sarà disponibile nella prossima versione.
            </p>
          </div>
        </section>
      ) : null}

      {route.name === 'backup' ? (
        <section className="flex flex-col gap-6">
          <header className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => navigate({ name: 'calendar' })}>
              ← Calendario
            </Button>
          </header>
          <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-6">
            <h1 className="text-xl font-semibold text-text">Backup</h1>
            <p className="mt-2 text-sm text-text-muted">
              Esportazione e importazione saranno disponibili nella prossima versione.
            </p>
          </div>
        </section>
      ) : null}
    </main>
  );
}

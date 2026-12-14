import { useState } from 'react';
import { getTodayLocal, toMonthString, type MonthString } from './domain';
import { BackupView } from './features/backup';
import { CalendarView } from './features/calendar';
import { DayView } from './features/day';
import { ReportView } from './features/report';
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
          onOpenBackup={() => navigate({ name: 'backup' })}
        />
      ) : null}

      {route.name === 'day' ? (
        <DayView key={route.date} date={route.date} onBack={() => navigate({ name: 'calendar' })} />
      ) : null}

      {route.name === 'report' ? (
        <ReportView
          month={route.month}
          onMonthChange={(month) => navigate({ name: 'report', month })}
          onBack={() => navigate({ name: 'calendar' })}
        />
      ) : null}

      {route.name === 'backup' ? (
        <BackupView onBack={() => navigate({ name: 'calendar' })} />
      ) : null}
    </main>
  );
}

import { useEffect, useState } from 'react';

import { type CalendarFailure, reportCalendarFailure } from '@/lib/analytics';
import {
  type Calendar,
  type Mode,
  parseCalendar,
  sessionStatus,
} from '@/lib/calendar';
import { readStorage, writeStorage } from '@/lib/safe-storage';

const url =
  'https://data.finki-hub.com/items/academic_calendar?fields=cycle,name,starts,ends,imported_at&filter[cycle][_eq]=first&sort=starts&limit=-1';
const cacheKey = 'exam-calendar-v1';

const cachedCalendar = () => {
  try {
    return parseCalendar(JSON.parse(readStorage(cacheKey) ?? 'null'));
  } catch {
    return null;
  }
};

const failureOf = (error: unknown): CalendarFailure => {
  if (error instanceof SyntaxError) return 'invalid';
  return error instanceof DOMException && error.name === 'TimeoutError'
    ? 'timeout'
    : 'network';
};

const reportFailure = (reason: CalendarFailure) => {
  const cached = cachedCalendar();
  reportCalendarFailure(
    reason,
    cached !== null && sessionStatus(cached, Date.now()) !== null,
  );
};

export const useCalendar = (mode?: Mode) => {
  const [calendar, setCalendar] = useState<Calendar | null>(cachedCalendar);
  const [now, setNow] = useState(Date.now);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      // Align to the minute so a tab open over midnight changes immediately.
      clearTimeout(timer);
      timer = setTimeout(tick, 60_000 - (time % 60_000));
    };
    const refreshOnReturn = () => {
      if (document.visibilityState !== 'visible') return;
      tick();
      setAttempt((value) => value + 1);
    };
    tick();
    document.addEventListener('visibilitychange', refreshOnReturn);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refreshOnReturn);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const refresh = async () => {
      try {
        const response = await fetch(url, {
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(10_000),
          ]),
        });
        if (!response.ok) {
          reportFailure('http');
          return;
        }
        const payload: unknown = await response.json();
        const next = parseCalendar(payload);
        if (next && !controller.signal.aborted) {
          setCalendar(next);
          writeStorage(cacheKey, JSON.stringify(payload));
        }
        if (!next) reportFailure('invalid');
        else if (!sessionStatus(next, Date.now()))
          reportCalendarFailure('no_status', false);
      } catch (error) {
        // Keep the last successful import. sessionStatus checks its age.
        if (!controller.signal.aborted) reportFailure(failureOf(error));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void refresh();
    return () => {
      controller.abort();
    };
  }, [attempt]);

  return {
    loading,
    retry: () => {
      setLoading(true);
      setAttempt((value) => value + 1);
    },
    status: calendar && sessionStatus(calendar, now, mode),
  };
};

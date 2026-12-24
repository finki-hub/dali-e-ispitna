// Checks the live calendar for changes that would make the site answer wrongly.
import process from 'node:process';

import {
  isUsable,
  parseCalendar,
  skippedSessions,
} from '../src/lib/calendar.ts';
import { CALENDAR_URL } from '../src/lib/constants.ts';

const response = await fetch(CALENDAR_URL, {
  signal: AbortSignal.timeout(30_000),
});
if (!response.ok)
  throw new Error(`The calendar returned HTTP ${String(response.status)}`);

const calendar = parseCalendar(await response.json());
if (!calendar) throw new Error('The site cannot read the calendar');
const now = Date.now();
if (!isUsable(calendar, now)) {
  const imported = Temporal.Instant.fromEpochMilliseconds(
    calendar.importedAt,
  ).toString();
  throw new Error(
    `The site shows no answer: imported ${imported}, first day ${calendar.firstDay}`,
  );
}

const skipped = skippedSessions(calendar, now);
if (skipped.length > 0)
  throw new Error(`The site skips these sessions: ${skipped.join(', ')}`);

process.stdout.write(
  `The site recognizes all ${String(calendar.sessions.length)} sessions\n`,
);

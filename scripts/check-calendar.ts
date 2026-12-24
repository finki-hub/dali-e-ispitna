// Checks the live calendar for changes that would make the site answer wrongly.
import process from 'node:process';

import { isUnrecognizedSession, parseCalendar } from '../src/lib/calendar.ts';
import { CALENDAR_URL } from '../src/lib/constants.ts';

const MAX_AGE_MS = 3 * 86_400_000;

const response = await fetch(CALENDAR_URL, {
  signal: AbortSignal.timeout(30_000),
});
if (!response.ok)
  throw new Error(`The calendar returned HTTP ${String(response.status)}`);

const payload = (await response.json()) as { data: Array<{ name: string }> };
const calendar = parseCalendar(payload);
if (!calendar) throw new Error('The site cannot read the calendar');
if (Date.now() - calendar.importedAt > MAX_AGE_MS)
  throw new Error('The calendar import is more than three days old');

const skipped = payload.data
  .map(({ name }) => name)
  .filter((name) => isUnrecognizedSession(name));
if (skipped.length > 0)
  throw new Error(`The site skips these sessions: ${skipped.join(', ')}`);

process.stdout.write(
  `The site recognizes all ${String(calendar.sessions.length)} sessions\n`,
);

/* eslint-disable unicorn/prefer-temporal -- Use ISO dates for browsers without Temporal. */
const dayMs = 86_400_000;
const skopjeDate = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'Europe/Skopje',
  year: 'numeric',
});

export const dateInSkopje = (now: number) => {
  const parts = skopjeDate.formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
};

export const modes = ['exams', 'midterms'] as const;
export type Calendar = {
  firstDay: string;
  importedAt: number;
  sessions: Array<Period & { mode: Mode }>;
  // Likely sessions with a name modeOf does not know; null marks broken dates.
  unrecognized: Array<{ ends: null | string; name: string }>;
};

export type Mode = (typeof modes)[number];
type Period = { ends: string; starts: string };

const isoPattern = /^\d{4}-\d{2}-\d{2}$/u;
const byDate = new Intl.Collator('en');
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isDate = (value: unknown): value is string =>
  typeof value === 'string' &&
  isoPattern.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().startsWith(value);

// The faculty calendar uses both months and ordinals. June 2026 was
// published as "Јунска ипитна сесија" (missing с).
const sessionName = /(?:^|\s)ис?питна сесија$/iu;

const midtermName = /(?:^|\s)(?:колоквиумска недела|парцијални испити)$/iu;

const modeOf = (name: string): Mode | undefined => {
  const label = name.trim().replaceAll(/\s+/gu, ' ');
  if (sessionName.test(label)) return 'exams';
  return midtermName.test(label) ? 'midterms' : undefined;
};

// Registration periods can name the session they are for.
const sessionLike = /^(?!\s*пријавување).*(?:сесиј|колокви|парцијал)/iu;

type Dates = Period & { imported_at: string };
const hasDates = (
  event: Record<string, unknown>,
): event is Dates & Record<string, unknown> => {
  const { ends, imported_at: imported, starts } = event;
  return (
    typeof imported === 'string' &&
    Number.isFinite(Date.parse(imported)) &&
    isDate(starts) &&
    isDate(ends) &&
    starts <= ends
  );
};

const earlier = (day: string, other: string) =>
  !day || other < day ? other : day;

const findUnrecognized = (rows: unknown[]) => {
  const found: Calendar['unrecognized'] = [];
  for (const event of rows) {
    if (!isRecord(event) || event['cycle'] !== 'first') continue;
    const { name } = event;
    if (typeof name !== 'string' || modeOf(name)) continue;
    if (sessionLike.test(name))
      found.push({ ends: hasDates(event) ? event.ends : null, name });
  }
  return found;
};

export const parseCalendar = (payload: unknown): Calendar | null => {
  if (!isRecord(payload) || !Array.isArray(payload['data'])) return null;
  const rows: unknown[] = payload['data'];

  let firstDay = '';
  let importedAt = Infinity;
  const sessions: Calendar['sessions'] = [];
  for (const event of rows) {
    if (!isRecord(event) || typeof event['name'] !== 'string') return null;
    if (event['cycle'] !== 'first') continue;
    const mode = modeOf(event['name']);
    if (!hasDates(event)) {
      // Only a broken session can make the answer wrong.
      if (mode) return null;
      continue;
    }
    const { ends, imported_at: imported, starts } = event;

    firstDay = earlier(firstDay, starts);
    importedAt = Math.min(importedAt, Date.parse(imported));
    if (mode) sessions.push({ ends, mode, starts });
  }
  if (sessions.length === 0) return null;
  sessions.sort((a, b) => byDate.compare(a.starts, b.starts));
  return {
    firstDay,
    importedAt,
    sessions,
    unrecognized: findUnrecognized(rows),
  };
};

// A failed daily import can leave the last successful rows in Directus.
export const isUsable = (calendar: Calendar, now: number) =>
  now - calendar.importedAt <= 3 * dayMs &&
  dateInSkopje(now) >= calendar.firstDay;

const nextSession = (calendar: Calendar, today: string, mode?: Mode) =>
  calendar.sessions.find(
    (period) => period.ends >= today && (!mode || period.mode === mode),
  );

// Names of current or upcoming periods that the site skips.
export const skippedSessions = (calendar: Calendar, now: number) => {
  const today = dateInSkopje(now);
  return calendar.unrecognized
    .filter(({ ends }) => ends === null || ends >= today)
    .map(({ name }) => name);
};

// The calendar is current, but its last period of this kind is over.
export const awaitsDates = (calendar: Calendar, now: number, mode?: Mode) =>
  isUsable(calendar, now) &&
  !nextSession(calendar, dateInSkopje(now), mode) &&
  skippedSessions(calendar, now).length === 0;

export const sessionStatus = (calendar: Calendar, now: number, mode?: Mode) => {
  if (!isUsable(calendar, now)) return null;
  const today = dateInSkopje(now);
  const session = nextSession(calendar, today, mode);
  if (!session) return null;
  const active = session.starts <= today;
  const boundary = active ? session.ends : session.starts;
  // Subtract calendar dates at UTC midnight so DST cannot change the count.
  const days = (Date.parse(boundary) - Date.parse(today)) / dayMs;
  return { ...session, active, days };
};

export type Status = NonNullable<ReturnType<typeof sessionStatus>>;

// Keep month names in the UI dictionary for browsers with limited locales.
export const dateRange = ({ ends, starts }: Period, monthNames: string) => {
  const months = monthNames.split(' ');
  const monthDay = (iso: string) => {
    const month = months.at(Number(iso.slice(5, 7)) - 1) ?? '';
    return `${String(Number(iso.slice(8)))} ${month}`;
  };
  const start = monthDay(starts);
  const end = monthDay(ends);
  const firstYear = starts.slice(0, 4);
  const lastYear = ends.slice(0, 4);
  const from = firstYear === lastYear ? start : `${start} ${firstYear}`;
  return `${from} – ${end} ${lastYear}`;
};

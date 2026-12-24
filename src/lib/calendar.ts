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

export const parseCalendar = (payload: unknown): Calendar | null => {
  if (!isRecord(payload) || !Array.isArray(payload['data'])) return null;
  const rows: unknown[] = payload['data'];

  let firstDay = '';
  let importedAt = Infinity;
  const sessions: Calendar['sessions'] = [];
  for (const event of rows) {
    if (!isRecord(event)) return null;
    if (event['cycle'] !== 'first') continue;
    const { ends, imported_at: imported, name, starts } = event;
    if (
      typeof name !== 'string' ||
      typeof imported !== 'string' ||
      !isDate(starts) ||
      !isDate(ends) ||
      starts > ends ||
      !Number.isFinite(Date.parse(imported))
    )
      return null;

    if (!firstDay || starts < firstDay) firstDay = starts;
    importedAt = Math.min(importedAt, Date.parse(imported));
    const label = name.trim().replaceAll(/\s+/gu, ' ');
    if (sessionName.test(label)) sessions.push({ ends, mode: 'exams', starts });
    else if (midtermName.test(label))
      sessions.push({ ends, mode: 'midterms', starts });
  }
  if (sessions.length === 0) return null;
  sessions.sort((a, b) => byDate.compare(a.starts, b.starts));
  return { firstDay, importedAt, sessions };
};

export const sessionStatus = (calendar: Calendar, now: number, mode?: Mode) => {
  const today = dateInSkopje(now);
  // A failed daily import can leave the last successful rows in Directus.
  if (now - calendar.importedAt > 3 * dayMs || today < calendar.firstDay)
    return null;

  const session = calendar.sessions.find(
    (period) => period.ends >= today && (!mode || period.mode === mode),
  );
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

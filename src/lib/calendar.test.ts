/* eslint-disable camelcase -- Fixtures match the public Directus field names. */
import { expect, test } from 'vitest';

import { dateRange, type Mode, parseCalendar, sessionStatus } from './calendar';
import { translations } from './i18n';

const times = [
  { ends: '2026-06-04', name: 'Втори парцијални испити', starts: '2026-05-26' },
  { ends: '2026-05-20', name: 'Настава', starts: '2026-03-01' },
  { ends: '2027-02-12', name: 'Прва испитна сесија', starts: '2027-01-18' },
  { ends: '2026-07-04', name: 'Јунска ипитна сесија', starts: '2026-06-05' },
  { ends: '2027-01-16', name: 'Колоквиумска недела', starts: '2027-01-09' },
  { ends: '2027-01-19', name: 'Неработен ден', starts: '2027-01-19' },
  {
    cycle: 'second',
    ends: '2027-01-16',
    name: 'Испитна сесија',
    starts: '2026-12-24',
  },
];
const statusAt = (iso: string, mode?: Mode, imported = iso) => {
  const data = times.map((event) => ({
    cycle: 'first',
    imported_at: imported,
    ...event,
  }));
  const calendar = parseCalendar({ data });
  return (
    calendar &&
    sessionStatus(calendar, Temporal.Instant.from(iso).epochMilliseconds, mode)
  );
};

test('counts days across daylight saving and accepts the June spelling', () => {
  expect(statusAt('2026-03-28T12:00Z', 'exams')).toMatchObject({
    active: false,
    days: 69,
  });
  expect(statusAt('2026-07-04T21:59Z')).toMatchObject({
    active: true,
    days: 0,
  });
  expect(statusAt('2026-07-04T22:00Z')).toMatchObject({ active: false });
});

test('selects the first current or upcoming period from the first cycle', () => {
  expect(statusAt('2026-12-24T00:00Z')).toMatchObject({
    active: false,
    days: 16,
    mode: 'midterms',
  });
  expect(statusAt('2027-01-15T00:00Z')).toMatchObject({
    active: true,
    days: 1,
    mode: 'midterms',
  });
  expect(statusAt('2027-01-16T22:59:59Z')).toMatchObject({
    active: true,
    days: 0,
    mode: 'midterms',
  });
  expect(statusAt('2027-01-16T23:00Z')).toMatchObject({
    active: false,
    days: 1,
    mode: 'exams',
  });
});

test('accepts the older midterm label and consecutive periods', () => {
  expect(statusAt('2026-06-04T21:59Z')).toMatchObject({
    active: true,
    days: 0,
    mode: 'midterms',
  });
  expect(statusAt('2026-06-04T22:00Z')).toMatchObject({
    active: true,
    mode: 'exams',
  });
});

test('honors a manual mode even while the other period is active', () => {
  expect(statusAt('2027-01-18T00:00Z', 'midterms')).toBeNull();
  expect(statusAt('2026-12-24T00:00Z', 'exams')).toMatchObject({
    active: false,
    days: 25,
  });
  expect(statusAt('2027-01-15T00:00Z', 'exams')).toMatchObject({
    active: false,
    days: 3,
  });
});

test('includes both boundaries at Skopje midnight and holidays inside', () => {
  expect(statusAt('2027-01-17T22:59:59Z')).toMatchObject({
    active: false,
    days: 1,
  });
  expect(statusAt('2027-01-17T23:00Z')).toMatchObject({
    active: true,
    days: 25,
  });
  expect(statusAt('2027-01-19T12:00Z')).toMatchObject({
    active: true,
    days: 24,
  });
  expect(statusAt('2027-02-12T22:59:59Z')).toMatchObject({
    active: true,
    days: 0,
  });
});

test('declines to guess outside the calendar or after a stale import', () => {
  expect(statusAt('2026-02-01T12:00Z')).toBeNull();
  expect(statusAt('2027-02-12T23:00Z')).toBeNull();
  expect(
    statusAt('2027-01-21T12:00Z', undefined, '2027-01-17T12:00Z'),
  ).toBeNull();
});

test('rejects missing or malformed dates', () => {
  expect(parseCalendar({ data: [] })).toBeNull();
  expect(
    parseCalendar({
      data: [
        {
          cycle: 'first',
          ends: '2027-03-30',
          imported_at: '2027-02-01T00:00Z',
          name: 'Испитна сесија',
          starts: '2027-02-30',
        },
      ],
    }),
  ).toBeNull();
});

test('formats Macedonian dates even without locale data', () => {
  expect(
    dateRange(
      { ends: '2027-02-12', starts: '2027-01-18' },
      translations.mk.months,
    ),
  ).toBe('18 јануари – 12 февруари 2027');
});

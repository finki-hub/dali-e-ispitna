// @vitest-environment happy-dom
/* eslint-disable camelcase -- PostHog event properties use snake_case. */
import { expect, test } from 'vitest';

import { sanitizeEvent } from './analytics';

const event = {
  event: '$pageview',
  properties: {
    $current_url: 'https://example.com/?mode=exams#fragment',
    $referrer: 'https://example.com/private',
    $web_vitals_LCP_event: { target: 'private' },
    $web_vitals_LCP_value: 140,
    distinct_id: '01234567-89ab-cdef-0123-456789abcdef',
  },
  uuid: '01234567-89ab-cdef-0123-456789abcdef',
};

test('keeps only public page data and anonymous identifiers', () => {
  const result = sanitizeEvent(event, 'example');
  expect(result?.properties).toMatchObject({
    $current_url: `${location.origin}/`,
    distinct_id: event.properties.distinct_id,
    referrer_kind: 'direct',
    service: 'dali-e-ispitna',
  });
  expect(result?.properties).not.toHaveProperty('$referrer');
  expect(result?.properties).not.toHaveProperty('$web_vitals_LCP_value');
  expect(
    sanitizeEvent({ ...event, event: '$autocapture' }, 'example'),
  ).toBeNull();
});

test('keeps numeric web vitals without DOM or attribution data', () => {
  const data = { ...event, event: '$web_vitals' };
  const result = sanitizeEvent(data, 'example');
  expect(result?.properties['$web_vitals_LCP_value']).toBe(140);
  expect(result?.properties).not.toHaveProperty('$web_vitals_LCP_event');
  expect(sanitizeEvent({ ...data, properties: {} }, 'example')).toBeNull();
});

const failure = (properties: Record<string, unknown>) =>
  sanitizeEvent(
    { ...event, event: 'calendar_load_failed', properties },
    'example',
  );

test('keeps only known reasons of a failed calendar load', () => {
  const result = failure({
    has_answer: true,
    message: 'private',
    reason: 'timeout',
  });
  expect(result?.properties).toMatchObject({
    has_answer: true,
    reason: 'timeout',
  });
  expect(result?.properties).not.toHaveProperty('message');
  expect(failure({ has_answer: true, reason: 'private' })).toBeNull();
  expect(failure({ reason: 'http' })).toBeNull();
});

test('rebuilds an error without its message', () => {
  const result = sanitizeEvent(
    {
      ...event,
      event: '$exception',
      properties: {
        $exception_list: [{ type: 'TypeError', value: 'private' }],
      },
    },
    'example',
  );
  expect(result?.properties).toMatchObject({
    $exception_fingerprint: 'dali-e-ispitna:TypeError',
    $exception_list: [{ type: 'TypeError', value: 'Redacted' }],
  });
  expect(JSON.stringify(result)).not.toContain('private');
});

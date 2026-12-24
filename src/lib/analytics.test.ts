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

/* eslint-disable camelcase -- PostHog configuration and event properties use snake_case. */
import type { CaptureResult, PostHog } from 'posthog-js';

import {
  exceptionDimensions,
  observeErrors,
  referrerKind,
} from '@/lib/browser-telemetry';

const SERVICE = 'dali-e-ispitna';
const MAX_PENDING_EVENTS = 20;

// Why the calendar could not be refreshed, or gave no answer.
const calendarFailures = [
  'http',
  'invalid',
  'network',
  'no_status',
  'timeout',
] as const;
export type CalendarFailure = (typeof calendarFailures)[number];

const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu;

const webVitals = (input: Record<string, unknown>) => {
  const values: Record<string, number> = {};
  for (const metric of ['CLS', 'FCP', 'INP', 'LCP']) {
    const field = `$web_vitals_${metric}_value`;
    const value = input[field];
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0)
      values[field] = value;
  }
  return Object.keys(values).length > 0 ? values : null;
};

const eventDimensions = (event: string, input: Record<string, unknown>) => {
  switch (event) {
    case '$exception':
      return exceptionDimensions(input, SERVICE);
    case '$pageview':
      return { referrer_kind: referrerKind() };
    case '$web_vitals':
      return webVitals(input);
    case 'calendar_load_failed': {
      const reason = calendarFailures.find((item) => item === input['reason']);
      return reason && typeof input['has_answer'] === 'boolean'
        ? { has_answer: input['has_answer'], reason }
        : null;
    }
    default:
      return null;
  }
};

// This is a single page. Never forward query strings, calendar rows or DOM content.
export const sanitizeEvent = (
  event: CaptureResult | null,
  token: string,
): CaptureResult | null => {
  if (!event || !uuid.test(event.uuid)) return null;
  const dimensions = eventDimensions(event.event, event.properties);
  if (!dimensions) return null;

  const properties: Record<string, unknown> = {
    $current_url: `${location.origin}/`,
    $geoip_disable: true,
    $host: location.host,
    $lib: 'web',
    $pathname: '/',
    $process_person_profile: false,
    analytics_schema_version: 2,
    service: SERVICE,
    token,
    ...dimensions,
  };
  const revision = import.meta.env.VITE_APP_REVISION;
  if (revision) properties['app_revision'] = revision;
  for (const field of [
    'distinct_id',
    '$device_id',
    '$session_id',
    '$window_id',
  ]) {
    const value: unknown = event.properties[field];
    if (typeof value === 'string' && uuid.test(value))
      properties[field] = value;
  }

  const { timestamp } = event;
  return {
    event: event.event,
    properties,
    ...(timestamp instanceof Date && { timestamp }),
    uuid: event.uuid,
  };
};

type PendingEvent = {
  event: string;
  properties: Record<string, unknown>;
  timestamp: Date;
};
// Events from before the SDK loads wait here with the time they happened.
const state: { client: null | PostHog; enabled: boolean } = {
  client: null,
  enabled: false,
};
const pendingEvents: PendingEvent[] = [];
const reportedFailures = new Set<CalendarFailure>();

const capture = (event: string, properties: Record<string, unknown>) => {
  if (!state.enabled) return;
  if (state.client) state.client.capture(event, properties);
  else if (pendingEvents.length < MAX_PENDING_EVENTS)
    // eslint-disable-next-line unicorn/prefer-temporal -- PostHog requires a Date timestamp.
    pendingEvents.push({ event, properties, timestamp: new Date() });
};

// Once per reason and page load, since every return to the tab tries again.
export const reportCalendarFailure = (
  reason: CalendarFailure,
  hasAnswer: boolean,
) => {
  if (reportedFailures.has(reason)) return;
  reportedFailures.add(reason);
  capture('calendar_load_failed', { has_answer: hasAnswer, reason });
};

export const initAnalytics = async () => {
  const key = import.meta.env.VITE_POSTHOG_KEY?.trim();
  if (!key) return;
  state.enabled = true;
  observeErrors(capture);
  try {
    const [{ posthog }] = await Promise.all([
      import('posthog-js'),
      import('posthog-js/dist/web-vitals'),
    ]);
    const host = import.meta.env.VITE_POSTHOG_HOST?.trim() ?? '';
    posthog.init(key, {
      advanced_disable_flags: true,
      api_host: host === '' ? 'https://eu.i.posthog.com' : host,
      autocapture: false,
      before_send: (event) => sanitizeEvent(event, key),
      capture_dead_clicks: false,
      // The SDK would send messages; browser-telemetry.ts reports errors without.
      capture_exceptions: false,
      capture_heatmaps: false,
      capture_pageleave: false,
      capture_pageview: false,
      capture_performance: {
        network_timing: false,
        web_vitals: true,
        web_vitals_attribution: false,
      },
      disable_capture_url_hashes: true,
      disable_conversations: true,
      disable_external_dependency_loading: true,
      disable_scroll_properties: true,
      disable_session_recording: true,
      disable_surveys: true,
      disable_web_experiments: true,
      logs: { beforeSend: () => null, captureConsoleLogs: false },
      metrics: { beforeSend: () => null, network: false },
      persistence: 'memory',
      person_profiles: 'never',
      rageclick: false,
      respect_dnt: true,
      save_campaign_params: false,
      save_referrer: false,
    });
    posthog.capture('$pageview');
    state.client = posthog;
    for (const { event, properties, timestamp } of pendingEvents.splice(0))
      posthog.capture(event, properties, { timestamp });
  } catch {
    state.enabled = false;
    pendingEvents.length = 0;
    // A blocked analytics request must not affect the calendar.
  }
};

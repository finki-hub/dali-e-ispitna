/* eslint-disable camelcase -- PostHog configuration and event properties use snake_case. */
import type { CaptureResult } from 'posthog-js';

const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu;

const webVitals = (input: Record<string, unknown>) => {
  const values: Record<string, number> = {};
  for (const metric of ['CLS', 'FCP', 'INP', 'LCP']) {
    const field = `$web_vitals_${metric}_value`;
    const value = input[field];
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0)
      values[field] = value;
  }
  return values;
};

// This is a single page. Never forward query strings, calendar rows or DOM content.
export const sanitizeEvent = (
  event: CaptureResult | null,
  token: string,
): CaptureResult | null => {
  if (!event || !uuid.test(event.uuid)) return null;
  if (event.event !== '$pageview' && event.event !== '$web_vitals') return null;

  const properties: Record<string, unknown> = {
    $current_url: `${location.origin}/`,
    $geoip_disable: true,
    $host: location.host,
    $lib: 'web',
    $pathname: '/',
    $process_person_profile: false,
    analytics_schema_version: 2,
    service: 'dali-e-ispitna',
    token,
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

  if (event.event === '$web_vitals') {
    const metrics = webVitals(event.properties);
    if (Object.keys(metrics).length === 0) return null;
    Object.assign(properties, metrics);
  }
  return { event: event.event, properties, uuid: event.uuid };
};

export const initAnalytics = async () => {
  const key = import.meta.env.VITE_POSTHOG_KEY?.trim();
  if (!key) return;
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
      disable_product_tours: true,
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
  } catch {
    // A blocked analytics request must not affect the calendar.
  }
};

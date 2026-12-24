import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const INLINE_SCRIPT = /<script>(?<body>[\s\S]*?)<\/script>/u;
const CSP_LINE = /Content-Security-Policy: (?<policy>.+)/u;
const NGINX_CSP = /Content-Security-Policy "(?<policy>[^"]+)"/gu;

const read = (path: string) =>
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- Tests read fixed files from this repository.
  readFileSync(new URL(path, import.meta.url), 'utf8');

const headers = read('../../public/_headers');
const policy = CSP_LINE.exec(headers)?.groups?.['policy'] ?? '';

describe('security headers', () => {
  it('allows exactly the inline theme script by hash', () => {
    const body =
      INLINE_SCRIPT.exec(read('../../index.html'))?.groups?.['body'] ?? '';
    const hash = createHash('sha256').update(body).digest('base64');

    expect(body.length).toBeGreaterThan(0);
    expect(policy).toContain(`'sha256-${hash}'`);
    expect(policy).not.toContain('unsafe-inline');
    expect(policy).not.toContain('unsafe-eval');
  });

  it('never sends the page address (with its query) to other sites', () => {
    expect(headers).toContain('Referrer-Policy: no-referrer');
  });

  it('loads fonts from this site only', () => {
    expect(policy).toContain("font-src 'self'");
    expect(read('../../index.html')).not.toContain('fonts.googleapis.com');
  });

  it('allows calendar requests from the deployed page', () => {
    const connections = policy
      .split('; ')
      .find((rule) => rule.startsWith('connect-src '));
    expect(connections?.split(' ')).toContain('https://data.finki-hub.com');
  });

  it('uses the same policy in nginx', () => {
    const nginxPolicies = read('../../nginx.conf')
      .matchAll(NGINX_CSP)
      .map((match) => match.groups?.['policy'])
      .toArray();

    expect(nginxPolicies.length).toBeGreaterThan(0);
    for (const nginxPolicy of nginxPolicies) {
      expect(nginxPolicy).toBe(policy);
    }
  });
});

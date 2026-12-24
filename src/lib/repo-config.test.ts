import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const IMAGE_TAG = /mcr\.microsoft\.com\/playwright:v(?<version>[\d.]+)-/u;

const read = (path: string) =>
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- Tests read fixed files from this repository.
  readFileSync(new URL(path, import.meta.url), 'utf8');

describe('repository configuration', () => {
  it('runs e2e in the Playwright image that matches @playwright/test', () => {
    type Lockfile = { packages: Record<string, { version: string }> };
    const lock = JSON.parse(read('../../package-lock.json')) as Lockfile;
    const installed = lock.packages['node_modules/@playwright/test']?.version;
    const image = IMAGE_TAG.exec(
      read('../../.github/workflows/playwright.yaml'),
    )?.groups?.['version'];

    expect(installed).toBeDefined();
    expect(image).toBe(installed);
  });
});

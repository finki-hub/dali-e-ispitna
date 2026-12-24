import { defineConfig, devices } from '@playwright/test';
import process from 'node:process';

// E2E_PORT lets parallel local runs (e.g. two worktrees) use their own server.
const PORT = Number(process.env['E2E_PORT'] ?? '4173');
const baseURL = process.env['E2E_URL'] ?? `http://localhost:${String(PORT)}`;
const isCi = process.env['CI'] === 'true';

export default defineConfig({
  forbidOnly: isCi,
  fullyParallel: true,
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { height: 900, width: 1_440 },
      },
    },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  reporter: isCi ? [['github'], ['html', { open: 'never' }]] : 'list',
  retries: isCi ? 1 : 0,
  testDir: './e2e',
  use: {
    baseURL,
    locale: 'mk-MK',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run build && npx vite preview --port ${String(PORT)} --strictPort`,
    reuseExistingServer: !isCi,
    timeout: 180_000,
    url: baseURL,
  },
  workers: 2,
});

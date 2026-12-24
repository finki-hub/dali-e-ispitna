import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';

const posthogModulePattern = /[/\\]node_modules[/\\]posthog-js[/\\]/u;

// CI checkout SHA (including merge commits), or Cloudflare's checked-out build SHA.
// Never accept a VITE_ override or browser/caller-provided revision.
const REVISION_PATTERN = /^[\da-f]{40}$/u;
const revision = [process.env.CF_PAGES_COMMIT_SHA, process.env.GITHUB_SHA].find(
  (candidate) =>
    typeof candidate === 'string' && REVISION_PATTERN.test(candidate),
);

// Cloudflare Pages serves 404.html with a 404 status for unknown paths
// instead of falling back to index.html with a 200.
const notFoundPage = {
  apply: 'build',
  name: 'not-found-page',
  writeBundle: (options, bundle) => {
    const index = bundle['index.html'];
    if (index?.type !== 'asset' || !options.dir) return;
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Vite's own output directory.
    writeFileSync(
      join(options.dir, '404.html'),
      String(index.source).replace(
        '<head>',
        '<head>\n    <meta name="robots" content="noindex" />',
      ),
    );
  },
};

export default function createConfig() {
  return {
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'posthog',
                test: posthogModulePattern,
              },
            ],
          },
        },
      },
    },
    define: {
      'import.meta.env.VITE_APP_REVISION': JSON.stringify(revision ?? ''),
    },
    plugins: [react(), tailwindcss(), notFoundPage],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('src', import.meta.url)),
      },
    },
    test: {
      include: ['src/**/*.test.ts'],
    },
  };
}

import {
  base,
  browser,
  perfectionist,
  prettier,
  react,
  typescript,
} from 'eslint-config-imperium';

const config = [
  { ignores: ['dist', 'playwright-report', 'test-results'] },
  ...base,
  browser,
  react,
  typescript,
  prettier,
  perfectionist,
];

export default config;

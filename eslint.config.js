import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', 'test-results/', 'playwright-report/'] },
  js.configs.recommended,
  {
    files: ['scripts/**/*.js'],
    languageOptions: { globals: globals.browser },
  },
  {
    // Browser tests also run small functions inside the page.
    files: ['e2e/**/*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    files: [
      'scripts/check.js',
      'tools/**/*.js',
      'tests/**/*.js',
      'eslint.config.js',
      'playwright.config.js',
    ],
    languageOptions: { globals: globals.node },
  },
];

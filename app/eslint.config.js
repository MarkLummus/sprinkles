// Correctness, React hooks, unused code and each place's own globals, and nothing about style. No preset
// is spread in: the hooks plugin's compiler rules stay off, since they report patterns this app uses on purpose.
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

// Code that cannot mean what it says, or that runs text as code.
const CORRECTNESS = [
  'array-callback-return',
  'no-async-promise-executor',
  'no-const-assign',
  'no-constant-binary-expression',
  'no-debugger',
  'no-dupe-else-if',
  'no-dupe-keys',
  'no-duplicate-case',
  'no-eval',
  'no-fallthrough',
  'no-implied-eval',
  'no-import-assign',
  'no-loss-of-precision',
  'no-new-func',
  'no-regex-spaces',
  'no-self-assign',
  'no-self-compare',
  'no-unreachable',
  'no-unsafe-finally',
  'no-unsafe-negation',
  'no-unsafe-optional-chaining',
  'no-useless-assignment',
  'preserve-caught-error',
  'use-isnan',
  'valid-typeof',
];

// The globals of the place a file runs in. A file in no place here has none, and no-undef says so.
const PLACES = [
  // The domain has the language and these two, so it needs no browser and no Node.
  { files: ['src/domain/**'], globals: { structuredClone: 'readonly', TextEncoder: 'readonly' } },
  { files: ['src/**'], ignores: ['src/domain/**'], globals: globals.browser },
  // The build's switch (vite.config.js), in the one file that reads it.
  { files: ['src/main.jsx'], globals: { __CENTRAL_STORE__: 'readonly' } },
  { files: ['worker/**', 'worker-dev/**', 'sw/**'], globals: globals.serviceworker },
  { files: ['scripts/**', '*.config.js'], globals: globals.node },
  // A test reaches across places.
  { files: ['tests/**', '**/*.test.*'], globals: { ...globals.node, ...globals.browser } },
];

export default [
  { ignores: ['dist/'] },
  {
    files: ['**/*.{js,mjs,jsx}'],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...Object.fromEntries(CORRECTNESS.map((rule) => [rule, 'error'])),
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      // `const { seq: _seq, ...entry }` is how this code drops a key.
      'no-unused-vars': ['error', { ignoreRestSiblings: true }],
      'no-undef': 'error',
    },
  },
  ...PLACES.map(({ globals: names, ...where }) => ({ ...where, languageOptions: { globals: names } })),
];

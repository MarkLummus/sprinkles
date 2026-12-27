// Correctness, React hooks, unused code, each place's own globals and the project's own boundaries, and
// nothing about style. No preset is spread in: the hooks plugin's compiler rules stay off, since they
// report patterns this app uses on purpose.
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

// The project's boundaries. A later block replaces a rule's options for a file and does not add to them,
// so a file under two boundaries is given both in one list. Who imports idb is held by
// src/store/library.test.js, and who makes a request by tests/hosting-repo.test.js.
const DOMAIN = {
  regex: '^(react|react-dom|react-router|idb)(/|$)|^(\\.\\./)+(ui|store|central)(/|$)',
  message: 'Domain modules are framework-free: no React, router, idb, screen, store or central client; that code belongs outside src/domain.',
};
const STORE = {
  regex: '^\\.\\.?/(.*/)?db(\\.js)?$',
  message: 'Only store/repository.js imports store/db.js; go through store/repository.js.',
};

const MARKUP = [
  "[name='dangerouslySetInnerHTML']",
  'AssignmentExpression > MemberExpression.left[property.name=/^(inner|outer)HTML$/]',
  'AssignmentExpression > MemberExpression.left[property.value=/^(inner|outer)HTML$/]',
  "CallExpression > MemberExpression.callee[property.name='insertAdjacentHTML']",
  "CallExpression > MemberExpression.callee[object.name='document'][property.name=/^write(ln)?$/]",
].map((selector) => ({
  selector,
  message: 'Notes and prose render as text, never as markup; give the words to the element as text.',
}));

// no-restricted-imports does not read import(), so each boundary is said again for it.
function boundaries(...imports) {
  const later = imports.map(({ regex, message }) => ({
    selector: `ImportExpression > Literal.source[value=/${regex.replaceAll('/', '\\u002F')}/]`,
    message,
  }));
  return {
    'no-restricted-imports': imports.length > 0 ? ['error', { patterns: imports }] : 'off',
    'no-restricted-syntax': ['error', ...MARKUP, ...later],
  };
}

// In the order they apply. A test is under none, since it reaches across on purpose.
const BOUNDARIES = [
  { files: ['sw/**'], rules: boundaries() },
  { files: ['src/**'], rules: boundaries(STORE) },
  { files: ['src/domain/**'], rules: boundaries(DOMAIN, STORE) },
  { files: ['src/store/repository.js'], rules: boundaries() },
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
  ...BOUNDARIES.map((block) => ({ ...block, ignores: ['**/*.test.*'] })),
];

// React hooks and unused code, and nothing about style. No preset is spread in: the hooks plugin's
// compiler rules stay off, since they report patterns this app uses on purpose.
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default [
  { ignores: ['dist/'] },
  {
    files: ['**/*.{js,mjs,jsx}'],
    languageOptions: {
      parserOptions: { ecmaFeatures: { jsx: true } },
      // __CENTRAL_STORE__ is the build's switch (vite.config.js).
      globals: { ...globals.browser, ...globals.node, ...globals.serviceworker, __CENTRAL_STORE__: 'readonly' },
    },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      // `const { seq: _seq, ...entry }` is how this code drops a key.
      'no-unused-vars': ['error', { ignoreRestSiblings: true }],
      'no-undef': 'error',
    },
  },
];

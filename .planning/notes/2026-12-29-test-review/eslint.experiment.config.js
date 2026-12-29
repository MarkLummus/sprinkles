// An experiment, not a proposal's final text: the scan tests' rules written as ESLint rules, appended to the
// project's own configuration. Copied into repo/app/ for the run and removed afterwards.
import base from './eslint.config.js';

const link = (name) => `JSXOpeningElement[name.name='${name}']:not(:has(JSXAttribute[name.name='tabIndex'] > JSXExpressionContainer > Literal[value=0]))`;
const TAB = ['a', 'Link', 'NavLink'].map((name) => ({ selector: link(name), message: `Every ${name} carries a literal tabIndex={0} (iPad WebKit skips untagged links).` }));
const RAW = ['button', 'select'].map((name) => ({ selector: `JSXOpeningElement[name.name='${name}']`, message: `A raw ${name} renders only inside the shared control.` }));
const RAW_INPUT = [{ selector: "JSXOpeningElement[name.name='input']:has(JSXAttribute[name.name='type'] > Literal[value=/^(checkbox|radio)$/])", message: 'A raw checkbox or radio renders only inside the shared control.' }];
const NETWORK = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'].map((name) => ({ name, message: 'Only src/central/client.js makes a request, and only to /api/.' }));

export default [
  ...base,
  { files: ['src/**/*.jsx'], ignores: ['**/*.test.*'], rules: { 'no-restricted-syntax': ['error', ...TAB] } },
  { files: ['src/**/*.jsx'], ignores: ['**/*.test.*', 'src/ui/Button.jsx', 'src/ui/Select.jsx', 'src/ui/Checkbox.jsx', 'src/ui/Radio.jsx', 'src/ui/library/**'], rules: { 'no-restricted-syntax': ['error', ...TAB, ...RAW, ...RAW_INPUT] } },
  { files: ['src/**'], ignores: ['**/*.test.*', 'src/central/client.js'], rules: { 'no-restricted-globals': ['error', ...NETWORK] } },
  { files: ['src/**'], ignores: ['**/*.test.*', 'src/store/db.js'], rules: { 'no-restricted-imports': ['error', { paths: [{ name: 'idb', message: 'Only store/db.js imports idb.' }] }] } },
];

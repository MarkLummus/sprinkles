import { defineConfig } from 'vitest/config';
export default defineConfig({
  root: '/private/tmp/claude-501/s/005487959964/scratchpad/fable-review/probes',
  server: { fs: { strict: false } },
  test: { environment: 'node', include: ['*.probe.test.js'], cache: false },
});

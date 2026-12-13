import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { configDefaults, defineConfig } from 'vitest/config';

// Two projects, because two runtimes. The Worker is tested in workerd, the runtime that serves it,
// with a local D1, so SQL and request behaviour are checked where they run; everything else stays
// in Node. The app project's default environment is 'node': the domain suite must stay provably
// runnable with no DOM present. A component test opts into a DOM per-file with a
// `@vitest-environment jsdom` docblock, not here. Only files named *.workers.test.js run in workerd.
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'app',
          environment: 'node',
          exclude: [...configDefaults.exclude, 'worker/**/*.workers.test.js'],
        },
      },
      {
        plugins: [
          cloudflareTest(async () => ({
            wrangler: { configPath: './wrangler.jsonc' },
            miniflare: {
              // Task 2 of plan 16-06 removes this line once wrangler.jsonc binds DB itself.
              d1Databases: ['DB'],
              bindings: { TEST_MIGRATIONS: await readD1Migrations('./worker/migrations') },
            },
          })),
        ],
        test: {
          name: 'worker',
          include: ['worker/**/*.workers.test.js'],
          setupFiles: ['./worker/test-setup.js'],
        },
      },
    ],
  },
});

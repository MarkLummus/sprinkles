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
              bindings: { TEST_MIGRATIONS: await readD1Migrations('./worker/migrations') },
              // A second local D1 for the upgrade trial (schema.workers.test.js): it gets migration 0001 only,
              // then every migration, as a deployed database in the old shape would. Declared here and not in
              // wrangler.jsonc, which holds the production bindings.
              d1Databases: { UPGRADE_DB: 'upgrade-trial' },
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

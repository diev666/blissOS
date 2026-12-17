import { defineConfig } from '@playwright/test';

const port = 4174;
const origin = `http://127.0.0.1:${port}`;

export default defineConfig({
  testMatch: ['home.spec.mjs', 'platinum-ui-kit.spec.mjs', 'skifree.spec.mjs', 'u2-system-identity.spec.mjs', 'platinum-control-strip.spec.mjs'],
  outputDir: process.env.BLISS_TEST_OUTPUT_DIR || 'test-results',
  use: {
    browserName: 'chromium',
    headless: true,
    baseURL: origin,
    serviceWorkers: 'block',
  },
  webServer: {
    command: 'node ../scripts/serve-local.mjs',
    port,
    env: { BLISS_PORT: String(port) },
    reuseExistingServer: false,
  },
});

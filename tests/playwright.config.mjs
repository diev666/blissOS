import { defineConfig } from '@playwright/test';

const port = 4174;
const origin = `http://127.0.0.1:${port}`;

export default defineConfig({
  testMatch: 'home.spec.mjs',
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

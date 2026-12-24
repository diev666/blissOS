import { defineConfig } from '@playwright/test';

const port = 4174;
const origin = `http://127.0.0.1:${port}`;

export default defineConfig({
testMatch: ['home.spec.mjs', 'platinum-ui-kit.spec.mjs', 'bliss98-ui-kit.spec.mjs', 'bliss98-file-seeker.spec.mjs', 'skifree.spec.mjs', 'u2-system-identity.spec.mjs', 'platinum-control-strip.spec.mjs', 'platinum-windowshade.spec.mjs', 'user-profile.spec.mjs', 'user-settings.spec.mjs', 'settings-kit-first-slice.spec.mjs', 'settings-first-slice-correction.spec.mjs', 'settings-appearance-second-slice.spec.mjs', 'installer.spec.mjs', 'system-login.spec.mjs', 'startup-session.spec.mjs'],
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

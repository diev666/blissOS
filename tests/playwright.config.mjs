import { defineConfig } from '@playwright/test';

const port = 4174;
const origin = `http://127.0.0.1:${port}`;

export default defineConfig({
testMatch: ['home.spec.mjs', 'platinum-ui-kit.spec.mjs', 'bliss98-ui-kit.spec.mjs', 'bliss98-file-seeker.spec.mjs', 'skifree.spec.mjs', 'u2-system-identity.spec.mjs', 'platinum-control-strip.spec.mjs', 'platinum-windowshade.spec.mjs', 'user-profile.spec.mjs', 'user-settings.spec.mjs', 'settings-kit-first-slice.spec.mjs', 'settings-first-slice-correction.spec.mjs', 'settings-manual-corrections.spec.mjs', 'settings-full-window-layout.spec.mjs', 'settings-shell-integration.spec.mjs', 'settings-appearance-second-slice.spec.mjs', 'settings-system-animations-kit.spec.mjs', 'settings-aqua-erase-buttons.spec.mjs', 'settings-sounds-kit.spec.mjs', 'settings-dock-control-strip-kit.spec.mjs', 'installer.spec.mjs', 'system-login.spec.mjs', 'startup-session.spec.mjs'],
  outputDir: process.env.BLISS_TEST_OUTPUT_DIR || 'test-results',
  use: {
    browserName: 'chromium',
    headless: true,
    launchOptions: process.env.BLISS_CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.BLISS_CHROMIUM_EXECUTABLE }
      : {},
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

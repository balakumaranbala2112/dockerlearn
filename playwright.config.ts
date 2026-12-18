import { defineConfig } from '@playwright/test';

const externalServer = process.env.PW_EXTERNAL_SERVER === '1';

export default defineConfig({
  testDir: './tests/e2e',
  reporter: 'line',
  timeout: process.env.CI ? 35_000 : 20_000,
  expect: { timeout: process.env.CI ? 10_000 : 6_000 },
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    headless: true,
    viewport: { width: 1280, height: 800 },
  },
  ...(externalServer
    ? {}
    : {
        webServer: {
          command: 'node node_modules/vite/bin/vite.js preview --port 4173 --strictPort --host 127.0.0.1',
          url: 'http://127.0.0.1:4173',
          reuseExistingServer: true,
          timeout: 20_000,
        },
      }),
});

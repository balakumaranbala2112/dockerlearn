import { defineConfig } from '@playwright/test';

const externalServer = process.env.PW_EXTERNAL_SERVER === '1';

export default defineConfig({
  testDir: './tests/e2e',
  reporter: 'line',
  timeout: 15_000,
  expect: { timeout: 5_000 },
  retries: 0,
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

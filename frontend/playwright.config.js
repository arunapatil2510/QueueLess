import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: 'http://127.0.0.1:5179',
    channel: 'chrome',
    trace: 'on-first-retry',
  },
  webServer: [
    {
      command: 'node ../backend/tests/e2eServer.js',
      url: 'http://127.0.0.1:5055/api/health',
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: 'npx vite --host 127.0.0.1 --port 5179 --bypass-lock',
      url: 'http://127.0.0.1:5179',
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        VITE_API_BASE_URL: 'http://127.0.0.1:5055/api',
        VITE_SOCKET_URL: 'http://127.0.0.1:5055',
      },
    },
  ],
});

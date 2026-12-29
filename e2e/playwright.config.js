const { defineConfig, devices } = require('@playwright/test');

// The backend (8080) and the frontend (5173, VITE_USE_MOCK=false) must already be running.
module.exports = defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 8_000 },
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:5173',
    locale: 'tr-TR',
    actionTimeout: 8_000,
    screenshot: 'only-on-failure',
  },
});

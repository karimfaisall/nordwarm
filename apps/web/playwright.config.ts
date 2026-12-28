import { defineConfig, devices } from '@playwright/test';

/** Needs a migrated database. Starts the API with the scripted model, so no key is used. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:3100',
    trace: 'retain-on-failure',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], locale: 'en-GB' } },
    { name: 'phone', use: { ...devices['Pixel 7'], locale: 'en-GB' } },
  ],
  webServer: [
    {
      command: 'npm start --workspace apps/api',
      cwd: '../..',
      port: 4000,
      reuseExistingServer: true,
    },
    { command: 'npm start -- -p 3100', port: 3100, reuseExistingServer: !process.env.CI },
  ],
});

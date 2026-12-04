import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/browser',
  webServer: [
    {
      command: 'pnpm api',
      env: { RESORTOS_TEST_MODE: '1', PUBLIC_ORIGIN: 'http://localhost:4000' },
      url: 'http://localhost:3001/api/health',
      reuseExistingServer: !process.env['CI'],
      timeout: 30000,
    },
    {
      command: 'pnpm serve:ssr',
      env: {
        RESORTOS_TEST_MODE: '1',
        PUBLIC_ORIGIN: 'http://localhost:4000',
        NG_ALLOWED_HOSTS: 'localhost,127.0.0.1',
      },
      url: 'http://localhost:4000/',
      reuseExistingServer: !process.env['CI'],
      timeout: 30000,
    },
  ],
  timeout: 45000,
  fullyParallel: false,
  use: {
    baseURL: 'http://localhost:4000',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  reporter: [['list'], ['json', { outputFile: 'docs/evidence/playwright.json' }]],
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});

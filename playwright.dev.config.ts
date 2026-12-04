import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/dev',
  workers: 1,
  timeout: 45000,
  webServer: {
    command: 'node node_modules/@angular/cli/bin/ng.js serve --host 127.0.0.1 --port 4201',
    url: 'http://127.0.0.1:4201/',
    reuseExistingServer: false,
    timeout: 45000,
  },
  use: { baseURL: 'http://127.0.0.1:4201/', headless: true },
});

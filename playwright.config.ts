import { defineConfig } from '@playwright/test';

const chromiumData = process.env.BLOG_HUB_TEST_CHROMIUM_DATA;

export default defineConfig({
  testDir: './tests',
  testMatch: /browser\.spec\.ts/,
  workers: 1,
  timeout: 45_000,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:3086',
    viewport: { width: 1440, height: 1050 },
    launchOptions: chromiumData ? { env: { ...process.env, XDG_DATA_HOME: chromiumData } } : {},
  },
});

import { defineConfig } from '@playwright/test';

const port = Number(process.env.LUMA_TEST_PORT || 43827);
const baseURL = 'http://127.0.0.1:' + port;
export default defineConfig({
  testDir: './tests/browser',
  forbidOnly: !!process.env.CI,
  use: {
    baseURL,
    channel: 'chrome',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `vite preview --port ${port}`,
    url: baseURL,
  },
  workers: 2,
  reporter: 'list',
});

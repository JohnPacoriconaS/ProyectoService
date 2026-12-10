import { defineConfig, devices } from '@playwright/test';

const chromiumExecutable = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

export default defineConfig({
  testDir: './browser/widget',
  timeout: 45_000,
  expect: { timeout: 12_000 },
  fullyParallel: false,
  reporter: 'list',
  outputDir: 'test-results/widget-real',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env.WIDGET_DEMO_URL || 'http://127.0.0.1:4174',
    launchOptions: chromiumExecutable ? { executablePath: chromiumExecutable } : {},
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
});

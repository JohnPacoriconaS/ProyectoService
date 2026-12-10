import { defineConfig, devices } from '@playwright/test';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const appDirectory = fileURLToPath(new URL('.', import.meta.url));
const repositoryRoot = resolve(appDirectory, '../..');
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

export default defineConfig({
  testDir: './browser',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  reporter: 'list',
  outputDir: 'test-results/browser',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:5173',
    launchOptions: executablePath ? { executablePath } : {},
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'pnpm.cmd --filter @satisfaccion/web-vite dev',
    cwd: repositoryRoot,
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 60_000,
    env: { API_PROXY_TARGET: 'http://127.0.0.1:3001' },
  },
});

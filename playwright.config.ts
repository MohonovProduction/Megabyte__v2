import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  timeout: 30_000,
  use: { baseURL: 'http://127.0.0.1:4173', storageState: {cookies: [], origins: [{origin: 'http://127.0.0.1:4173', localStorage: [{name:'megabyte-cookie-notice-v1',value:'acknowledged'}]}]}, trace: 'retain-on-failure', screenshot: 'only-on-failure', ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } } : {}) },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort', url: 'http://127.0.0.1:4173/showcase.html', reuseExistingServer: !process.env.CI },
})

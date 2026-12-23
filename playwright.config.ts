import { defineConfig } from 'playwright/test'

const pages = process.env.PLAYWRIGHT_PAGES === '1'
const port = 5189
const base = pages ? '/mofang/' : '/'
const baseURL = `http://127.0.0.1:${port}${base}`
const server = pages
  ? `pnpm --dir web exec vite preview --mode production --base=${base} --outDir ../out/pages`
  : 'pnpm --dir web run local'

export default defineConfig({
  testDir: './e2e',
  testIgnore: pages ? [] : ['**/pages.spec.ts'],
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 1 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL,
    headless: true,
    viewport: { width: 1400, height: 900 },
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `${server} --host 127.0.0.1 --port ${port} --strictPort`,
    env: pages ? { APP_ENV: 'prod', WEB_ACCOUNT: 'false' } : undefined,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60_000,
  },
  reporter: [['list']],
})

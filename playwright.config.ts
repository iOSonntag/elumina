import { defineConfig, devices } from '@playwright/test';

const PORT = '4173';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    // The tests run against the build, which `pnpm check` makes before them; the config holds the port strict.
    // --ignore-lock keeps the server in the foreground, which Astro otherwise moves to the background under an agent.
    command: `pnpm exec astro preview --port ${PORT} --ignore-lock`,
    port: Number(PORT),
    reuseExistingServer: !process.env.CI,
  },
});

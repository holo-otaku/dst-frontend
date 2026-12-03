import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",

  use: {
    baseURL: "http://localhost:5174",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "chromium",
      // PW_CHANNEL=chrome 可改用本機已安裝的 Chrome（不用下載 Playwright 的 Chromium）
      use: { ...devices["Desktop Chrome"], channel: process.env.PW_CHANNEL },
    },
  ],

  webServer: {
    // 測試專用 port + 假 API 路徑：所有 API 都由 e2e/helpers.ts 的 page.route 回應，不會打到真後端
    command: "yarn vite --port 5174 --strictPort",
    url: "http://localhost:5174",
    env: { VITE_API_HOST: "/mock-api" },
    reuseExistingServer: false,
  },
});

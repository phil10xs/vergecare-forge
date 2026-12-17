import { defineConfig } from "@playwright/test";

// Drives the installed Google Chrome (no browser download needed).
// Start the API + frontend first — see README.md.
export default defineConfig({
  testDir: "./tests",
  outputDir: "./artifacts/test-results",
  timeout: 600_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [["list"], ["html", { outputFolder: "./artifacts/report", open: "never" }]],
  use: {
    baseURL: process.env.VC_FRONTEND_URL ?? "http://localhost:5173",
    channel: "chrome",
    headless: true,
    video: "on",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});

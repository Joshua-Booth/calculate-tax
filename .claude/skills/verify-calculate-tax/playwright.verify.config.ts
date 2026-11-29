import path from "node:path";

import { defineConfig, devices } from "@playwright/test";

// Drives an instance that `scripts/verify launch` started. `scripts/verify drive`
// sets every VERIFY_* variable; there is no webServer here on purpose, so a
// journey never starts or drives a server this run didn't launch and check.
const url = process.env.VERIFY_URL;
const evidence = process.env.VERIFY_EVIDENCE_DIR;
if (!url || !evidence)
  throw new Error(
    "Run journeys with `scripts/verify drive`, which points them at a launched instance."
  );

const width = Number(process.env.VERIFY_WIDTH) || 0;
const height = Number(process.env.VERIFY_HEIGHT) || 900;

export default defineConfig({
  testDir:
    process.env.VERIFY_TEST_DIR ?? path.join(import.meta.dirname, "journeys"),
  testMatch: process.env.VERIFY_JOURNEY ?? "*.spec.ts",
  // Siblings, because the HTML report refuses a folder inside outputDir
  outputDir: path.join(evidence, "tests"),
  fullyParallel: true,
  retries: 0,
  reporter: [
    ["list"],
    ["json", { outputFile: path.join(evidence, "report.json") }],
    [
      "html",
      { outputFolder: path.join(evidence, "report"), open: "never" },
    ],
  ],
  use: {
    baseURL: url,
    // Every action with the page before and after it, a video, and a final screenshot
    trace: "on",
    video: "on",
    screenshot: "on",
  },
  projects: [
    // Two panes side by side, no tabs
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 960 },
      },
    },
    // The centred card on the background art, with Details and Results tabs
    {
      name: "tablet",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 834, height: 1112 },
      },
    },
    // Full-bleed white with tabs, touch and a mobile user agent
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "phone-safari", use: { ...devices["iPhone 15"] } },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        viewport: { width: 1440, height: 960 },
      },
    },
    // `verify drive --width N` runs only this one
    ...(width
      ? [
          {
            name: "width",
            use: { ...devices["Desktop Chrome"], viewport: { width, height } },
          },
        ]
      : []),
  ],
});

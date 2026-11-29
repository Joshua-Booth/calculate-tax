import { appendFile, mkdir, writeFile } from "node:fs/promises";

import type { Locator, Page, TestInfo } from "@playwright/test";

import { test } from "@playwright/test";

const steps = new WeakMap<TestInfo, number>();

/**
 * Records one step of a journey in the test's evidence folder, numbered in order:
 * a full-page screenshot (NN-step.png), the page's accessibility tree
 * (NN-step.aria.yml), and a line in steps.jsonl with the URL, viewport and the
 * text of each locator in `read`. Call it after the expect() that proves the step.
 * @param page - The page under test
 * @param step - A short kebab-case name, like "results"
 * @param read - Locators whose visible text to record, keyed by a name
 * @returns The text read from each locator, or null where it wasn't on the page
 */
export async function proof(
  page: Page,
  step: string,
  read: Record<string, Locator> = {}
) {
  const info = test.info();
  const n = (steps.get(info) ?? 0) + 1;
  steps.set(info, n);
  const id = `${String(n).padStart(2, "0")}-${step}`;
  await mkdir(info.outputDir, { recursive: true });

  const png = info.outputPath(`${id}.png`);
  // animations: "disabled" finishes the tiles' colour transitions first
  await page.screenshot({ path: png, fullPage: true, animations: "disabled" });
  await writeFile(
    info.outputPath(`${id}.aria.yml`),
    await page.locator("body").ariaSnapshot()
  );

  const values: Record<string, string | null> = {};
  for (const [key, locator] of Object.entries(read))
    values[key] =
      (await locator.count()) > 0
        ? (await locator.first().innerText()).trim()
        : null;

  await appendFile(
    info.outputPath("steps.jsonl"),
    `${JSON.stringify({
      step: id,
      project: info.project.name,
      viewport: page.viewportSize(),
      url: page.url(),
      values,
      at: new Date().toISOString(),
    })}\n`
  );
  await info.attach(id, { path: png, contentType: "image/png" });
  return values;
}

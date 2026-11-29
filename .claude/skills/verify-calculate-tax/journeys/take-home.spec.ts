// Feature map: features/take-home.md
import { expect, test } from "@playwright/test";

import {
  row,
  setIncome,
  setTile,
  showDetails,
  showResults,
} from "../../../../tests/e2e/helpers";
import { proof } from "./proof";

test("take-home pay for $85,000 a year, with and without a student loan", async ({
  page,
}) => {
  const takeHome = page.getByTestId("take-home");
  const perPeriod = page.getByTestId("per-period");
  const taxCode = page.getByTestId("tax-code");
  const breakdown = {
    gross: row(page, "gross"),
    tax: row(page, "tax"),
    acc: row(page, "acc"),
    kiwisaver: row(page, "kiwisaver"),
    studentLoan: row(page, "student-loan"),
    total: row(page, "take-home"),
  };

  // take-home-empty: no income yet, so no breakdown
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Tax Calculator", level: 1 })
  ).toBeVisible();
  // take-home-local: from here on, anything but a static file is a side effect
  const origin = new URL(page.url()).origin;
  const requests: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      request.method() !== "GET" ||
      url.origin !== origin ||
      !url.pathname.startsWith("/_next/static/")
    )
      requests.push(`${request.method()} ${request.url()}`);
  });
  await showResults(page);
  await expect(perPeriod).toHaveText(
    "Enter your income to see your take-home pay."
  );
  await expect(page.getByTestId("breakdown")).toHaveCount(0);
  await proof(page, "empty", { takeHome, perPeriod });

  // take-home-inputs: income and two option tiles
  await showDetails(page);
  await setIncome(page, "85000");
  await setTile(page, "KiwiSaver", true);
  await setTile(page, "Student loan", true);
  await expect(taxCode).toHaveText("M SL");
  await proof(page, "details", { taxCode });

  // take-home-breakdown: every deduction and the total
  await showResults(page);
  await expect(takeHome).toHaveText("$55,305.36");
  await expect(perPeriod).toHaveText("a year · about $1,064 a week");
  await expect(breakdown.gross).toHaveText("$85,000.00");
  await expect(breakdown.tax).toHaveText("−$17,927.50");
  await expect(breakdown.acc).toHaveText("−$1,487.50");
  await expect(breakdown.kiwisaver).toHaveText("−$2,975.00");
  await expect(breakdown.studentLoan).toHaveText("−$7,304.64");
  await expect(breakdown.total).toHaveText("$55,305.36");
  await expect(page.getByRole("img", { name: /^Breakdown: / })).toBeVisible();
  // take-home-announce: screen readers hear the result once typing settles
  await expect(page.locator('[aria-live="polite"]')).toHaveText(
    "Take-home pay $55,305.36 a year"
  );
  await proof(page, "results", { takeHome, perPeriod, ...breakdown });

  // take-home-toggle: turning a tile off takes its row out and raises the total
  await showDetails(page);
  await setTile(page, "Student loan", false);
  await expect(taxCode).toHaveText("M");
  await showResults(page);
  await expect(takeHome).toHaveText("$62,610.00");
  await expect(page.locator('[data-row="student-loan"]')).toHaveCount(0);
  await proof(page, "student-loan-off", { takeHome, ...breakdown });

  // take-home-local: nothing was sent or stored
  expect(requests).toEqual([]);
  expect(
    await page.evaluate(() => ({
      cookies: document.cookie,
      localStorage: localStorage.length,
      sessionStorage: sessionStorage.length,
    }))
  ).toEqual({ cookies: "", localStorage: 0, sessionStorage: 0 });
});

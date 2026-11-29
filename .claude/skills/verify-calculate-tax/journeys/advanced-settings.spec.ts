// Feature map: features/advanced-settings.md
import { expect, test } from "@playwright/test";

import {
  closeSettings,
  openSettings,
  row,
  setIncome,
  setTile,
  showResults,
} from "../../../../tests/e2e/helpers";
import { proof } from "./proof";

test("advanced settings change KiwiSaver, hours and the secondary code", async ({
  page,
}) => {
  const dialog = page.getByRole("dialog", { name: "Advanced settings" });
  const hours = page.getByRole("spinbutton", { name: "Hours a week" });
  const hoursError = page.getByText(
    "Enter between 1 and 168 hours. Until then it uses 40."
  );
  await page.goto("/");
  await setIncome(page, "70000");
  await setTile(page, "KiwiSaver", true);
  await expect(
    page.getByText("KiwiSaver 3.5% · 40 hours a week")
  ).toBeVisible();

  // settings-open: the button opens a modal dialog with the defaults
  await openSettings(page);
  await expect(
    page.getByRole("combobox", { name: "KiwiSaver contribution" })
  ).toHaveValue("0.035");
  await expect(hours).toHaveValue("40");
  await expect(
    page.getByRole("combobox", { name: "Secondary tax code" })
  ).toHaveValue("S");
  await proof(page, "open-defaults");

  // settings-hours: hours outside 1 to 168 explain themselves
  await hours.fill("0");
  await expect(hours).toHaveAttribute("aria-invalid", "true");
  await expect(hoursError).toBeVisible();
  await proof(page, "hours-invalid");
  await hours.fill("38");
  await expect(hours).toHaveAttribute("aria-invalid", "false");
  await expect(hoursError).toBeHidden();

  // settings-kiwisaver: a new rate shows in the summary and the breakdown
  await page
    .getByRole("combobox", { name: "KiwiSaver contribution" })
    .selectOption("0.06");
  await proof(page, "changed");
  await closeSettings(page);
  await expect(page.getByText("KiwiSaver 6% · 38 hours a week")).toBeVisible();
  await proof(page, "summary");
  await showResults(page);
  await expect(row(page, "kiwisaver")).toHaveText("−$4,200.00");
  await proof(page, "results", { kiwisaver: row(page, "kiwisaver") });

  // settings-close: Escape and the Close button also close it, keeping changes
  await page.goto("/");
  await openSettings(page);
  await page
    .getByRole("combobox", { name: "KiwiSaver contribution" })
    .selectOption("0.04");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await setTile(page, "KiwiSaver", true);
  await expect(page.getByText("KiwiSaver 4%")).toBeVisible();
  await openSettings(page);
  await hours.fill("37.5");
  await page.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();
  await expect(
    page.getByText("KiwiSaver 4% · 37.5 hours a week")
  ).toBeVisible();
  await proof(page, "closed-kept");
});

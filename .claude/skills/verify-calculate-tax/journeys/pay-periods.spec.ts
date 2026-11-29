// Feature map: features/pay-periods.md
import { expect, test } from "@playwright/test";

import {
  closeSettings,
  openSettings,
  pickPeriod,
  row,
  setIncome,
  setTile,
  showDetails,
  showResults,
} from "../../../../tests/e2e/helpers";
import { proof } from "./proof";

test("income per fortnight and per hour, shown per week, month, year and hour", async ({
  page,
}) => {
  const takeHome = page.getByTestId("take-home");
  const perPeriod = page.getByTestId("per-period");
  const gross = row(page, "gross");
  await page.goto("/");

  // periods-income: a fortnightly income is a year of 26 pays
  await pickPeriod(page, "Income is per", "Fortnight");
  await setIncome(page, "3000");
  await showResults(page);
  // Results follow the income's period until you pick another
  await expect(
    page
      .getByRole("group", { name: "Show amounts per" })
      .getByRole("radio", { name: "Fortnight" })
  ).toBeChecked();
  await expect(gross).toHaveText("$3,000.00");
  await proof(page, "fortnight-in", { takeHome, perPeriod, gross });
  await pickPeriod(page, "Show amounts per", "Year");
  await expect(gross).toHaveText("$78,000.00");
  await proof(page, "fortnight-as-year", { takeHome, perPeriod, gross });

  // periods-shown: the same pay per week, fortnight, month and hour
  await showDetails(page);
  await pickPeriod(page, "Income is per", "Year");
  await setIncome(page, "85000");
  await setTile(page, "KiwiSaver", true);
  await setTile(page, "Student loan", true);
  await showResults(page);
  const shown: [string, string, string][] = [
    ["Week", "$1,063.57", "a week · about $55,305 a year"],
    ["Fortnight", "$2,127.13", "a fortnight · about $55,305 a year"],
    ["Month", "$4,608.77", "a month · about $1,064 a week"],
    ["Hour", "$26.59", "an hour · about $55,305 a year"],
  ];
  for (const [period, amount, line] of shown) {
    await pickPeriod(page, "Show amounts per", period);
    await expect(takeHome).toHaveText(amount);
    await expect(perPeriod).toHaveText(line);
  }
  await proof(page, "shown-per-hour", { takeHome, perPeriod });

  // periods-hourly: an hourly rate uses the hours a week from settings
  await showDetails(page);
  await pickPeriod(page, "Income is per", "Hour");
  await setIncome(page, "40");
  await openSettings(page);
  await page.getByRole("spinbutton", { name: "Hours a week" }).fill("37.5");
  await closeSettings(page);
  await expect(page.getByText("37.5 hours a week")).toBeVisible();
  await proof(page, "hourly-details");
  await showResults(page);
  await pickPeriod(page, "Show amounts per", "Year");
  await expect(gross).toHaveText("$78,000.00");
  await proof(page, "hourly-as-year", { takeHome, perPeriod, gross });
});

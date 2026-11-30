// Feature map: features/tax-codes.md
import {
  expect,
  row,
  setIncome,
  setMainJobPay,
  setTile,
  showDetails,
  showResults,
  test,
} from "../../../../tests/e2e/helpers";
import { proof } from "./proof";

test("the tax code follows the options, and the help explains it", async ({
  page,
}) => {
  const taxCode = page.getByTestId("tax-code");
  await page.goto("/");

  // codes-main: M by default, SL with a student loan, ME with the tax credit
  await expect(taxCode).toHaveText("M");
  await setIncome(page, "50000");
  await setTile(page, "Student loan", true);
  await expect(taxCode).toHaveText("M SL");
  await setTile(page, "Tax credits", true);
  await expect(taxCode).toHaveText("ME SL");
  await proof(page, "me-sl", { taxCode });
  await showResults(page);
  await expect(row(page, "tax-credit")).toHaveText("+$520.00");
  await proof(page, "me-sl-results", { credit: row(page, "tax-credit") });

  // codes-secondary: a second job's code follows the pay from both jobs, and it gets no credit
  await showDetails(page);
  await setTile(page, "This is a second job", true);
  await expect(taxCode).toHaveText("S SL");
  await setMainJobPay(page, "20000");
  await expect(taxCode).toHaveText("SH SL");
  await showResults(page);
  await expect(row(page, "tax")).toHaveText("−$15,000.00");
  await expect(
    page.locator('[data-row="tax-credit"]').getByText("Not for a second job")
  ).toBeVisible();
  await expect(row(page, "tax-credit")).toHaveText("$0.00");
  // codes-year-end: SH takes more than the bands on the part of the pay in 17.5%
  await expect(page.getByTestId("year-end")).toContainText(
    "You may get about $4,188 back"
  );
  await expect(page.getByTestId("year-end")).toContainText(
    "This counts income tax only, not tax credits, and assumes your main job’s code is M."
  );
  await proof(page, "secondary-sh-results", {
    tax: row(page, "tax"),
    credit: row(page, "tax-credit"),
    yearEnd: page.getByTestId("year-end"),
  });

  // codes-help: the ? button explains the codes in a popover
  await showDetails(page);
  await page
    .getByRole("button", { name: "What does my tax code mean?" })
    .click();
  const help = page.getByRole("heading", { name: "Your tax code" });
  await expect(help).toBeVisible();
  await proof(page, "help-open");
  await page.getByRole("button", { name: "Got it" }).click();
  await expect(help).toBeHidden();
  await proof(page, "help-closed");
});

// Feature map: features/layout-tabs.md
import { expect, test } from "@playwright/test";

import { isDesktop, setIncome } from "../../../../tests/e2e/helpers";
import { proof } from "./proof";

test("desktop shows both panes and updates as you type", async ({ page }) => {
  await page.goto("/");
  test.skip(!isDesktop(page), "Below 1200px the panes are tabs");

  // layout-desktop: no tabs, no Calculate, results live beside the details
  await expect(page.getByRole("tablist")).toBeHidden();
  await expect(page.getByRole("button", { name: "Calculate" })).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "Your take-home pay" })
  ).toBeVisible();
  await setIncome(page, "52000");
  await expect(page.getByTestId("take-home")).toHaveText("$43,082.00");
  await proof(page, "two-panes", { takeHome: page.getByTestId("take-home") });

  // layout-footer: the credit links to the designer's site
  const footer = page.getByRole("contentinfo");
  await expect(
    footer.getByRole("link", { name: "Joshua Booth" })
  ).toHaveAttribute("href", "https://joshuabooth.nz");
});

test("phones and tablets switch between Details and Results tabs", async ({
  page,
}) => {
  await page.goto("/");
  test.skip(isDesktop(page), "Desktop shows both panes at once");
  const tabs = page.getByRole("tablist", { name: "Calculator" });
  const details = tabs.getByRole("tab", { name: "Details" });
  const results = tabs.getByRole("tab", { name: "Results" });
  const heading = page.getByRole("heading", { name: "Your take-home pay" });

  // layout-tabs: Details is selected first and Results is hidden
  await expect(details).toHaveAttribute("aria-selected", "true");
  await expect(heading).toBeHidden();
  await proof(page, "details-tab");

  // layout-calculate: Calculate opens Results and focuses its heading
  await setIncome(page, "52000");
  await page.getByRole("button", { name: "Calculate" }).click();
  await expect(results).toHaveAttribute("aria-selected", "true");
  await expect(heading).toBeFocused();
  await expect(page.getByTestId("take-home")).toHaveText("$43,082.00");
  await proof(page, "results-tab", { takeHome: page.getByTestId("take-home") });

  // layout-tab-keys: arrow keys move between the tabs
  await results.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(details).toHaveAttribute("aria-selected", "true");
  await expect(details).toBeFocused();
  // Leaving the field tidied the number
  await expect(page.getByRole("textbox", { name: "Income" })).toHaveValue(
    "52,000"
  );
  await page.keyboard.press("ArrowRight");
  await expect(results).toHaveAttribute("aria-selected", "true");
  await proof(page, "arrow-keys");
});

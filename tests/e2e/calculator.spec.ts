// What someone does with the calculator, in each browser project:
// desktop Chrome and Firefox, and Chrome and Safari on phones.
import type { Page } from "@playwright/test";

import AxeBuilder from "@axe-core/playwright";

import {
  closeSettings,
  expect,
  isDesktop,
  openSettings,
  pickPeriod,
  row,
  setIncome,
  setMainJobPay,
  setTile,
  showDetails,
  showResults,
  test,
} from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test.describe("first load", () => {
  test("shows every option off, code M and no results yet", async ({
    page,
  }) => {
    await expect(
      page.getByRole("heading", { name: "Tax Calculator", level: 1 })
    ).toBeVisible();
    await expect(page.getByRole("checkbox")).toHaveCount(4);
    for (const name of [
      "KiwiSaver",
      "This is a second job",
      "Student loan",
      "Tax credits",
    ])
      await expect(page.getByRole("checkbox", { name })).not.toBeChecked();
    await expect(page.getByTestId("tax-code")).toHaveText("M");
    await showResults(page);
    await expect(page.getByTestId("per-period")).toHaveText(
      "Enter your income to see your take-home pay."
    );
    await expect(page.getByTestId("breakdown")).toHaveCount(0);
  });

  test("credits me in the footer and links to my site", async ({ page }) => {
    const footer = page.getByRole("contentinfo");
    await expect(footer).toContainText(
      `© ${new Date().getFullYear()} Designed and built by Joshua Booth`
    );
    await expect(
      footer.getByRole("link", { name: "Joshua Booth" })
    ).toHaveAttribute("href", "https://joshuabooth.nz");
  });
});

test("counts what someone enters before the page's JavaScript arrives", async ({
  page,
}) => {
  const slow = Promise.withResolvers<undefined>();
  await page.route("**/*.js", async (route) => {
    await slow.promise;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  await setIncome(page, "1345");
  await pickPeriod(page, "Income is per", "Week");
  await setTile(page, "Tax credits", true);
  await setTile(page, "KiwiSaver", true);
  await expect(page.getByTestId("tax-code")).toHaveText("M");

  slow.resolve(undefined);
  await expect(page.getByTestId("tax-code")).toHaveText("ME");
  await expect(page.getByRole("textbox", { name: "Income" })).toHaveValue(
    "1345"
  );
  await showResults(page);
  await expect(row(page, "gross")).toHaveText("$1,345.00");
  await expect(row(page, "kiwisaver")).toBeVisible();
});

test.describe("tax years", () => {
  // Not New Zealand, so the year has to come from the New Zealand date
  test.use({ timezoneId: "America/Los_Angeles" });

  async function visitOn(page: Page, date: string) {
    await page.clock.setFixedTime(new Date(date));
    await page.reload();
    await setIncome(page, "85000");
    await setTile(page, "KiwiSaver", true);
    await setTile(page, "Student loan", true);
    await showResults(page);
  }

  test("uses 2026–27 rates until midnight on 31 March 2027", async ({
    page,
  }) => {
    await visitOn(page, "2027-03-31T23:59:00+13:00");
    await expect(page.getByRole("banner")).toContainText("2026–27");
    await expect(row(page, "acc")).toHaveText("−$1,487.50");
    await expect(page.getByTestId("take-home")).toHaveText("$55,305.36");
  });

  test("uses 2027–28 rates from 1 April 2027", async ({ page }) => {
    await visitOn(page, "2027-04-01T00:00:00+13:00");
    await expect(page.getByRole("banner")).toContainText("2027–28");
    await expect(page.locator('[data-row="acc"] dt')).toContainText("1.83%");
    await expect(row(page, "acc")).toHaveText("−$1,555.50");
    await expect(page.getByTestId("take-home")).toHaveText("$55,237.36");
    await expect(
      page.getByText(/^An estimate using 2027–28 rates/)
    ).toContainText("capped at $160,244");
  });
});

test.describe("ACC earners’ levy", () => {
  test("is always taken, with no option to turn it off", async ({ page }) => {
    await expect(page.getByRole("checkbox", { name: /ACC/ })).toHaveCount(0);
    await setIncome(page, "60000");
    await showResults(page);
    await expect(page.locator('[data-row="acc"] dt')).toContainText("1.75%");
    await expect(row(page, "acc")).toHaveText("−$1,050.00");
  });

  test("says it's capped past the maximum liable earnings", async ({
    page,
  }) => {
    await setIncome(page, "200000");
    await showResults(page);
    await expect(page.locator('[data-row="acc"] dt')).toContainText(
      "1.75%, capped"
    );
    await expect(row(page, "acc")).toHaveText("−$2,741.22");
  });
});

test.describe("the worked example", () => {
  test("$85,000 a year with KiwiSaver and a student loan takes home $55,305.36", async ({
    page,
  }) => {
    await setIncome(page, "85000");
    await setTile(page, "KiwiSaver", true);
    await setTile(page, "Student loan", true);
    await expect(page.getByTestId("tax-code")).toHaveText("M SL");
    await showResults(page);
    await expect(page.getByTestId("take-home")).toHaveText("$55,305.36");
    await expect(page.getByTestId("per-period")).toHaveText(
      "a year · about $1,064 a week"
    );
    await expect(row(page, "gross")).toHaveText("$85,000.00");
    await expect(row(page, "tax")).toHaveText("−$17,927.50");
    await expect(row(page, "acc")).toHaveText("−$1,487.50");
    await expect(row(page, "kiwisaver")).toHaveText("−$2,975.00");
    await expect(row(page, "student-loan")).toHaveText("−$7,304.64");
    await expect(row(page, "take-home")).toHaveText("$55,305.36");
  });

  test("shows the same pay per week, fortnight, month and hour", async ({
    page,
  }) => {
    await setIncome(page, "85000");
    await setTile(page, "KiwiSaver", true);
    await setTile(page, "Student loan", true);
    await showResults(page);
    const expected: [string, string, string][] = [
      ["Week", "$1,063.57", "a week · about $55,305 a year"],
      ["Fortnight", "$2,127.13", "a fortnight · about $55,305 a year"],
      // Each line rounds to the cent first, so the rows add up: $7,083.33 less
      // $1,493.96, $123.96, $247.92 and $608.72 is $4,608.77 (not $55,305.36 / 12)
      ["Month", "$4,608.77", "a month · about $1,064 a week"],
      ["Hour", "$26.59", "an hour · about $55,305 a year"],
    ];
    for (const [period, amount, line] of expected) {
      await pickPeriod(page, "Show amounts per", period);
      await expect(page.getByTestId("take-home")).toHaveText(amount);
      await expect(page.getByTestId("per-period")).toHaveText(line);
    }
  });
});

test.describe("tax codes", () => {
  test("M with no options, M SL with a student loan", async ({ page }) => {
    await setIncome(page, "60000");
    await expect(page.getByTestId("tax-code")).toHaveText("M");
    await setTile(page, "Student loan", true);
    await expect(page.getByTestId("tax-code")).toHaveText("M SL");
  });

  test("ME when the tax credit applies, and only from $24,000 to $70,000", async ({
    page,
  }) => {
    await setTile(page, "Tax credits", true);
    const cases: [string, string, string][] = [
      ["23999", "M", "$0.00"],
      ["24000", "ME", "+$520.00"],
      ["66000", "ME", "+$520.00"],
      ["68000", "ME", "+$260.00"],
      // At $70,000 the credit has abated to nothing, so the code goes back to M
      ["70000", "M", "$0.00"],
      ["70001", "M", "$0.00"],
    ];
    for (const [income, code, credit] of cases) {
      await showDetails(page);
      await setIncome(page, income);
      await expect(page.getByTestId("tax-code")).toHaveText(code);
      await showResults(page);
      await expect(row(page, "tax-credit")).toHaveText(credit);
    }
  });

  test("ME SL with the tax credit and a student loan", async ({ page }) => {
    await setIncome(page, "50000");
    await setTile(page, "Tax credits", true);
    await setTile(page, "Student loan", true);
    await expect(page.getByTestId("tax-code")).toHaveText("ME SL");
  });

  test("the credit's note matches the code when the credit rounds to nothing", async ({
    page,
  }) => {
    await setIncome(page, "69950");
    await setTile(page, "Tax credits", true);
    await expect(page.getByTestId("tax-code")).toHaveText("ME");
    await showResults(page);
    await pickPeriod(page, "Show amounts per", "Hour");
    await expect(row(page, "tax-credit")).toHaveText("$0.00");
    await expect(
      page.locator('[data-row="tax-credit"]').getByText("IETC")
    ).toBeVisible();
  });

  test("a second job's code follows the pay from both jobs", async ({
    page,
  }) => {
    await setIncome(page, "10000");
    await setTile(page, "This is a second job", true);
    await expect(page.getByTestId("tax-code")).toHaveText("SB");
    const codes: [string, string, string][] = [
      ["0", "SB", "−$1,050.00"],
      ["20000", "S", "−$1,750.00"],
      ["60000", "SH", "−$3,000.00"],
      ["100000", "ST", "−$3,300.00"],
      ["200000", "SA", "−$3,900.00"],
    ];
    for (const [mainJob, code, tax] of codes) {
      await showDetails(page);
      await setMainJobPay(page, mainJob);
      await expect(page.getByTestId("tax-code")).toHaveText(code);
      await setTile(page, "Student loan", true);
      await expect(page.getByTestId("tax-code")).toHaveText(`${code} SL`);
      await showResults(page);
      await expect(row(page, "tax")).toHaveText(tax);
      // A second job repays 12% of every dollar, with no threshold
      await expect(row(page, "student-loan")).toHaveText("−$1,200.00");
      await showDetails(page);
      await setTile(page, "Student loan", false);
    }
  });

  test("asks for the main job's pay only for a second job", async ({
    page,
  }) => {
    const mainJob = page.getByRole("textbox", { name: "Main job pays about" });
    await expect(mainJob).toHaveCount(0);
    await setTile(page, "This is a second job", true);
    await expect(mainJob).toHaveAccessibleName("Main job pays about a year");
    await expect(mainJob).toHaveAccessibleDescription(
      "Only picks your tax code. It isn't added to your take-home pay."
    );
    await setIncome(page, "15000");
    await setMainJobPay(page, "60000");
    await setTile(page, "KiwiSaver", true);
    await setTile(page, "Student loan", true);
    await expect(page.getByTestId("tax-code")).toHaveText("SH SL");
    await showResults(page);
    await expect(row(page, "gross")).toHaveText("$15,000.00");
    await expect(page.getByTestId("take-home")).toHaveText("$7,912.50");
    await showDetails(page);
    await setTile(page, "This is a second job", false);
    await expect(mainJob).toHaveCount(0);
  });

  test("checks the second job against the bands at year end", async ({
    page,
  }) => {
    const yearEnd = page.getByTestId("year-end");
    await setIncome(page, "20000");
    await setTile(page, "This is a second job", true);
    await showResults(page);
    await expect(yearEnd).toHaveCount(0);
    await showDetails(page);
    await setMainJobPay(page, "50000");
    await showResults(page);
    await expect(yearEnd).toContainText("You may get about $438 back");
    await expect(yearEnd).toContainText(
      "This counts income tax only, not tax credits, and assumes your main job’s code is M."
    );
    await expect(
      yearEnd.getByRole("link", { name: "tailored tax code" })
    ).toHaveAttribute("href", /tailored-tax-options$/);
    await showDetails(page);
    await setMainJobPay(page, "60000");
    await setIncome(page, "15000");
    await showResults(page);
    await expect(yearEnd).toContainText(
      "About right at the end of the tax year"
    );
  });

  test("a second job never gets the tax credit", async ({ page }) => {
    await setIncome(page, "40000");
    await setTile(page, "This is a second job", true);
    await setTile(page, "Tax credits", true);
    await expect(page.getByTestId("tax-code")).toHaveText("S");
    await showResults(page);
    await expect(
      page.locator('[data-row="tax-credit"]').getByText("Not for a second job")
    ).toBeVisible();
    await expect(row(page, "tax-credit")).toHaveText("$0.00");
  });

  test("explains the codes in a popover", async ({ page }) => {
    await page
      .getByRole("button", { name: "What does my tax code mean?" })
      .click();
    const help = page.getByRole("heading", { name: "Your tax code" });
    await expect(help).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(help).toBeHidden();
  });
});

test.describe("pay periods and settings", () => {
  test("leaving the income field keeps the decimals and the pay", async ({
    page,
  }) => {
    await pickPeriod(page, "Income is per", "Hour");
    const income = page.getByRole("textbox", { name: "Income" });
    await income.fill("28.655");
    await income.blur();
    await expect(income).toHaveValue("28.655");
    await showResults(page);
    await pickPeriod(page, "Show amounts per", "Year");
    await expect(row(page, "gross")).toHaveText("$59,602.40");
  });

  test("hourly pay uses the hours a week from settings", async ({ page }) => {
    await pickPeriod(page, "Income is per", "Hour");
    await setIncome(page, "40");
    await openSettings(page);
    await page.getByRole("spinbutton", { name: "Hours a week" }).fill("37.5");
    await closeSettings(page);
    await expect(page.getByText("37.5 hours a week")).toBeVisible();
    await showResults(page);
    await expect(row(page, "gross")).toHaveText("$40.00");
    await pickPeriod(page, "Show amounts per", "Year");
    await expect(row(page, "gross")).toHaveText("$78,000.00");
  });

  test("fortnightly pay turns into a year of 26 pays", async ({ page }) => {
    await pickPeriod(page, "Income is per", "Fortnight");
    await setIncome(page, "3000");
    await showResults(page);
    await expect(row(page, "gross")).toHaveText("$3,000.00");
    await pickPeriod(page, "Show amounts per", "Year");
    await expect(row(page, "gross")).toHaveText("$78,000.00");
  });

  test("hours outside 1 to 168 explain themselves and fall back to 40", async ({
    page,
  }) => {
    await openSettings(page);
    const hours = page.getByRole("spinbutton", { name: "Hours a week" });
    for (const bad of ["0", "169", ""]) {
      await hours.fill(bad);
      await expect(hours).toHaveAttribute("aria-invalid", "true");
      await expect(
        page.getByText("Enter between 1 and 168 hours. Until then it uses 40.")
      ).toBeVisible();
    }
    await hours.fill("38");
    await expect(hours).toHaveAttribute("aria-invalid", "false");
    await hours.fill("0");
    // Done still closes: the sums carry on with a 40-hour week
    await closeSettings(page);
    await expect(page.getByText("40 hours a week")).toBeVisible();
  });

  test("a KiwiSaver rate change shows in the summary and the breakdown", async ({
    page,
  }) => {
    await setIncome(page, "70000");
    await setTile(page, "KiwiSaver", true);
    await openSettings(page);
    await page
      .getByRole("combobox", { name: "KiwiSaver contribution" })
      .selectOption("0.06");
    await closeSettings(page);
    await expect(page.getByText("KiwiSaver 6%")).toBeVisible();
    await showResults(page);
    await expect(row(page, "kiwisaver")).toHaveText("−$4,200.00");
  });

  test("the settings dialog closes with Escape and keeps changes", async ({
    page,
  }) => {
    await openSettings(page);
    await page
      .getByRole("combobox", { name: "KiwiSaver contribution" })
      .selectOption("0.04");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await setTile(page, "KiwiSaver", true);
    await expect(page.getByText("KiwiSaver 4%")).toBeVisible();
  });
});

test.describe("the income field", () => {
  test("ignores letters and tidies the number when you leave it", async ({
    page,
  }) => {
    const input = page.getByRole("textbox", { name: "Income" });
    await input.fill("abc$85,000.5xyz");
    await expect(input).toHaveValue("85,000.5");
    await input.blur();
    await expect(input).toHaveValue("85,000.50");
  });

  test("handles a very large income without breaking the layout", async ({
    page,
  }) => {
    await setIncome(page, "12345678.90");
    await showResults(page);
    await expect(page.getByTestId("take-home")).toBeVisible();
    const fits = await page
      .getByTestId("take-home")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
    expect(fits).toBe(true);
  });
});

test.describe("mobile flow", () => {
  test("Calculate moves to Results and focuses its heading", async ({
    page,
  }) => {
    test.skip(isDesktop(page), "Desktop shows both panes at once");
    await setIncome(page, "52000");
    await page.getByRole("button", { name: "Calculate" }).click();
    await expect(page.getByRole("tab", { name: "Results" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await expect(
      page.getByRole("heading", { name: "Your take-home pay" })
    ).toBeFocused();
    await page.getByRole("tab", { name: "Details" }).click();
    // Leaving the field tidies the number
    await expect(page.getByRole("textbox", { name: "Income" })).toHaveValue(
      "52,000"
    );
  });

  test("the tab bar shows an edge only while the pane scrolls under it", async ({
    page,
  }) => {
    test.skip(isDesktop(page), "Desktop shows both panes at once");
    const width = page.viewportSize()?.width ?? 390;
    await page.setViewportSize({ width, height: 600 });
    await setIncome(page, "85000");
    await setTile(page, "Student loan", true);
    await showResults(page);
    // Calculate scrolls to the top and focuses the heading in the next frame
    await expect(
      page.getByRole("heading", { name: "Your take-home pay" })
    ).toBeFocused();
    const tabs = page.getByRole("tablist");
    await expect(tabs).not.toHaveCSS("box-shadow", "none");
    // Scrolled to the end, the bar rests below the breakdown with nothing under it
    await page.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight })
    );
    await expect(tabs).toHaveCSS("box-shadow", "none");
    await page.evaluate(() => window.scrollTo({ top: 0 }));
    await expect(tabs).not.toHaveCSS("box-shadow", "none");
    // On a screen tall enough for the whole pane, the bar never sticks
    await page.setViewportSize({ width, height: 1400 });
    await expect(tabs).toHaveCSS("box-shadow", "none");
  });

  test("desktop shows Details and Results together with no tabs", async ({
    page,
  }) => {
    test.skip(!isDesktop(page), "Phones and tablets use tabs");
    await expect(page.getByRole("tablist")).toBeHidden();
    await expect(page.getByRole("button", { name: "Calculate" })).toBeHidden();
    await setIncome(page, "52000");
    await expect(page.getByTestId("take-home")).toBeVisible();
  });
});

test.describe("keyboard", () => {
  test("periods change with the arrow keys and tiles with Space", async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName === "webkit",
      "Safari doesn't tab to form controls by default"
    );
    const year = page
      .getByRole("group", { name: "Income is per" })
      .getByRole("radio", { name: "Year" });
    await year.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(
      page
        .getByRole("group", { name: "Income is per" })
        .getByRole("radio", { name: "Month" })
    ).toBeChecked();
    const kiwiSaver = page.getByRole("checkbox", { name: "KiwiSaver" });
    await kiwiSaver.focus();
    await page.keyboard.press("Space");
    await expect(kiwiSaver).toBeChecked();
  });
});

test.describe("accessibility", () => {
  // Scan settled colours, not a tile halfway through its colour change
  test.use({ reducedMotion: "reduce" });

  const scan = (page: Page) =>
    new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();

  test("details have no WCAG AA violations", async ({ page }) => {
    await setIncome(page, "85000");
    await setTile(page, "Student loan", true);
    expect((await scan(page)).violations).toEqual([]);
  });

  test("results have no WCAG AA violations", async ({ page }) => {
    await setIncome(page, "85000");
    await setTile(page, "Tax credits", true);
    await showResults(page);
    expect((await scan(page)).violations).toEqual([]);
  });

  test("a second job's year-end check has no WCAG AA violations", async ({
    page,
  }) => {
    await setIncome(page, "20000");
    await setTile(page, "This is a second job", true);
    await setMainJobPay(page, "50000");
    await showResults(page);
    await expect(page.getByTestId("year-end")).toContainText("$438 back");
    expect((await scan(page)).violations).toEqual([]);
  });

  test("the settings dialog has no WCAG AA violations", async ({ page }) => {
    await openSettings(page);
    expect((await scan(page)).violations).toEqual([]);
  });
});

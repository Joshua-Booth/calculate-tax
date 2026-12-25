import { figma } from "@/storybook/figma";
import preview from "@/storybook/preview";
import { space } from "@/styles/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { expect, fn, within } from "storybook/test";

import type { Inputs, Period } from "@/lib/tax";
import { companion } from "@/lib/format";
import { calculate, perPeriod, TAX_2026_27 } from "@/lib/tax";

import { Results } from "./results";

// The Results column on desktop: its width and the space between sections
const styles = stylex.create({
  frame: {
    display: "flex",
    flexDirection: "column",
    gap: space.s24,
    width: 480,
  },
});

/**
 * Works out the props the calculator would pass for these inputs.
 * @param overrides - Inputs that differ from the $85,000 worked example
 * @param shown - The period the amounts are shown per
 * @returns Props for Results
 */
function resultsFor(overrides: Partial<Inputs>, shown: Period = "year") {
  const inputs: Inputs = {
    taxYear: TAX_2026_27,
    income: 85_000,
    period: "year",
    hoursPerWeek: 40,
    kiwiSaverRate: TAX_2026_27.kiwiSaver.defaultRate,
    mainJobIncome: 0,
    kiwiSaver: true,
    secondary: false,
    studentLoan: true,
    taxCredits: false,
    ...overrides,
  };
  const annual = calculate(inputs);
  return {
    inputs,
    shown,
    breakdown: perPeriod(annual, shown, inputs.hoursPerWeek),
    annualGross: annual.gross,
    companion: companion(annual, shown, inputs.hoursPerWeek),
  };
}

const meta = preview.meta({
  title: "Components/Results",
  component: Results,
  args: {
    ...resultsFor({}),
    onShownChange: fn(),
    // A real ref leads Storybook from its element into React's internals
    headingRef: null,
  },
  parameters: figma("6213:105"),
  decorators: [
    (Story) => (
      <div {...stylex.props(styles.frame)}>
        <Story />
      </div>
    ),
  ],
});

// $85,000 a year on M SL with KiwiSaver at 3.5%
export const WorkedExample = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByTestId("take-home")).toHaveTextContent(
      "$55,305.36"
    );
    await userEvent.click(canvas.getByText("Week"));
    await expect(args.onShownChange).toHaveBeenCalledWith("week");
  },
});

export const Fortnightly = meta.story({
  args: resultsFor({}, "fortnight"),
});

export const TaxCredit = meta.story({
  args: resultsFor({
    income: 40_000,
    kiwiSaver: false,
    studentLoan: false,
    taxCredits: true,
  }),
});

// $6.50 a year is less than half a cent an hour, but the code is still ME
export const TaxCreditUnderACent = meta.story({
  args: resultsFor(
    {
      income: 69_950,
      kiwiSaver: false,
      studentLoan: false,
      taxCredits: true,
    },
    "hour"
  ),
  play: async ({ canvas }) => {
    const row = canvas.getByText("Tax credit").closest("[data-row]");
    await expect(row).toHaveTextContent("IETC");
    await expect(row).toHaveTextContent("$0.00");
  },
});

export const TaxCreditRunOut = meta.story({
  args: resultsFor({
    income: 70_000,
    kiwiSaver: false,
    studentLoan: false,
    taxCredits: true,
  }),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("Tax credit").closest("[data-row]")
    ).toHaveTextContent("Only from $24,000 to under $70,000");
  },
});

export const OverTheAccCap = meta.story({
  args: resultsFor({ income: 200_000 }, "week"),
  play: async ({ canvas }) => {
    const row = canvas.getByText("ACC earners’ levy").closest("[data-row]");
    await expect(row).toHaveTextContent("1.75%, capped");
    await expect(row).toHaveTextContent("−$52.72");
  },
});

export const SecondJob = meta.story({
  parameters: figma("6281:222"),
  args: resultsFor({ income: 15_000, secondary: true, mainJobIncome: 60_000 }),
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("take-home")).toHaveTextContent(
      "$7,912.50"
    );
    await expect(
      canvas.getByText("PAYE income tax").closest("[data-row]")
    ).toHaveTextContent("SH 30%");
    await expect(
      canvas.getByText("Student loan").closest("[data-row]")
    ).toHaveTextContent("12% of every dollar");
    const yearEnd = canvas.getByTestId("year-end");
    await expect(yearEnd).toHaveTextContent(
      "About right at the end of the tax year"
    );
    await expect(yearEnd).toHaveTextContent(
      "All of this job’s pay is in the 30% band, which SH takes."
    );
    await expect(yearEnd).toHaveTextContent(
      "This counts income tax only, not tax credits, and assumes your main job’s code is M."
    );
  },
});

export const SecondJobUnderADollar = meta.story({
  parameters: figma("6281:319"),
  args: resultsFor({ income: 20_000, secondary: true, mainJobIncome: 53_495 }),
  play: async ({ canvas }) => {
    const yearEnd = canvas.getByTestId("year-end");
    await expect(yearEnd).toHaveTextContent(
      "About right at the end of the tax year"
    );
    await expect(yearEnd).toHaveTextContent(
      "Some of this job’s pay is in a lower band, but the difference is under $1."
    );
  },
});

// $5 of the $15 is in the 17.5% band that S takes, and the rest is in the 10.5% band
export const SecondJobMostlyLowerBand = meta.story({
  args: resultsFor({ income: 15, secondary: true, mainJobIncome: 15_590 }),
  play: async ({ canvas }) => {
    const yearEnd = canvas.getByTestId("year-end");
    await expect(yearEnd).toHaveTextContent(
      "Some of this job’s pay is in a lower band, but the difference is under $1."
    );
  },
});

export const SecondJobRefund = meta.story({
  parameters: figma("6284:6"),
  args: resultsFor({ income: 20_000, secondary: true, mainJobIncome: 50_000 }),
  play: async ({ canvas }) => {
    const yearEnd = canvas.getByTestId("year-end");
    await expect(yearEnd).toHaveTextContent("You may get about $438 back");
    await expect(yearEnd).toHaveTextContent("income tax only");
    await expect(
      within(yearEnd).getByRole("link", { name: "tailored tax code" })
    ).toHaveAttribute("href", expect.stringContaining("tailored-tax-options"));
  },
});

export const NoIncome = meta.story({
  args: resultsFor({ income: 0 }),
});

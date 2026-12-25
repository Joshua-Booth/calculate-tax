import { describe, expect, it } from "vitest";

import type { Inputs } from "./tax";
import {
  accLevy,
  accLevyCapped,
  calculate,
  cents,
  incomeTax,
  independentEarnerTaxCredit,
  PERIODS,
  perPeriod,
  secondaryCodeFor,
  secondaryRate,
  studentLoanRepayment,
  TAX_2026_27,
  TAX_2027_28,
  TAX_YEARS,
  taxCode,
  taxYearOn,
  toAnnual,
  yearEndDifference,
  yearEndRefund,
} from "./tax";

const Y2026 = TAX_2026_27;
const Y2027 = TAX_2027_28;

const base: Inputs = {
  taxYear: Y2026,
  income: 85_000,
  period: "year",
  hoursPerWeek: 40,
  kiwiSaver: true,
  kiwiSaverRate: 0.035,
  secondary: false,
  mainJobIncome: 0,
  studentLoan: true,
  taxCredits: false,
};

describe("income tax bands", () => {
  it("taxes the first band at 10.5%", () => {
    expect(incomeTax(15_600, Y2026)).toBeCloseTo(1_638, 2);
  });
  it("steps through every band", () => {
    // 1,638 + 6,632.50 + 7,380 + 33,627 + 7,800
    expect(incomeTax(200_000, Y2026)).toBeCloseTo(57_077.5, 2);
  });
  it("is zero with no income", () => {
    expect(incomeTax(0, Y2026)).toBe(0);
  });
});

describe("ACC earners’ levy", () => {
  it("is 1.75% of earnings in 2026–27", () => {
    expect(accLevy(85_000, false, Y2026)).toBeCloseTo(1_487.5, 2);
  });
  it("stops at the maximum liable earnings", () => {
    expect(accLevy(250_000, false, Y2026)).toBeCloseTo(2_741.22, 2);
  });
  it("is 1.83% up to $160,244 in 2027–28", () => {
    expect(accLevy(85_000, false, Y2027)).toBeCloseTo(1_555.5, 2);
    expect(accLevy(250_000, false, Y2027)).toBeCloseTo(2_932.47, 2);
  });
  it("has no maximum on a second job", () => {
    expect(accLevy(250_000, true, Y2026)).toBeCloseTo(4_375, 2);
  });
  it("is capped only for a main job over the maximum", () => {
    expect(accLevyCapped(156_641, false, Y2026)).toBe(false);
    expect(accLevyCapped(156_642, false, Y2026)).toBe(true);
    expect(accLevyCapped(250_000, true, Y2026)).toBe(false);
  });
});

describe("student loan", () => {
  it("is 12% over the threshold for a main job", () => {
    expect(studentLoanRepayment(60_000, false, Y2026)).toBeCloseTo(4_304.64, 2);
  });
  it("is nothing under the threshold", () => {
    expect(studentLoanRepayment(20_000, false, Y2026)).toBe(0);
  });
  it("is 12% of every dollar from a secondary job", () => {
    expect(studentLoanRepayment(10_000, true, Y2026)).toBeCloseTo(1_200, 2);
  });
});

describe("independent earner tax credit", () => {
  it("pays $520 between $24,000 and $66,000", () => {
    expect(independentEarnerTaxCredit(24_000, Y2026)).toBe(520);
    expect(independentEarnerTaxCredit(66_000, Y2026)).toBe(520);
  });
  it("abates by 13 cents a dollar over $66,000", () => {
    expect(independentEarnerTaxCredit(68_000, Y2026)).toBeCloseTo(260, 2);
  });
  it("pays nothing outside the range", () => {
    expect(independentEarnerTaxCredit(23_999, Y2026)).toBe(0);
    expect(independentEarnerTaxCredit(70_001, Y2026)).toBe(0);
  });
});

describe("KiwiSaver rates", () => {
  it("offers the default and the reduced rate every year", () => {
    for (const { kiwiSaver } of TAX_YEARS) {
      expect(kiwiSaver.rates).toContain(kiwiSaver.defaultRate);
      expect(kiwiSaver.rates).toContain(kiwiSaver.reducedRate);
    }
  });
});

describe("tax years", () => {
  it("start on 1 April, oldest first, one year apart", () => {
    for (const [index, year] of TAX_YEARS.entries()) {
      expect(year.starts).toBe(`${2026 + index}-04-01`);
      expect(year.name).toBe(`${2026 + index}–${27 + index}`);
    }
  });

  it("switch at midnight on 1 April in New Zealand", () => {
    expect(taxYearOn(new Date("2027-03-31T23:59:59+13:00")).name).toBe(
      "2026–27"
    );
    expect(taxYearOn(new Date("2027-04-01T00:00:00+13:00")).name).toBe(
      "2027–28"
    );
  });

  it("never leave the years they have rates for", () => {
    expect(taxYearOn(new Date("2020-06-01T00:00:00Z")).name).toBe("2026–27");
    expect(taxYearOn(new Date("2031-06-01T00:00:00Z")).name).toBe(
      TAX_YEARS.at(-1)?.name
    );
  });
});

describe("tax code", () => {
  it("adds SL for a student loan", () => {
    expect(taxCode(base, 85_000)).toBe("M SL");
  });
  it("is ME when the tax credit applies", () => {
    expect(
      taxCode({ ...base, studentLoan: false, taxCredits: true }, 50_000)
    ).toBe("ME");
    expect(
      taxCode({ ...base, studentLoan: false, taxCredits: true }, 90_000)
    ).toBe("M");
  });
  it("works out a second job's code from the pay from both jobs", () => {
    expect(
      taxCode({ ...base, secondary: true, mainJobIncome: 60_000 }, 15_000)
    ).toBe("SH SL");
  });
});

describe("secondary codes", () => {
  it("take the rate of the band they belong to", () => {
    expect(secondaryRate("SB", Y2026)).toBeCloseTo(0.105, 10);
    expect(secondaryRate("SH", Y2027)).toBeCloseTo(0.3, 10);
    expect(secondaryRate("SA", Y2027)).toBeCloseTo(0.39, 10);
  });

  it("follow the band that total pay from every job lands in", () => {
    const edges = [
      [0, "SB"],
      [15_600, "SB"],
      [15_601, "S"],
      [53_500, "S"],
      [53_501, "SH"],
      [78_100, "SH"],
      [78_101, "ST"],
      [180_000, "ST"],
      [180_001, "SA"],
    ] as const;
    for (const year of TAX_YEARS)
      for (const [total, code] of edges)
        expect(secondaryCodeFor(total, year)).toBe(code);
  });
});

describe("year-end square-up", () => {
  it("is nothing when the second job's pay is all in its code's band", () => {
    expect(yearEndDifference(60_000, 15_000, "SH", Y2026)).toBe(0);
  });
  it("refunds a code that takes more than the bands on part of the pay", () => {
    expect(yearEndDifference(50_000, 20_000, "SH", Y2026)).toBeCloseTo(
      3_500 * (0.3 - 0.175),
      2
    );
  });
  it("is never negative on the code picked from total pay", () => {
    const pays = [0, 10_000, 15_600, 40_000, 53_500, 60_000, 78_100, 150_000];
    for (const taxYear of TAX_YEARS)
      for (const mainJobIncome of pays)
        for (const secondJob of pays) {
          const refund = yearEndRefund({ taxYear, mainJobIncome }, secondJob);
          expect(refund).toBeGreaterThanOrEqual(0);
        }
    expect(
      yearEndRefund({ taxYear: Y2026, mainJobIncome: 50_000 }, 20_000)
    ).toBe(437.5);
  });
  it("asks for tax when PAYE was taken on a lower code", () => {
    expect(yearEndDifference(50_000, 20_000, "S", Y2027)).toBe(-2_062.5);
  });
});

describe("calculate", () => {
  it("matches the worked example in the design", () => {
    expect(calculate(base)).toEqual({
      gross: 85_000,
      incomeTax: 17_927.5,
      acc: 1_487.5,
      kiwiSaver: 2_975,
      studentLoan: 7_304.64,
      taxCredit: 0,
      takeHome: 55_305.36,
    });
  });
  it("uses each year's rates, never a mix", () => {
    expect(calculate({ ...base, taxYear: Y2027 })).toEqual({
      ...calculate(base),
      acc: 1_555.5,
      takeHome: 55_237.36,
    });
  });
  it("matches the second job example in the design", () => {
    const second = {
      ...base,
      income: 15_000,
      secondary: true,
      mainJobIncome: 60_000,
    };
    expect(taxCode(second, 15_000)).toBe("SH SL");
    expect(calculate(second)).toEqual({
      gross: 15_000,
      incomeTax: 4_500,
      acc: 262.5,
      kiwiSaver: 525,
      studentLoan: 1_800,
      taxCredit: 0,
      takeHome: 7_912.5,
    });
  });
  it("turns hourly pay into a year", () => {
    expect(toAnnual(40, "hour", 40)).toBe(83_200);
    expect(calculate({ ...base, income: 40, period: "hour" }).gross).toBe(
      83_200
    );
  });
  it("taxes a secondary job at a flat rate with no tax credit", () => {
    const b = calculate({
      ...base,
      income: 20_000,
      secondary: true,
      studentLoan: false,
      kiwiSaver: false,
      taxCredits: true,
    });
    expect(b.incomeTax).toBe(3_500);
    expect(b.taxCredit).toBe(0);
  });
  it("adds the tax credit to take-home pay", () => {
    const b = calculate({
      ...base,
      income: 50_000,
      studentLoan: false,
      kiwiSaver: false,
      taxCredits: true,
    });
    expect(b.incomeTax).toBe(7_658);
    expect(b.acc).toBe(875);
    expect(b.taxCredit).toBe(520);
    expect(b.takeHome).toBe(41_987);
  });
  it("handles an empty income", () => {
    expect(calculate({ ...base, income: Number.NaN }).takeHome).toBe(0);
  });
});

// Divides whole numbers and rounds half up, with no fractions to go wrong
const halfUp = (n: number, d: number) => Math.floor((2 * n + d) / (2 * d));

describe("rounding to the cent", () => {
  it("rounds half a cent up, even when the number is stored just below it", () => {
    // The ACC levy on $160,000 is $2,741.22 a year, so $228.435 a month
    const amounts = [1.005, 2_741.22 / 12, 228.434_9, 0];
    expect(amounts.map(cents)).toEqual([1.01, 228.44, 228.43, 0]);
  });

  it("gives the same ACC levy as sums in whole cents, for every period", () => {
    const wrong: string[] = [];
    const { rate, maxEarnings } = Y2026.accLevy;
    const basisPoints = Math.round(rate * 10_000);
    for (let income = 0; income <= 200_000; income += 7) {
      const annual = calculate({ ...base, income });
      const yearCents = halfUp(
        Math.min(income, maxEarnings) * basisPoints,
        100
      );
      for (const period of PERIODS) {
        const perYear = toAnnual(1, period, 40);
        const { acc } = perPeriod(annual, period, 40);
        if (Math.round(acc * 100) !== halfUp(yearCents, perYear))
          wrong.push(`${income} per ${period}: ${acc}`);
      }
    }
    expect(wrong).toEqual([]);
  });
});

describe("per period", () => {
  it("rounds each line and keeps the rows adding up", () => {
    const week = perPeriod(calculate(base), "week", 40);
    expect(week).toEqual({
      gross: 1_634.62,
      incomeTax: 344.76,
      acc: 28.61,
      kiwiSaver: 57.21,
      studentLoan: 140.47,
      taxCredit: 0,
      takeHome: 1_063.57,
    });
  });

  it("splits a year into 26 fortnights", () => {
    const fortnight = perPeriod(calculate(base), "fortnight", 40);
    expect(fortnight).toEqual({
      gross: 3_269.23,
      incomeTax: 689.52,
      acc: 57.21,
      kiwiSaver: 114.42,
      studentLoan: 280.95,
      taxCredit: 0,
      takeHome: 2_127.13,
    });
  });
});

// Rows from Inland Revenue's PAYE deduction tables for 1 April 2026 to 31 March 2027.
// Their PAYE includes the ACC levy, and payroll rounds each pay, so a row can be a
// cent off the year's sums worked out per period.
// IR340: ird.govt.nz/-/media/project/ir/home/documents/forms-and-guides/ir300---ir399/ir340/ir340-apr-2026.pdf
// IR341: ird.govt.nz/-/media/project/ir/home/documents/forms-and-guides/ir300---ir399/ir341/ir341-apr-2026.pdf
const centsOff = (actual: number, expected: number) =>
  Math.round(Math.abs(actual - expected) * 100);

describe("Inland Revenue's PAYE tables", () => {
  it("match the weekly M code rows in IR340", () => {
    const rows = [
      // Weekly pay, PAYE on M, student loan on M SL, and the IR340 page
      [300, 36.75, 0, 13],
      [1_000, 171.5, 64.32, 30],
      [1_200, 231.39, 88.32, 35],
      [2_000, 500.33, 184.32, 55],
      [3_000, 847.83, 304.32, 80],
      [3_500, 1_015.36, 364.32, 93],
    ] as const;
    for (const [pay, paye, studentLoan] of rows) {
      const week = perPeriod(
        calculate({ ...base, income: pay, period: "week", kiwiSaver: false }),
        "week",
        40
      );
      expect(centsOff(week.incomeTax + week.acc, paye)).toBeLessThanOrEqual(1);
      expect(centsOff(week.studentLoan, studentLoan)).toBe(0);
    }
  });

  it("match the monthly secondary row for $1,250 in IR341 at every band edge", () => {
    // IR341 page 293: PAYE on $1,250 a month for each code, and 12% student loan
    const paye = { SB: 153.12, S: 240.62, SH: 396.87, ST: 434.37, SA: 509.37 };
    const secondJob = 15_000;
    const edges = [
      [15_600 - secondJob, "SB"],
      [15_601 - secondJob, "S"],
      [53_500 - secondJob, "S"],
      [53_501 - secondJob, "SH"],
      [78_100 - secondJob, "SH"],
      [78_101 - secondJob, "ST"],
      [180_000 - secondJob, "ST"],
      [180_001 - secondJob, "SA"],
    ] as const;
    for (const [mainJobIncome, code] of edges) {
      const inputs: Inputs = {
        ...base,
        income: secondJob / 12,
        period: "month",
        secondary: true,
        mainJobIncome,
        kiwiSaver: false,
      };
      const annual = calculate(inputs);
      const month = perPeriod(annual, "month", 40);
      expect(taxCode(inputs, annual.gross)).toBe(`${code} SL`);
      expect(
        centsOff(month.incomeTax + month.acc, paye[code])
      ).toBeLessThanOrEqual(1);
      expect(centsOff(month.studentLoan, 150)).toBe(0);
    }
  });
});

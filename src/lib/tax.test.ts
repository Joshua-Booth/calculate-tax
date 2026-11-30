import { describe, expect, it } from "vitest";

import type { Inputs } from "./tax";
import {
  accLevy,
  accLevyCapped,
  calculate,
  incomeTax,
  independentEarnerTaxCredit,
  perPeriod,
  secondaryCodeOptions,
  secondaryRate,
  studentLoanRepayment,
  TAX_2026_27,
  TAX_2027_28,
  TAX_YEARS,
  taxCode,
  taxYearOn,
  toAnnual,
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
  secondaryCode: "S",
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
  it("uses the secondary code for a second job", () => {
    expect(
      taxCode({ ...base, secondary: true, secondaryCode: "SH" }, 30_000)
    ).toBe("SH SL");
  });
});

describe("secondary codes", () => {
  it("take the rate of the band they belong to", () => {
    expect(secondaryRate("SB", Y2026)).toBeCloseTo(0.105, 10);
    expect(secondaryRate("SH", Y2027)).toBeCloseTo(0.3, 10);
    expect(secondaryRate("SA", Y2027)).toBeCloseTo(0.39, 10);
  });

  it("cover every band in each year", () => {
    for (const year of TAX_YEARS)
      expect(secondaryCodeOptions(year).map((o) => o.code)).toEqual([
        "SB",
        "S",
        "SH",
        "ST",
        "SA",
      ]);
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
      secondaryCode: "S",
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

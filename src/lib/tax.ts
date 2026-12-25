// The sums work on a year's income, so they're an estimate: payroll rounds each pay, which can move the total by a few cents.

export type SecondaryCode = "SB" | "S" | "SH" | "ST" | "SA";

interface IncomeTaxBand {
  upTo: number;
  rate: number;
  secondaryCode: SecondaryCode;
}

export interface TaxYear {
  /** As Inland Revenue writes it, like "2026–27" */
  name: string;
  /** The year's first day in New Zealand, 1 April, as YYYY-MM-DD */
  starts: string;
  /** Each band also names the secondary tax code for a second job when total income lands in it */
  incomeTaxBands: readonly [IncomeTaxBand, ...IncomeTaxBand[]];
  accLevy: { rate: number; maxEarnings: number };
  studentLoan: { rate: number; threshold: number };
  ietc: {
    amount: number;
    from: number;
    fullTo: number;
    to: number;
    abatement: number;
  };
  kiwiSaver: {
    rates: readonly number[];
    defaultRate: number;
    /** When the default rate started, as people would say it */
    defaultSince: string;
    /** Needs a temporary rate reduction from Inland Revenue */
    reducedRate: number;
  };
}

// ird.govt.nz/income-tax/income-tax-for-individuals/tax-codes-and-tax-rates-for-individuals/tax-rates-for-individuals
// Secondary codes: ird.govt.nz/income-tax/income-tax-for-individuals/tax-codes-and-tax-rates-for-individuals/tax-codes-for-individuals
const BANDS_FROM_1_APRIL_2025 = [
  { upTo: 15_600, rate: 0.105, secondaryCode: "SB" },
  { upTo: 53_500, rate: 0.175, secondaryCode: "S" },
  { upTo: 78_100, rate: 0.3, secondaryCode: "SH" },
  { upTo: 180_000, rate: 0.33, secondaryCode: "ST" },
  { upTo: Infinity, rate: 0.39, secondaryCode: "SA" },
] as const;

// 2026–27: IR335 employer's guide, ird.govt.nz/-/media/project/ir/home/documents/forms-and-guides/ir300---ir399/ir335/ir335.pdf
// From 2024–25 on, with no end year: legislation.govt.nz/secondary-legislation/pco-drafted/2023/295/en/latest/
const STUDENT_LOAN_FROZEN = { rate: 0.12, threshold: 24_128 } as const;

// ird.govt.nz/income-tax/income-tax-for-individuals/individual-tax-credits/independent-earner-tax-credit-ietc
const IETC = {
  amount: 520,
  from: 24_000,
  fullTo: 66_000,
  to: 70_000,
  abatement: 0.13,
} as const;

// ird.govt.nz/kiwisaver-changes and
// ird.govt.nz/kiwisaver/kiwisaver-individuals/growing-my-kiwisaver-account/employee-contributions-to-kiwisaver
const KIWISAVER_FROM_1_APRIL_2026 = {
  rates: [0.03, 0.035, 0.04, 0.06, 0.08, 0.1],
  defaultRate: 0.035,
  defaultSince: "1 April 2026",
  reducedRate: 0.03,
} as const;

// ACC rates: ird.govt.nz/income-tax/income-tax-for-individuals/acc-clients-and-carers/acc-earners-levy-rates
export const TAX_2026_27: TaxYear = {
  name: "2026–27",
  starts: "2026-04-01",
  incomeTaxBands: BANDS_FROM_1_APRIL_2025,
  accLevy: { rate: 0.0175, maxEarnings: 156_641 },
  studentLoan: STUDENT_LOAN_FROZEN,
  ietc: IETC,
  kiwiSaver: KIWISAVER_FROM_1_APRIL_2026,
};

export const TAX_2027_28: TaxYear = {
  name: "2027–28",
  starts: "2027-04-01",
  incomeTaxBands: BANDS_FROM_1_APRIL_2025,
  accLevy: { rate: 0.0183, maxEarnings: 160_244 },
  studentLoan: STUDENT_LOAN_FROZEN,
  ietc: IETC,
  kiwiSaver: KIWISAVER_FROM_1_APRIL_2026,
};

export const TAX_YEARS: readonly [TaxYear, ...TaxYear[]] = [
  TAX_2026_27,
  TAX_2027_28,
];

// en-CA writes dates as YYYY-MM-DD, which compare in order as strings
const nzDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Pacific/Auckland",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * The tax year a moment falls in, going by the date in New Zealand. Before the
 * first year it gives the first, and after the last it gives the last.
 * @param date - The moment to look up
 * @returns The rates for that tax year
 */
export function taxYearOn(date: Date) {
  const day = nzDay.format(date);
  return TAX_YEARS.findLast((year) => year.starts <= day) ?? TAX_2026_27;
}

/**
 * The flat rate a secondary tax code takes, from the band it belongs to.
 * @param code - A secondary tax code, like SH
 * @param year - The tax year's rates
 * @returns The rate, like 0.3
 */
export function secondaryRate(code: SecondaryCode, year: TaxYear) {
  const rates = Object.fromEntries(
    year.incomeTaxBands.map((band) => [band.secondaryCode, band.rate])
  ) as Record<SecondaryCode, number>;
  return rates[code];
}

/**
 * The secondary tax code for a second job: the one for the band that total pay
 * from every job lands in. IRD: ird.govt.nz/income-tax/income-tax-for-individuals/tax-codes-and-tax-rates-for-individuals/tax-codes-for-individuals
 * @param totalIncome - A year's pay from every job, main and second
 * @param year - The tax year's rates
 * @returns A code such as SH
 */
export function secondaryCodeFor(totalIncome: number, year: TaxYear) {
  let { secondaryCode } = year.incomeTaxBands[0];
  let lower = 0;
  for (const band of year.incomeTaxBands) {
    if (totalIncome > lower) ({ secondaryCode } = band);
    lower = band.upTo;
  }
  return secondaryCode;
}

/**
 * The code a second job is taxed on, from its pay and the main job's.
 * @param inputs - The main job's pay and the tax year
 * @param annual - A year's pay from this second job
 * @returns A code such as SH
 */
export function secondJobCode(
  inputs: Pick<Inputs, "taxYear" | "mainJobIncome">,
  annual: number
) {
  return secondaryCodeFor(annual + inputs.mainJobIncome, inputs.taxYear);
}

// Fortnight, not "biweekly": it is what NZ payroll and Inland Revenue call it
export const PERIODS = ["hour", "week", "fortnight", "month", "year"] as const;
export type Period = (typeof PERIODS)[number];

export interface Inputs {
  taxYear: TaxYear;
  income: number;
  period: Period;
  hoursPerWeek: number;
  kiwiSaver: boolean;
  kiwiSaverRate: number;
  secondary: boolean;
  /** A year's pay from the main job, which only picks a second job's code */
  mainJobIncome: number;
  studentLoan: boolean;
  taxCredits: boolean;
}

interface Lines {
  gross: number;
  incomeTax: number;
  acc: number;
  kiwiSaver: number;
  studentLoan: number;
  taxCredit: number;
}

export interface Breakdown extends Lines {
  takeHome: number;
}

// In cents. Bigger than the error floating-point sums leave on pay up to $100 million.
// An hourly amount from uneven hours, like 65.99 a week, can sit even closer below half
// a cent, and then it rounds up too
const FLOAT_ERROR = 1e-5;

/**
 * Rounds to the nearest cent, with half a cent going up. Sums can land just under a
 * half, like 2,741.22 / 12 giving 228.43499999999997, so it nudges them up first.
 * @param n - An amount in dollars
 * @returns The amount rounded to two decimal places
 */
export const cents = (n: number) => Math.round(n * 100 + FLOAT_ERROR) / 100;

// Worked out from the rounded lines, so the rows always add up
function withTakeHome(lines: Lines): Breakdown {
  const { gross, incomeTax, acc, kiwiSaver, studentLoan, taxCredit } = lines;
  return {
    ...lines,
    takeHome: cents(
      gross - incomeTax - acc - kiwiSaver - studentLoan + taxCredit
    ),
  };
}

function periodsPerYear(period: Period, hoursPerWeek: number) {
  switch (period) {
    case "hour": {
      return 52 * hoursPerWeek;
    }
    case "week": {
      return 52;
    }
    case "fortnight": {
      return 26;
    }
    case "month": {
      return 12;
    }
    case "year": {
      return 1;
    }
  }
}

/**
 * Turns pay for one period into pay for a year.
 * @param amount - Pay for one period
 * @param period - The period the pay is for
 * @param hoursPerWeek - Hours worked a week, used for hourly pay
 * @returns Pay for a year
 */
export function toAnnual(amount: number, period: Period, hoursPerWeek: number) {
  return amount * periodsPerYear(period, hoursPerWeek);
}

/**
 * Income tax on a year's income from a main job, band by band.
 * @param annual - Income for the year
 * @param year - The tax year's rates
 * @returns Income tax for the year, before rounding
 */
export function incomeTax(annual: number, year: TaxYear) {
  let tax = 0;
  let lower = 0;
  for (const { upTo, rate } of year.incomeTaxBands) {
    if (annual <= lower) break;
    tax += (Math.min(annual, upTo) - lower) * rate;
    lower = upTo;
  }
  return tax;
}

/**
 * The ACC earners' levy. A main job stops at the maximum liable earnings, but
 * PAYE on a second job takes the levy on every dollar (IR335 employer's guide,
 * ird.govt.nz/-/media/project/ir/home/documents/forms-and-guides/ir300---ir399/ir335/ir335.pdf).
 * @param annual - Income for the year from this job
 * @param secondary - Whether this is a second job
 * @param year - The tax year's rates
 * @returns The levy for the year, before rounding
 */
export function accLevy(annual: number, secondary: boolean, year: TaxYear) {
  const { rate, maxEarnings } = year.accLevy;
  return (secondary ? annual : Math.min(annual, maxEarnings)) * rate;
}

/**
 * Whether a main job's earnings pass the maximum the ACC levy is taken on.
 * @param annual - Income for the year from this job
 * @param secondary - Whether this is a second job, which has no maximum
 * @param year - The tax year's rates
 * @returns True when the levy has stopped growing
 */
export function accLevyCapped(
  annual: number,
  secondary: boolean,
  year: TaxYear
) {
  return !secondary && annual > year.accLevy.maxEarnings;
}

/**
 * Student loan repayments. A main job repays 12% over the threshold;
 * a secondary job has no threshold, so it repays 12% of every dollar.
 * @param annual - Income for the year from this job
 * @param secondary - Whether this is a second job
 * @param year - The tax year's rates
 * @returns Repayments for the year, before rounding
 */
export function studentLoanRepayment(
  annual: number,
  secondary: boolean,
  year: TaxYear
) {
  const { rate, threshold } = year.studentLoan;
  const liable = secondary ? annual : Math.max(0, annual - threshold);
  return liable * rate;
}

/**
 * The independent earner tax credit: $520 a year from $24,000 to $66,000,
 * then 13 cents less for each dollar over $66,000, and nothing over $70,000.
 * @param annual - Income for the year
 * @param year - The tax year's rates
 * @returns The credit for the year
 */
export function independentEarnerTaxCredit(annual: number, year: TaxYear) {
  const { amount, from, fullTo, to, abatement } = year.ietc;
  if (annual < from || annual > to) return 0;
  if (annual <= fullTo) return amount;
  return Math.max(0, amount - (annual - fullTo) * abatement);
}

/**
 * What the end-of-year square-up may refund, or ask for, on two jobs' income tax.
 * PAYE takes a flat rate from the second job, but Inland Revenue taxes total pay
 * band by band, and refunds or bills the difference:
 * ird.govt.nz/income-tax/income-tax-for-individuals/what-happens-at-the-end-of-the-tax-year/income-tax-assessments
 * @param mainJobIncome - A year's pay from the main job, taxed on M
 * @param secondJobIncome - A year's pay from the second job
 * @param code - The secondary code the second job's PAYE was taken on
 * @param year - The tax year's rates
 * @returns The refund, or a negative amount to pay, to the cent
 */
export function yearEndDifference(
  mainJobIncome: number,
  secondJobIncome: number,
  code: SecondaryCode,
  year: TaxYear
) {
  const paye =
    incomeTax(mainJobIncome, year) +
    secondJobIncome * secondaryRate(code, year);
  return cents(paye - incomeTax(mainJobIncome + secondJobIncome, year));
}

/**
 * The year-end refund on a second job's income tax, on the code picked from total
 * pay. That code's rate is never below the band any of the job's pay is in, so this
 * is never negative.
 * @param inputs - The main job's pay and the tax year
 * @param secondJobIncome - A year's pay from the second job
 * @returns The refund, to the cent
 */
export function yearEndRefund(
  inputs: Pick<Inputs, "taxYear" | "mainJobIncome">,
  secondJobIncome: number
) {
  return yearEndDifference(
    inputs.mainJobIncome,
    secondJobIncome,
    secondJobCode(inputs, secondJobIncome),
    inputs.taxYear
  );
}

/**
 * The tax code that matches the options picked.
 * @param inputs - Whether it's a second job, the main job's pay, and the student loan and tax credit options
 * @param annual - Income for the year, which decides whether the tax credit applies
 * @returns A code such as M, ME, S or M SL
 */
export function taxCode(
  inputs: Pick<
    Inputs,
    "taxYear" | "secondary" | "mainJobIncome" | "studentLoan" | "taxCredits"
  >,
  annual: number
) {
  let base: SecondaryCode | "M" | "ME" = "M";
  if (inputs.secondary) base = secondJobCode(inputs, annual);
  else if (
    inputs.taxCredits &&
    independentEarnerTaxCredit(annual, inputs.taxYear) > 0
  )
    base = "ME";
  return inputs.studentLoan ? `${base} SL` : base;
}

/**
 * A year's breakdown of pay, deductions and take-home pay, each rounded to the cent.
 * @param inputs - Income, its period and the options picked
 * @returns Gross, each deduction, the tax credit and take-home pay for the year
 */
export function calculate(inputs: Inputs): Breakdown {
  const income = Number.isFinite(inputs.income) ? inputs.income : 0;
  const gross = cents(
    Math.max(0, toAnnual(income, inputs.period, inputs.hoursPerWeek))
  );
  const tax = cents(
    inputs.secondary
      ? gross * secondaryRate(secondJobCode(inputs, gross), inputs.taxYear)
      : incomeTax(gross, inputs.taxYear)
  );
  const acc = cents(accLevy(gross, inputs.secondary, inputs.taxYear));
  const kiwiSaver = inputs.kiwiSaver ? cents(gross * inputs.kiwiSaverRate) : 0;
  const studentLoan = inputs.studentLoan
    ? cents(studentLoanRepayment(gross, inputs.secondary, inputs.taxYear))
    : 0;
  const taxCredit =
    inputs.taxCredits && !inputs.secondary
      ? cents(independentEarnerTaxCredit(gross, inputs.taxYear))
      : 0;
  return withTakeHome({
    gross,
    incomeTax: tax,
    acc,
    kiwiSaver,
    studentLoan,
    taxCredit,
  });
}

/**
 * Shows a year's breakdown per hour, week, month or year. Each line is rounded to the cent and
 * take-home pay is worked out from the rounded lines, so the rows always add up.
 * @param annual - The breakdown for a year
 * @param period - The period to show
 * @param hoursPerWeek - Hours worked a week, used for hourly amounts
 * @returns The breakdown for one period
 */
export function perPeriod(
  annual: Breakdown,
  period: Period,
  hoursPerWeek: number
): Breakdown {
  const n = periodsPerYear(period, hoursPerWeek);
  const p = (v: number) => cents(v / n);
  return withTakeHome({
    gross: p(annual.gross),
    incomeTax: p(annual.incomeTax),
    acc: p(annual.acc),
    kiwiSaver: p(annual.kiwiSaver),
    studentLoan: p(annual.studentLoan),
    taxCredit: p(annual.taxCredit),
  });
}

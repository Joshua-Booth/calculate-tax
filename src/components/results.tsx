"use client";

import type { Ref } from "react";
import { surfaces } from "@/styles/shared";
import {
  colors,
  fontSizes,
  lineHeights,
  radii,
  space,
  strokes,
} from "@/styles/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

import type { Breakdown, Inputs, Period } from "@/lib/tax";
import {
  formatDeduction,
  formatMoney,
  formatPercent,
  formatWholeMoney,
  PER_PERIOD,
  PERIOD_OPTIONS,
} from "@/lib/format";
import {
  accLevyCapped,
  independentEarnerTaxCredit,
  secondaryRate,
  secondJobCode,
  yearEndRefund,
} from "@/lib/tax";

import { SegmentedControl } from "./segmented-control";

const styles = stylex.create({
  hero: {
    display: "grid",
    gap: space.s4,
    containerType: "inline-size",
  },
  overline: {
    fontSize: fontSizes.overline,
    lineHeight: lineHeights.overline,
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: colors.textSecondary,
    outlineStyle: "none",
  },
  amount: {
    lineHeight: 1.125,
    fontWeight: 900,
    letterSpacing: "-0.02em",
    color: colors.textPrimary,
    fontVariantNumeric: "tabular-nums",
    whiteSpace: "nowrap",
  },
  // Shrinks long amounts so they never overflow their column
  amountSize: (chars: number) => ({
    fontSize: `min(64px, calc(100cqi / (${chars} * 0.62)))`,
  }),
  per: {
    color: colors.textSecondary,
  },
  bar: {
    display: "flex",
    gap: 2,
    height: 16,
    borderRadius: radii.full,
    overflow: "hidden",
  },
  segment: {
    flexBasis: 0,
    minWidth: 2,
  },
  segmentShare: (share: number) => ({
    flexGrow: share,
  }),
  rows: {
    margin: 0,
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: space.s12,
    paddingBlock: space.s12,
    paddingInline: 0,
    borderBottomWidth: strokes.thin,
    borderBottomStyle: "solid",
    borderBottomColor: colors.borderSubtle,
  },
  totalRow: {
    borderBottomWidth: 0,
  },
  label: {
    display: "flex",
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: "auto",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: space.s12,
    minWidth: 0,
  },
  totalLabel: {
    fontWeight: 700,
  },
  swatch: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "auto",
    width: 10,
    height: 10,
    borderRadius: radii.full,
  },
  note: {
    marginLeft: "auto",
    fontSize: fontSizes.small,
    lineHeight: lineHeights.small,
    color: colors.textSecondary,
  },
  value: {
    margin: 0,
    fontWeight: 700,
    fontVariantNumeric: "tabular-nums",
    whiteSpace: "nowrap",
  },
  totalValue: {
    color: colors.textAccent,
  },
  footnote: {
    fontSize: fontSizes.small,
    lineHeight: lineHeights.small,
    color: colors.textSecondary,
  },
  yearEnd: {
    display: "grid",
    gap: space.s4,
    padding: space.s16,
    borderRadius: radii.md,
    fontSize: fontSizes.small,
    lineHeight: lineHeights.small,
    color: colors.textSecondary,
  },
  yearEndTitle: {
    fontWeight: 700,
    color: colors.textPrimary,
  },
  link: {
    fontWeight: 700,
    color: colors.textAccent,
    textDecorationLine: "underline",
    textUnderlineOffset: "2px",
  },
});

// One colour per part of the pay, shared by the bar and the row swatches
const series = stylex.create({
  takeHome: { backgroundColor: colors.chartTakeHome },
  paye: { backgroundColor: colors.chartPaye },
  acc: { backgroundColor: colors.chartAcc },
  kiwiSaver: { backgroundColor: colors.chartKiwiSaver },
  studentLoan: { backgroundColor: colors.chartStudentLoan },
});

type Series = keyof typeof series;

interface Line {
  key: string;
  label: string;
  note?: string;
  value: string;
  series?: Series;
  share?: number;
}

// Why the tax credit is or isn't paid
function taxCreditNote(inputs: Inputs, annualGross: number) {
  if (inputs.secondary) return "Not for a second job";
  if (independentEarnerTaxCredit(annualGross, inputs.taxYear) > 0)
    return "IETC";
  const { from, to } = inputs.taxYear.ietc;
  return `Only from ${formatWholeMoney(from)} to under ${formatWholeMoney(to)}`;
}

function lines(b: Breakdown, inputs: Inputs, annualGross: number): Line[] {
  const { accLevy, studentLoan } = inputs.taxYear;
  const code = secondJobCode(inputs, annualGross);
  const out: Line[] = [
    { key: "gross", label: "Gross income", value: formatMoney(b.gross) },
  ];
  out.push({
    key: "tax",
    label: "PAYE income tax",
    note: inputs.secondary
      ? `${code} ${formatPercent(secondaryRate(code, inputs.taxYear))}`
      : undefined,
    value: formatDeduction(b.incomeTax),
    series: "paye",
    share: b.incomeTax,
  });
  out.push({
    key: "acc",
    label: "ACC earners’ levy",
    note: accLevyCapped(annualGross, inputs.secondary, inputs.taxYear)
      ? `${formatPercent(accLevy.rate)}, capped`
      : formatPercent(accLevy.rate),
    value: formatDeduction(b.acc),
    series: "acc",
    share: b.acc,
  });
  if (inputs.kiwiSaver)
    out.push({
      key: "kiwisaver",
      label: "KiwiSaver",
      note: formatPercent(inputs.kiwiSaverRate),
      value: formatDeduction(b.kiwiSaver),
      series: "kiwiSaver",
      share: b.kiwiSaver,
    });
  if (inputs.studentLoan)
    out.push({
      key: "student-loan",
      label: "Student loan",
      note: inputs.secondary
        ? `${formatPercent(studentLoan.rate)} of every dollar`
        : `${formatPercent(studentLoan.rate)} over ${formatWholeMoney(studentLoan.threshold)}`,
      value: formatDeduction(b.studentLoan),
      series: "studentLoan",
      share: b.studentLoan,
    });
  if (inputs.taxCredits) {
    out.push({
      key: "tax-credit",
      label: "Tax credit",
      note: taxCreditNote(inputs, annualGross),
      value: b.taxCredit > 0 ? `+${formatMoney(b.taxCredit)}` : formatMoney(0),
    });
  }
  return out;
}

function BreakdownBar({
  takeHome,
  parts,
}: {
  takeHome: number;
  parts: Line[];
}) {
  const takeHomeSegment: Pick<Line, "key" | "label" | "series" | "share"> = {
    key: "take-home",
    label: "Take-home pay",
    series: "takeHome",
    share: takeHome,
  };
  const segments = [takeHomeSegment, ...parts].filter(
    (s) => (s.share ?? 0) > 0
  );
  const total = segments.reduce((sum, s) => sum + (s.share ?? 0), 0);
  if (total <= 0) return null;
  const summary = segments
    .map((s) => `${s.label} ${formatPercent((s.share ?? 0) / total)}`)
    .join(", ");
  return (
    <div
      {...stylex.props(styles.bar)}
      role="img"
      aria-label={`Breakdown: ${summary}`}
    >
      {segments.map((s) => (
        <span
          key={s.key}
          {...stylex.props(
            styles.segment,
            styles.segmentShare(s.share ?? 0),
            s.series !== undefined && series[s.series]
          )}
        />
      ))}
    </div>
  );
}

const TAILORED_TAX_CODES =
  "https://www.ird.govt.nz/income-tax/income-tax-for-individuals/tax-codes-and-tax-rates-for-individuals/tailored-tax-options";

function YearEnd({
  inputs,
  secondJobIncome,
}: {
  inputs: Inputs;
  secondJobIncome: number;
}) {
  const code = secondJobCode(inputs, secondJobIncome);
  const rate = formatPercent(secondaryRate(code, inputs.taxYear));
  const refund = yearEndRefund(inputs, secondJobIncome);
  return (
    <div
      {...stylex.props(surfaces.forAccentText, styles.yearEnd)}
      data-testid="year-end"
    >
      {refund < 1 ? (
        <>
          <p {...stylex.props(styles.yearEndTitle)}>
            About right at the end of the tax year
          </p>
          <p>
            {refund > 0
              ? "Some of this job’s pay is in a lower band, but the difference is under $1."
              : `All of this job’s pay is in the ${rate} band, which ${code} takes.`}
          </p>
        </>
      ) : (
        <>
          <p {...stylex.props(styles.yearEndTitle)}>
            You may get about {formatWholeMoney(refund)} back
          </p>
          <p>
            {code} takes {rate}, but some of this job’s pay is in a lower band.
            Inland Revenue refunds the difference after the tax year ends on 31
            March, or a{" "}
            <a {...stylex.props(styles.link)} href={TAILORED_TAX_CODES}>
              tailored tax code
            </a>{" "}
            can take less during the year.
          </p>
        </>
      )}
      <p>
        This counts income tax only, not tax credits, and assumes your main
        job’s code is M.
      </p>
    </div>
  );
}

export function Results({
  breakdown,
  inputs,
  shown,
  onShownChange,
  annualGross,
  companion,
  headingRef,
}: {
  breakdown: Breakdown;
  inputs: Inputs;
  shown: Period;
  onShownChange: (p: Period) => void;
  annualGross: number;
  companion: string;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  const amount = formatMoney(breakdown.takeHome);
  const hasIncome = annualGross > 0;
  const rows = lines(breakdown, inputs, annualGross);
  return (
    <>
      <div {...stylex.props(styles.hero)}>
        <h2 ref={headingRef} tabIndex={-1} {...stylex.props(styles.overline)}>
          Your take-home pay
        </h2>
        <p
          {...stylex.props(styles.amount, styles.amountSize(amount.length))}
          data-testid="take-home"
        >
          {amount}
        </p>
        <p {...stylex.props(styles.per)} data-testid="per-period">
          {hasIncome
            ? `${PER_PERIOD[shown]} · ${companion}`
            : "Enter your income to see your take-home pay."}
        </p>
      </div>
      <SegmentedControl
        legend="Show amounts per"
        name="shown-period"
        options={PERIOD_OPTIONS}
        value={shown}
        onChange={onShownChange}
      />
      {hasIncome && (
        <>
          <BreakdownBar takeHome={breakdown.takeHome} parts={rows} />
          <dl {...stylex.props(styles.rows)} data-testid="breakdown">
            {rows.map((r) => (
              <div key={r.key} {...stylex.props(styles.row)} data-row={r.key}>
                <dt {...stylex.props(styles.label)}>
                  {r.series !== undefined && (
                    <span
                      {...stylex.props(styles.swatch, series[r.series])}
                      aria-hidden="true"
                    />
                  )}
                  {r.label}
                  {r.note && (
                    <span {...stylex.props(styles.note)}>{r.note}</span>
                  )}
                </dt>
                <dd {...stylex.props(styles.value)}>{r.value}</dd>
              </div>
            ))}
            <div
              {...stylex.props(styles.row, styles.totalRow)}
              data-row="take-home"
            >
              <dt {...stylex.props(styles.label, styles.totalLabel)}>
                <span
                  {...stylex.props(styles.swatch, series.takeHome)}
                  aria-hidden="true"
                />
                Take-home pay
              </dt>
              <dd {...stylex.props(styles.value, styles.totalValue)}>
                {amount}
              </dd>
            </div>
          </dl>
          {inputs.secondary && inputs.mainJobIncome > 0 && (
            <YearEnd inputs={inputs} secondJobIncome={annualGross} />
          )}
        </>
      )}
      <p {...stylex.props(styles.footnote)}>
        An estimate using {inputs.taxYear.name} rates from Inland Revenue:
        income tax, the ACC earners’ levy (capped at{" "}
        {formatWholeMoney(inputs.taxYear.accLevy.maxEarnings)} for a main job)
        and student loan repayments. Payroll rounds each pay, so yours can
        differ by a few cents. Not financial advice.
      </p>
    </>
  );
}

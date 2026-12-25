"use client";

import { useId, useRef } from "react";

import { a11y } from "@/styles/shared";
import { sx } from "@/styles/sx";
import {
  breakpoints,
  colors,
  fonts,
  fontSizes,
  lineHeights,
  radii,
  shadows,
  space,
  strokes,
} from "@/styles/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

import type { TaxYear } from "@/lib/tax";
import { formatWholeMoney } from "@/lib/format";

import { Icon } from "./icons";
import { useEarlyInput } from "./use-early-input";

const styles = stylex.create({
  field: {
    display: "flex",
    flexDirection: "column",
    gap: space.s8,
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  code: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "clamp(108px, 32%, 200px)",
  },
  label: {
    fontFamily: fonts.heavy,
    fontSize: fontSizes.body,
    lineHeight: lineHeights.body,
    fontWeight: 800,
    color: colors.textAccent,
  },
  box: {
    display: "flex",
    alignItems: "center",
    gap: space.s8,
    minHeight: 48,
    paddingBlock: 0,
    // The border thickens on focus, so the padding gives back the difference
    paddingInline: {
      default: space.s16,
      ":focus-within": `calc(${space.s16} - 0.5px)`,
    },
    backgroundColor: colors.surfaceCard,
    borderStyle: "solid",
    borderWidth: { default: strokes.field, ":focus-within": strokes.focus },
    borderColor: {
      default: colors.borderField,
      ":focus-within": colors.borderFocus,
    },
    borderRadius: radii.md,
    boxShadow: { default: "none", ":focus-within": shadows.focusRing },
  },
  prefix: {
    fontWeight: 700,
    color: colors.textSecondary,
  },
  suffix: {
    flexShrink: 0,
    color: colors.textSecondary,
  },
  hint: {
    fontSize: fontSizes.small,
    lineHeight: lineHeights.small,
    color: colors.textSecondary,
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: "auto",
    minWidth: 0,
    height: 44,
    padding: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    outlineStyle: "none",
    fontWeight: 700,
    color: colors.textPrimary,
    "::placeholder": {
      color: colors.textSecondary,
      fontWeight: 400,
    },
  },
  value: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: "auto",
    minWidth: 0,
    fontWeight: 700,
    color: colors.textPrimary,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  // On a phone the tax code field drops its icon so the code fits, as in the design
  icon: {
    display: { default: "none", [breakpoints.tabletUp]: "block" },
    flexShrink: 0,
    color: colors.iconDefault,
  },
  help: {
    display: "grid",
    alignItems: "center",
    justifyItems: "center",
    flexShrink: 0,
    width: 32,
    height: 32,
    marginRight: `calc(${space.s8} * -1)`,
    padding: 0,
    borderWidth: 0,
    borderRadius: radii.full,
    backgroundColor: "transparent",
    color: { default: colors.iconDefault, ":hover": colors.iconAccent },
    cursor: "pointer",
  },
  popover: {
    width: "min(360px, calc(100vw - 32px))",
    padding: space.s24,
    borderWidth: 0,
    borderRadius: radii.xl,
    backgroundColor: colors.surfaceCard,
    color: colors.textPrimary,
    boxShadow: shadows.card,
    fontSize: fontSizes.small,
    lineHeight: lineHeights.small,
  },
  popoverTitle: {
    marginBottom: space.s4,
    fontSize: fontSizes.title,
    lineHeight: lineHeights.title,
    fontWeight: 700,
  },
  popoverList: {
    display: "grid",
    gap: space.s8,
    marginTop: space.s12,
    marginBottom: space.s20,
    marginInline: 0,
    paddingLeft: space.s20,
  },
  popoverClose: {
    minHeight: 44,
    paddingBlock: 0,
    paddingInline: space.s20,
    borderWidth: strokes.field,
    borderStyle: "solid",
    borderColor: colors.borderFocus,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceCard,
    color: colors.textAccent,
    fontWeight: 700,
    cursor: "pointer",
  },
});

export function IncomeField({
  label,
  suffix,
  hint,
  value,
  onChange,
  onBlur,
}: {
  label: string;
  suffix?: string;
  hint?: string;
  value: string;
  onChange: (text: string) => void;
  onBlur: () => void;
}) {
  const id = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const change = (text: string) => onChange(text.replaceAll(/[^\d.,]/g, ""));
  useEarlyInput(() => {
    const early = inputRef.current?.value ?? value;
    if (early !== value) change(early);
  });
  return (
    <div {...stylex.props(styles.field)}>
      <label htmlFor={id} {...stylex.props(styles.label)}>
        {label}
        {suffix !== undefined && (
          <span {...sx("visually-hidden", a11y.visuallyHidden)}> {suffix}</span>
        )}
      </label>
      <div {...stylex.props(styles.box)}>
        <span {...stylex.props(styles.prefix)} aria-hidden="true">
          $
        </span>
        <input
          ref={inputRef}
          id={id}
          {...stylex.props(styles.input)}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          maxLength={15}
          value={value}
          onChange={(e) => {
            change(e.target.value);
          }}
          onBlur={onBlur}
          aria-describedby={hint === undefined ? undefined : hintId}
        />
        {suffix !== undefined && (
          <span {...stylex.props(styles.suffix)} aria-hidden="true">
            {suffix}
          </span>
        )}
      </div>
      {hint !== undefined && (
        <p id={hintId} {...stylex.props(styles.hint)}>
          {hint}
        </p>
      )}
    </div>
  );
}

export function TaxCodeField({
  code,
  taxYear,
}: {
  code: string;
  taxYear: TaxYear;
}) {
  const { ietc } = taxYear;
  const labelId = useId();
  const helpId = useId();
  return (
    <div {...stylex.props(styles.field, styles.code)}>
      <span id={labelId} {...stylex.props(styles.label)}>
        Tax code
      </span>
      <div {...stylex.props(styles.box)}>
        <Icon name="document-currency" size={20} xstyle={styles.icon} />
        <output
          {...stylex.props(styles.value)}
          aria-labelledby={labelId}
          data-testid="tax-code"
        >
          {code}
        </output>
        <button
          type="button"
          {...stylex.props(styles.help)}
          popoverTarget={helpId}
          aria-label="What does my tax code mean?"
        >
          <Icon name="question" size={20} />
        </button>
      </div>
      <div id={helpId} popover="auto" {...stylex.props(styles.popover)}>
        <h2 {...stylex.props(styles.popoverTitle)}>Your tax code</h2>
        <p>It follows the options you pick.</p>
        <ul {...stylex.props(styles.popoverList)}>
          <li>
            <strong>M</strong> is for your main job.
          </li>
          <li>
            <strong>ME</strong> adds the independent earner tax credit, for
            incomes from {formatWholeMoney(ietc.from)} to{" "}
            {formatWholeMoney(ietc.to)}.
          </li>
          <li>
            <strong>SB, S, SH, ST</strong> and <strong>SA</strong> are for a
            second job, picked by your total pay from every job.
          </li>
          <li>
            <strong>SL</strong> on the end means you repay a student loan.
          </li>
        </ul>
        <button
          type="button"
          {...stylex.props(styles.popoverClose)}
          popoverTarget={helpId}
          popoverTargetAction="hide"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

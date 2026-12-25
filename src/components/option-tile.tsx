"use client";

import { useRef } from "react";

import { a11y } from "@/styles/shared";
import { sx } from "@/styles/sx";
import {
  breakpoints,
  colors,
  fontSizes,
  lineHeights,
  radii,
  shadows,
  space,
  strokes,
} from "@/styles/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

import type { IconName } from "./icons";
import { Icon } from "./icons";
import { useEarlyInput } from "./use-early-input";

const TILE_HEIGHT_IN_2020_PHONE_DESIGN = 106;

const styles = stylex.create({
  tile: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: space.s8,
    minHeight: {
      default: TILE_HEIGHT_IN_2020_PHONE_DESIGN,
      [breakpoints.tilesInOneRow]: null,
    },
    aspectRatio: { default: null, [breakpoints.tilesInOneRow]: "1" },
    height: "100%",
    minWidth: 0,
    paddingBlock: space.s12,
    paddingInline: space.s8,
    borderWidth: strokes.thin,
    borderStyle: "solid",
    borderColor: { default: colors.borderSubtle, ":hover": colors.accentBrand },
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceCard,
    color: { default: colors.textSecondary, ":hover": colors.textPrimary },
    boxShadow: shadows.raised,
    cursor: "pointer",
    userSelect: "none",
    transitionProperty: "background-color, color, box-shadow",
    transitionDuration: { default: "120ms", [breakpoints.reducedMotion]: "0s" },
    // The checkbox is visually hidden, so its keyboard focus shows on the tile
    outlineStyle: { default: "none", ":has(:focus-visible)": "solid" },
    outlineWidth: strokes.focus,
    outlineColor: colors.borderFocus,
    outlineOffset: 3,
  },
  checked: {
    borderColor: colors.accentFill,
    backgroundColor: colors.accentFill,
    color: colors.textOnAccent,
    boxShadow: shadows.accent,
  },
  label: {
    maxWidth: "100%",
    fontSize: fontSizes.small,
    lineHeight: lineHeights.small,
    fontWeight: 700,
    textAlign: "center",
    overflowWrap: "anywhere",
  },
});

export function OptionTile({
  label,
  icon,
  checked,
  onChange,
}: {
  label: string;
  icon: IconName;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  useEarlyInput(() => {
    const early = inputRef.current?.checked ?? checked;
    if (early !== checked) onChange(early);
  });
  return (
    <label {...stylex.props(styles.tile, checked && styles.checked)}>
      <input
        ref={inputRef}
        type="checkbox"
        {...sx("visually-hidden", a11y.visuallyHidden)}
        checked={checked}
        onChange={(e) => {
          onChange(e.target.checked);
        }}
      />
      <Icon name={icon} size={32} />
      <span {...stylex.props(styles.label)}>{label}</span>
    </label>
  );
}

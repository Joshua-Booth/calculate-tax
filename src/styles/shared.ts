import * as stylex from "@stylexjs/stylex";

import { colors, strokes } from "./tokens.stylex";

export const a11y = stylex.create({
  // Off screen but still read by screen readers, and still focusable for inputs
  visuallyHidden: {
    position: "absolute",
    width: 1,
    height: 1,
    margin: -1,
    padding: 0,
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
    borderWidth: 0,
  },
});

// Dusk Lilac text is 4.4:1 on the lilac tint, under AA, so it sits on white
export const surfaces = stylex.create({
  forAccentText: {
    borderWidth: strokes.thin,
    borderStyle: "solid",
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceCard,
  },
});

# Layout and tabs

The page has three layouts. From 1200px wide, Details and Results sit side by side and results update as you type. From 640px to 1199px, a centred card on the background art shows one pane at a time, with Details and Results tabs. Below 640px the same tabs fill a white screen edge to edge. On the tabbed layouts, Calculate opens Results and moves focus to its heading, and the arrow keys move between the tabs.

## Sub-features

- `layout-desktop` shows both panes with no tabs or Calculate button, and live results.
- `layout-footer` credits the designer and links to joshuabooth.nz.
- `layout-tabs` starts on Details with Results hidden, below 1200px.
- `layout-calculate` opens Results with Calculate, focuses `Your take-home pay`, and tidies the income.
- `layout-tab-keys` moves between the tabs with the arrow keys.

## How to get to it (user POV)

- Open the site on a screen 1200px or wider for two panes.
- Open it on a tablet or phone, or a narrower window, for tabs.
- Press `Calculate`, choose a tab, or press Left or Right while a tab has focus.

## Driving it with verify drive

Preconditions:

- `verify doctor` prints only ✓ lines for the instance.
- The page is fresh from `page.goto("/")`.
- Run it with `verify drive layout-tabs` (projects `desktop,phone`). Add `--project tablet,phone-safari,firefox` or `--width <px>` for other sizes. The desktop test skips below 1200px and the tabs test skips from 1200px, so each project reports one skipped test.

- **Two panes.** On desktop, check nothing is hidden behind tabs. `getByRole("tablist")` and `getByRole("button", { name: "Calculate" })` are hidden, and the heading `Your take-home pay` is visible.
- **Live results.** Type 52000. `await setIncome(page, "52000")`. `getByTestId("take-home")` reads `$43,082.00` without pressing anything.
- **Footer.** `getByRole("contentinfo").getByRole("link", { name: "Joshua Booth" })` links to `https://joshuabooth.nz`.
- **Tabs.** Below 1200px, check where the page starts. In `getByRole("tablist", { name: "Calculator" })`, the `Details` tab has `aria-selected="true"` and `Your take-home pay` is hidden.
- **Calculate.** Type 52000 and press Calculate. `await setIncome(page, "52000")` and `getByRole("button", { name: "Calculate" }).click()`. The `Results` tab is selected, `Your take-home pay` has focus, and the take-home reads `$43,082.00`.
- **Arrow keys.** Focus the Results tab and press Left, then Right. `results.focus()`, `page.keyboard.press("ArrowLeft")` and `page.keyboard.press("ArrowRight")`. Details becomes selected and focused, and Income reads `52,000`. Then Results is selected again.
- **Proof.** The desktop folder has `01-two-panes.png`. The phone folder has `01-details-tab.png` to `03-arrow-keys.png`. Both have `.aria.yml` files and `steps.jsonl`.

## Gotchas

- The layouts change at 640px and 1200px, and the tiles go from rows of three and two to one row of five at 540px. Check a layout change on both sides of each (`--width 639`, `--width 640`, `--width 1199`, `--width 1200`). `src/styles/tokens.stylex.ts` lists the smaller breakpoints too. `mise run test:e2e` sweeps 28 widths from 320 to 1920 for overflow and clipped text.
- The tab bar sticks to the bottom of a short screen and shows a shadow only while content scrolls under it. Prove that with a short viewport (`--height 600`), as `tests/e2e/calculator.spec.ts` does.
- Calculate focuses the heading in the next animation frame. Use `toBeFocused()`, which retries, not a one-off check.
- WebKit doesn't Tab to form controls by default. Focus the tab with `.focus()` rather than pressing Tab, as this journey does.
- The phone and tablet backgrounds differ: the art only shows from 640px. Screenshots from `phone` and `tablet` should differ there.

# Take-home pay

A user types their income, turns on the deductions that apply to them, and sees their take-home pay with a row for each deduction and a bar showing the shares. Screen reader users hear the result once typing settles. Everything is worked out in the page, so nothing is sent or stored.

## Sub-features

- `take-home-empty` shows a prompt and no breakdown until there's an income.
- `take-home-inputs` takes an income and the four option tiles (KiwiSaver, This is a second job, Student loan, Tax credits). The ACC levy has no tile: it's always taken.
- `take-home-breakdown` shows gross income, each deduction, the total and a breakdown bar.
- `take-home-announce` tells screen readers the result half a second after typing stops.
- `take-home-toggle` updates the total and removes the row when a tile is turned off.
- `take-home-local` sends no requests and stores nothing while the user works.

## How to get to it (user POV)

- Open the site. The Income field and the tiles are on the Details pane.
- On desktop (1200px and wider), results sit beside the form and update as you type.
- On a phone or tablet, press `Calculate` or the `Results` tab.

## Driving it with verify drive

Preconditions:

- `verify doctor` prints only ✓ lines for the instance.
- The page is fresh from `page.goto("/")`.
- Run it with `verify drive take-home` (projects `desktop,phone`).

- **Empty state.** Open Results before typing. `await showResults(page)`. `getByTestId("per-period")` reads `Enter your income to see your take-home pay.` and `getByTestId("breakdown")` isn't there.
- **Enter income.** Type 85000 in Income. `await setIncome(page, "85000")`. The tax code still reads `M`.
- **Turn on tiles.** Choose KiwiSaver and Student loan. `await setTile(page, "KiwiSaver", true)` and `await setTile(page, "Student loan", true)`. `getByTestId("tax-code")` reads `M SL`.
- **Read the result.** Open Results. `await showResults(page)`. `getByTestId("take-home")` reads `$55,305.36`, `getByTestId("per-period")` reads `a year · about $1,064 a week`, and the rows read `gross` `$85,000.00`, `tax` `−$17,927.50`, `acc` `−$1,487.50`, `kiwisaver` `−$2,975.00`, `student-loan` `−$7,304.64` and `take-home` `$55,305.36`. `getByRole("img", { name: /^Breakdown: / })` is visible.
- **Screen reader message.** Wait for the live region. `page.locator('[aria-live="polite"]')` reads `Take-home pay $55,305.36 a year`.
- **Turn a tile off.** Go back to Details and turn Student loan off. `await showDetails(page)` and `await setTile(page, "Student loan", false)`. The tax code reads `M`. On Results, the take-home reads `$62,610.00` and there's no `[data-row="student-loan"]`.
- **Nothing sent or stored.** Record every request after the first load, then check storage at the end. `page.on("request", …)` sees nothing except GETs to `/_next/static/`. `page.evaluate` finds `document.cookie` empty and `localStorage` and `sessionStorage` at length 0.
- **Proof.** The journey calls `proof()` after the empty state, the filled details, the results and the tile change. Each test folder has `01-empty.png` to `04-student-loan-off.png`, their `.aria.yml` files, and `steps.jsonl` with every value read.

## Gotchas

- The income field drops anything but digits, commas and points as you type, and formats the number when you leave it (`85000` becomes `85,000`). Assert the result, not the field's value, unless the formatting is what you're testing.
- Money uses a real minus sign (`−$17,927.50`, U+2212). A hyphen won't match.
- The live region waits 500ms after the last change. Use `toHaveText`, which retries, not a one-off read.
- The take-home amount shrinks its font for long numbers. Check that a seven-figure income fits with `verify drive layout-tabs --width 320` and a journey that types `1234567.89`.
- Rounding: each row rounds to the cent before they're added up, so a month's take-home isn't exactly a year's divided by 12. The expected values come from `tests/e2e/calculator.spec.ts`.

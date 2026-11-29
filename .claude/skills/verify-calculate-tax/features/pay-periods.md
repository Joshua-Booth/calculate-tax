# Pay periods

A user says how often they're paid (per hour, week, fortnight, month or year) and can show the results in any of those periods. An hourly income uses the hours a week from Advanced settings. Until the user picks a results period, results follow the income's period.

## Sub-features

- `periods-income` turns an income per hour, week, fortnight or month into a year (52 weeks, 26 fortnights, 12 months).
- `periods-shown` shows the take-home and every row per hour, week, fortnight, month or year, with a second figure for scale.
- `periods-hourly` uses the hours a week from Advanced settings for hourly income and hourly results, and shows them in the summary.

## How to get to it (user POV)

- On Details, choose a period in the `Income is per` group.
- On Results, choose a period in the `Show amounts per` group.
- For hours, open `Advanced settings` (`Settings` on phones) and change `Hours a week`.

## Driving it with verify drive

Preconditions:

- `verify doctor` prints only ✓ lines for the instance.
- The page is fresh from `page.goto("/")`, so both groups are on Year and the hours are 40.
- Run it with `verify drive pay-periods` (projects `desktop,phone`).

- **Fortnightly income.** Choose Fortnight and type 3000. `await pickPeriod(page, "Income is per", "Fortnight")` and `await setIncome(page, "3000")`. On Results, `Show amounts per` has `Fortnight` checked and the `gross` row reads `$3,000.00`.
- **Show it per year.** Choose Year in `Show amounts per`. `await pickPeriod(page, "Show amounts per", "Year")`. The `gross` row reads `$78,000.00`.
- **Every results period.** With $85,000 a year, KiwiSaver and a student loan, choose each period in turn. `await pickPeriod(page, "Show amounts per", period)`. The take-home and `per-period` read Week `$1,063.57` with `a week · about $55,305 a year`, Fortnight `$2,127.13` with `a fortnight · about $55,305 a year`, Month `$4,608.77` with `a month · about $1,064 a week`, and Hour `$26.59` with `an hour · about $55,305 a year`.
- **Hourly income.** Choose Hour, type 40, and set 37.5 hours. `await pickPeriod(page, "Income is per", "Hour")`, `await setIncome(page, "40")`, then `await openSettings(page)`, `getByRole("spinbutton", { name: "Hours a week" }).fill("37.5")` and `await closeSettings(page)`. The summary next to the settings button shows `37.5 hours a week`.
- **Hourly as a year.** On Results, choose Year. `await pickPeriod(page, "Show amounts per", "Year")`. The `gross` row reads `$78,000.00` (40 × 37.5 × 52).
- **Proof.** Each test folder has `01-fortnight-in.png` to `05-hourly-as-year.png` with their `.aria.yml` files and `steps.jsonl`.

## Gotchas

- Once the user picks a results period, results stay on it when the income period changes. Only a fresh page follows the income period again.
- The radios are visually hidden. Click the label (as `pickPeriod` does), and assert with `getByRole("radio", { name }).toBeChecked()`.
- Both groups use the same labels. Always scope to `getByRole("group", { name: "Income is per" })` or `"Show amounts per"`, or `Year` matches twice.
- `Show amounts per` is on the Results pane. Below 1200px, call `showResults(page)` first.

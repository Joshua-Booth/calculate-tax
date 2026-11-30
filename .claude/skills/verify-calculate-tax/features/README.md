# Calculate Tax verification map

This folder is the maintained list of what a user can do in Calculate Tax and how to prove each one works. Read this index before driving the app, then use the matching feature file as the recipe. Each feature file has a journey of the same name in `../journeys/`, which `verify drive <feature>` runs.

## Baseline preconditions

- Run everything from the checkout root. `verify` below means `.claude/skills/verify-calculate-tax/scripts/verify`. Type the full path each time.
- Start an instance with `verify launch`. It builds `out/`, serves it on a free `127.0.0.1` port, and prints `verify: ready: <url>`.
- `verify doctor` must print only ✓ lines: the process and port are this run's, the page and its assets load, and the build matches the current sources.
- Journeys take `test` from `tests/e2e/helpers.ts`, which sets the browser clock to 1 October 2026, so every figure below is a 2026–27 one. The page picks its tax year by date, and 2027–28 starts on 1 April 2027.
- There's no data to seed and no login. Every journey starts from `page.goto("/")`, where income is empty, income and results are per Year, all four tiles are off, KiwiSaver is 3.5% and hours are 40 a week. The ACC levy is always taken.
- Never drive an instance this run didn't launch. `verify drive` refuses one that fails doctor.

## Driving conventions

- Drive through Playwright with `verify drive <journey> --project <projects>`. Use `desktop` and `phone` by default, and add `tablet`, `phone-safari`, `firefox` or `--width <px>` when the change is about layout.
- Use the actions in `tests/e2e/helpers.ts` (`setIncome`, `setTile`, `pickPeriod`, `showResults`, `showDetails`, `openSettings`, `closeSettings`, `row`, `isDesktop`). They do the same thing on every layout.
- Prefer roles and accessible names, then the `data-testid` and `data-row` hooks in SKILL.md's handle table. Never use StyleX class names, which change with every style edit.
- Below 1200px, Results is a separate tab. Call `showResults(page)` before asserting on it.
- Treat the commands as literal. Money uses a real minus sign (`−`, U+2212).

## Proof and skip reporting

- Call `proof(page, step, read)` after the `expect` that proves each step. It saves a screenshot, the accessibility tree and the values read.
- The trace and video in each test folder show the actions. The `proof()` files show the state after them.
- Report the evidence folder `verify drive` prints, with the projects it ran.
- A test that `test.skip` skips for a layout (such as the desktop test on `phone`) is not verified on that layout. Say which project covered it.
- If a step can't be reached, report the step, the command and the precondition that wasn't met. Don't count it as verified through another path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing what the user sees. It then has exactly four H2 sections, in this order:

1. `Sub-features` lists short IDs, one line each. The journey marks each one with a `// <id>:` comment.
2. `How to get to it (user POV)` lists every way a user reaches it.
3. `Driving it with verify drive` starts with `Preconditions:`, then labelled bullets that pair each user action with the exact Playwright call and what you should see.
4. `Gotchas` lists traps that waste or invalidate a run.

Keep implementation details out of the map. Name only user paths, stable handles, required state, commands and observable proof.

## Features

- [Take-home pay](./take-home.md) covers entering income, the option tiles, the results breakdown, the screen reader message, and that nothing is sent or stored.
- [Pay periods](./pay-periods.md) covers income per hour, week, fortnight, month or year, and showing results in another period.
- [Tax codes](./tax-codes.md) covers M, ME, SL, a second job's code from the pay from both jobs, its year-end check, the second-job rules, and the help popover.
- [Advanced settings](./advanced-settings.md) covers the KiwiSaver rate, hours a week with its error, and every way to close the dialog.
- [Layout and tabs](./layout-tabs.md) covers desktop's two panes and the Details/Results tabs, Calculate and arrow keys on smaller screens.

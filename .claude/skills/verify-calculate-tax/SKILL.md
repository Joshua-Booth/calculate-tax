---
name: verify-calculate-tax
description: Launch Calculate Tax (the New Zealand take-home pay calculator) as its built static site on a private port, drive it in real browsers with Playwright journeys, and keep screenshots, accessibility snapshots, video and traces as proof. Use it to prove a UI, layout or tax-rule change works in the real app, to capture before/after screenshots for a PR, or to check the page at a given screen width.
---

<!-- cspell:words worktrees -->

# Verify Calculate Tax

Calculate Tax is one page: a form (income, pay period, four option tiles, an Advanced settings dialog) and a results pane with the take-home pay and a breakdown. It's a static export (`next build` writes `out/`) with no backend, no login, no storage and no network calls. All state lives in the page and resets on reload. So there's no database or seed data to set up: every journey starts from `page.goto("/")` with the defaults.

The surface this skill drives is the built site in a browser, the same files Netlify serves. Two other surfaces aren't covered here:

- Storybook (`mise run storybook`, port 6006) shows components one at a time, and `mise run test:storybook` runs their play tests. Use it for a component's states, not for user journeys.
- `src/lib/tax.ts` is plain functions. `mise run coverage` proves the sums. A journey proves the sums reach the screen.

Everything runs from the checkout root through one script:

```sh
.claude/skills/verify-calculate-tax/scripts/verify launch               # build out/, serve it on a free 127.0.0.1 port
.claude/skills/verify-calculate-tax/scripts/verify doctor               # is this instance worth driving?
.claude/skills/verify-calculate-tax/scripts/verify drive take-home      # run a journey, keep the evidence
.claude/skills/verify-calculate-tax/scripts/verify stop                 # stop what launch started
```

The rest of this file calls that script `verify`. Always type the full path, because shell functions and aliases don't carry over between commands.

## Launch

`verify launch [--name N] [--ref REF] [--no-build]`

It needs the toolchain and dependencies in place: `mise install` and `pnpm install` in this checkout, and Playwright's Chromium (`mise exec -- playwright install chromium`). A fresh clone or a new machine needs all three first. If mise says the checkout's config isn't trusted, run `mise trust` in it. Doctor checks the browser, and the build fails without the rest. The build's output goes to `.verify/servers/<name>/build.log`.

1. Runs `mise run --force build`, which writes `out/`. It takes a few seconds.
2. Starts `serve` on `out/` at `tcp://127.0.0.1:0`, so the OS picks a free port. It never touches port 3000, a running `next dev`, or another checkout's instance. `next dev` writes to `.next/dev` and the build to `.next`, so they don't collide.
3. Waits for serve's `Accepting connections at http://127.0.0.1:<port>` line, then checks the page is usable: `GET /` must contain `Tax Calculator`, and every `/_next/static/` file that `index.html` references must return 200.
4. Records the instance in `.verify/servers/<name>/` (pid, url, commit, build ID, hashes of the build inputs and the served page) and prints `verify: ready: http://127.0.0.1:<port> (...)`.

The default name is `main`. A second instance needs its own `--name`. Launch refuses to start a name that's already running, so it never double-drives an instance. If an earlier run of that name died, launch clears what it left first.

`--ref REF` builds another commit, for a before/after comparison. It checks `REF` out in a detached worktree at `.verify/worktrees/<name>`, runs `pnpm install --frozen-lockfile --ignore-scripts` there (`--ignore-scripts` keeps it from reinstalling the shared git hooks), builds, and serves that `out/`. It takes 10 seconds or so.

`--no-build` serves the existing `out/` as it is. Use it only when you know `out/` matches the code. Doctor still checks the build inputs against the launch-time hash.

Teardown is `verify stop` (see Cleanup).

## Doctor

`verify doctor [--name N]` is read-only. Run it first whenever anything looks off. It exits 0 only when every line is a ✓:

```text
instance 'main' (http://127.0.0.1:58885, started 2026-11-30T11:20:09+1300)
  ✓ process: pid 69233 is serve for ./out
  ✓ port: 58885 is held by pid 69233
  ✓ http: GET / is the calculator
  ✓ assets: all 12 load
  ✓ build: serving build Lzp4vZ_4ky275CVf2YNtK from master at 7adcd58
  ✓ sources: unchanged since the build
  ✓ browser: Playwright's Chromium is installed
```

- `build ✗` means `out/` was rebuilt after launch, often by `mise run test:e2e`, which builds first. The page you'd drive is no longer the one launch checked.
- `sources ✗` means `src/`, `public/` or the build config changed after the build. Driving it would prove old code. Each ✗ line prints the exact commands to relaunch.

`verify drive` runs doctor first and refuses to drive a failing instance.

## Drive

`verify drive <journey|path.spec.ts> [--name N] [--project P,P] [--width W [--height H]] [--label L] [-- <playwright args>]`

A journey is a Playwright test in `journeys/`. Drive runs it with the repo's own Playwright (`playwright.verify.config.ts` next to this file) against the instance's URL, records a trace, a video and a final screenshot for every test, and writes it all to a new evidence folder. There's no `webServer` in that config, so a journey can only reach an instance that launch started and doctor passed.

Shipped journeys, one per feature in [`features/`](features/README.md):

| Journey             | Proves                                                                                       |
| ------------------- | -------------------------------------------------------------------------------------------- |
| `take-home`         | $85,000 with KiwiSaver and a student loan takes home $55,305.36, every row, the announcement |
| `pay-periods`       | Fortnightly and hourly income, and results per week, fortnight, month, hour and year         |
| `tax-codes`         | M, M SL, ME SL, a second job's code from both jobs' pay and its year-end check, and the help popover                |
| `advanced-settings` | KiwiSaver rate, hours a week with its error, Done, Escape and Close                          |
| `layout-tabs`       | Desktop's two panes, and the Details/Results tabs, Calculate and arrow keys below 1200px     |

Projects (`--project`, default `desktop,phone`):

| Project        | Browser and screen                       | Layout                                        |
| -------------- | ---------------------------------------- | --------------------------------------------- |
| `desktop`      | Chromium, 1440×960                       | Two panes, results update as you type         |
| `tablet`       | Chromium, 834×1112                       | Centred card on the background art, tabs      |
| `phone`        | Chromium as a Pixel 7, touch             | Full-bleed white, tabs                        |
| `phone-safari` | WebKit as an iPhone 15                   | Same as phone                                 |
| `firefox`      | Firefox, 1440×960                        | Two panes                                     |
| `width`        | Chromium at `--width` × `--height` (900) | Whatever that width gets; only with `--width` |

The layout breakpoints are 640px (phone to tablet) and 1200px (tabs to two panes). Smaller ones adjust spacing and type at 350 and 380px, put all four tiles in one row from 540px, and widen the desktop padding from 1360px. `src/styles/tokens.stylex.ts` lists them all. To check either side of one, drive at that width and one pixel under it.

`--label before` or `--label after` names the evidence folder, so a pair of runs is easy to find.

### Writing a journey for your change

Put one-off journeys in `.verify/journeys/` (git-ignored) and pass the path: `verify drive .verify/journeys/my-change.spec.ts`. Start from this:

```ts
import { proof } from "../../.claude/skills/verify-calculate-tax/journeys/proof";
import {
  expect,
  row,
  setIncome,
  setTile,
  showResults,
  test,
} from "../../tests/e2e/helpers";

test("what the user does and sees", async ({ page }) => {
  await page.goto("/");
  await setIncome(page, "85000");
  await setTile(page, "Student loan", true);
  await expect(page.getByTestId("tax-code")).toHaveText("M SL");
  await proof(page, "details", { taxCode: page.getByTestId("tax-code") });
  await showResults(page);
  await expect(row(page, "student-loan")).toHaveText("−$7,304.64");
  await proof(page, "results", { studentLoan: row(page, "student-loan") });
});
```

A shipped journey imports the same files from `../../../../tests/e2e/helpers` and `./proof`.

- Take `test` and `expect` from `tests/e2e/helpers.ts`, not from `@playwright/test`. Its `test` sets the browser clock to 1 October 2026, because the page picks its tax year by date and the pinned figures are 2026–27 ones. To see another year, call `page.clock.setFixedTime()` and reload, as the e2e "tax years" tests do.
- `tests/e2e/helpers.ts` also holds the user actions the e2e suite uses: `setIncome`, `setMainJobPay`, `setTile`, `pickPeriod`, `showResults`, `showDetails`, `openSettings`, `closeSettings`, `row` and `isDesktop`. They work on every layout. For example, `showResults` presses Calculate below 1200px and just checks the pane on desktop. Use them, so a journey follows the app when the e2e suite does.
- `proof(page, step, read)` saves `NN-step.png` (full page, transitions finished), `NN-step.aria.yml` (the accessibility tree) and a line in `steps.jsonl` with the URL, viewport and the text of each locator in `read`. Call it straight after the `expect` that proves the step.
- Money uses a real minus sign (`−$7,304.64`, U+2212), not a hyphen.

Stable handles. Use these rather than CSS classes or positions:

| What                  | Locator                                                                                                                                                                     |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Income                | `getByRole("textbox", { name: "Income" })`                                                                                                                                  |
| Tax code              | `getByTestId("tax-code")`; help: `getByRole("button", { name: "What does my tax code mean?" })`                                                                             |
| Pay periods           | `getByRole("group", { name: "Income is per" })`, `getByRole("group", { name: "Show amounts per" })`, then `getByRole("radio", { name: "Week" })`                            |
| Option tiles          | `getByRole("checkbox", { name: "KiwiSaver" })`, and `This is a second job`, `Student loan`, `Tax credits`. ACC has no tile: its row is always in the breakdown              |
| Main job pay          | `getByRole("textbox", { name: "Main job pays about a year" })`, shown once `This is a second job` is on; `setMainJobPay(page, value)` fills it |
| Buttons               | `Calculate` (below 1200px only), `Advanced settings` (`Settings` on phones, so match `/settings/i`)                                                                         |
| Settings dialog       | `getByRole("dialog", { name: "Advanced settings" })`; `combobox` `KiwiSaver contribution`; `spinbutton` `Hours a week`; buttons `Done` and `Close` |
| Tabs (below 1200px)   | `getByRole("tablist", { name: "Calculator" })` with `tab` `Details` and `Results`                                                                                           |
| Results               | `getByTestId("take-home")`, `getByTestId("per-period")`, `getByTestId("breakdown")`, `getByRole("img", { name: /^Breakdown: / })`                                           |
| Breakdown rows        | `[data-row="gross" \| "tax" \| "acc" \| "kiwisaver" \| "student-loan" \| "tax-credit" \| "take-home"] dd` (or `row(page, key)`)                                             |
| Year-end check        | `getByTestId("year-end")` once both jobs' pay is in; its `link` `tailored tax code` shows when $1 or more comes back |
| Screen reader message | `[aria-live="polite"]`, which reads `Take-home pay $55,305.36 a year` half a second after typing stops                                                                      |

To look around by hand, take the URL from `verify status` and open it in any browser, or in the Playwright MCP tools if the session has them. Hand exploring isn't proof. Turn what you find into a journey.

## Evidence

Each drive writes `.verify/evidence/<local date>-<time>-<label or name>-<journey>/`, such as `20261130-112705-main-take-home`. Nothing deletes it:

```text
run.json                     instance, URL, ref, commit, dirty flag, build ID, projects
drive.log                    Playwright's output
report/index.html            HTML report with each step's screenshot and the trace viewer
report.json                  machine-readable results
tests/<test>-<project>/
  01-empty.png               proof() screenshots, numbered in order
  01-empty.aria.yml          the accessibility tree at that step
  steps.jsonl                one line per proof(): URL, viewport, values read
  video.webm                 the whole run
  trace.zip                  every action with the page before and after it
  test-finished-1.png        the final screen (test-failed-1.png and error-context.md if it failed)
```

Open a trace with `mise exec -- playwright show-trace <path>/trace.zip`, or the report with `mise exec -- playwright show-report <evidence>/report`.

What counts as proof:

- Drive the real user path: type in the field, click the tile's label, press Calculate. Don't set React state, call `src/lib` from the journey, or open Storybook and call that the app.
- Capture the action and the state it led to: a `proof()` after each meaningful step, not just the last screen. The trace and video show the action itself.
- Check what else the action changed, not just what you came to see. Here that means the tax code, the summary line next to Advanced settings, the breakdown rows and the live-region message. The app sends nothing over the network and stores nothing. The `take-home` journey proves that: after the first load it allows only static files from `/_next/static/`, and it finds cookies, `localStorage` and `sessionStorage` empty. If a change adds a request or storage, prove that side effect directly in its journey.
- Nothing is mocked. The page has no external calls to mock.
- A journey that fails is evidence too. Keep the folder and read the trace before changing anything.

For a PR, upload the PNGs with `gh pr create --attach '.verify/evidence/<run>/tests/<test>/03-results.png#Results after'` (repeat `--attach` for each file). Reference each one in the body by the same relative path, like `![Results after](./.verify/evidence/<run>/tests/<test>/03-results.png)`, and gh swaps in the uploaded URL.

### Before and after

```sh
.claude/skills/verify-calculate-tax/scripts/verify launch                                     # after: this checkout
.claude/skills/verify-calculate-tax/scripts/verify launch --name before --ref origin/master   # before: the base branch
.claude/skills/verify-calculate-tax/scripts/verify drive take-home --name before --label before
.claude/skills/verify-calculate-tax/scripts/verify drive take-home --label after
.claude/skills/verify-calculate-tax/scripts/verify stop --all
```

The two runs' `tests/` folders have the same file names, so `before/.../03-results.png` and `after/.../03-results.png` line up. A journey that asserts new behaviour fails on `before`. Its evidence up to that point is still the before picture.

## Cleanup

`verify stop [--name N | --all]` (default `main`):

- Stops only the pid that launch recorded, and only if its command line still ends with the exact `serve <root>/out` arguments launch used. It never kills by name. A pid that's gone or now belongs to something else is left alone.
- Removes the worktree that `--ref` created, and the instance's state in `.verify/servers/<name>/`.
- Keeps `.verify/evidence/` and `.verify/journeys/`. Delete old evidence folders yourself when you no longer need them.

`verify status` lists instances (running, gone, or a launch that didn't finish) and the latest evidence folders. Run `verify stop --all` before you finish, and after any failed attempt, so no server or worktree is left behind.

## Gotchas

- `mise run test:e2e` and `mise run build` rewrite `out/` underneath a running instance. Doctor reports `build ✗`. Relaunch after them.
- `--ref` builds can be refused by Next itself. `next build` at Next 16.4.2 (for example `--ref 59efd1b`, the commit before the 16.4.6 upgrade) stops with `SecurityFatalError` and an upgrade notice, every time. Launch then fails with `Next.js refused to build <ref>`. Tell the user about the advisory (it's in the instance's `build.log`), run the `verify stop --name <name>` it prints, and pick a base that has the patched Next. Don't try to get around the check.
- `phone-safari` needs WebKit and `firefox` needs Firefox. Install them with `mise exec -- playwright install webkit firefox`. Doctor checks only Chromium.
- There's no state to restore between journeys and nothing to seed. A reload resets everything, including Advanced settings.
- Below 1200px only one pane shows. Assert on a Results element after `showResults(page)`, or the locator is hidden. `layout-tabs` skips its desktop test on phones and its tabs test on desktop. Its "2 skipped" is expected.
- The phone label of the settings button is `Settings`, and tablets and up say `Advanced settings`. Use `/settings/i` or `openSettings(page)`.
- The option tiles and period radios are visually hidden inputs. Click the label (the helpers do), not the input.
- Videos are scaled to fit 800×800. For a sharp recording at a set size, add `test.use({ video: { mode: "on", size: { width: 1440, height: 960 } } })` to the journey.
- `.verify/` sits in `.gitignore`, `config/.prettierignore` and the ESLint ignores, so evidence and one-off journeys never reach a commit or a lint run.

# Tax codes

The Tax code box shows the code the user's options add up to, and a help button explains the codes. M is a main job. ME adds the independent earner tax credit, for incomes from $24,000 to $70,000. SB, S, SH, ST and SA are second jobs, picked in Advanced settings. SL on the end means a student loan. A second job never gets the tax credit.

## Sub-features

- `codes-main` shows M, M SL, ME and ME SL as the tiles and income change.
- `codes-secondary` shows the secondary code from settings, with SL when there's a loan, and turns the tax credit off.
- `codes-help` opens a popover that explains the codes and closes again.

## How to get to it (user POV)

- Read the `Tax code` box next to Income on Details.
- Choose the `?` button in that box (`What does my tax code mean?`).
- For a second job, turn on `Secondary income` and choose a code in `Advanced settings`, under `Secondary tax code`.

## Driving it with verify drive

Preconditions:

- `verify doctor` prints only ✓ lines for the instance.
- The page is fresh from `page.goto("/")`, so the code reads `M` and the secondary code is S.
- Run it with `verify drive tax-codes` (projects `desktop,phone`).

- **Main job codes.** Type 50000 and turn on Student loan, then Tax credits. `await setIncome(page, "50000")`, `await setTile(page, "Student loan", true)` and `await setTile(page, "Tax credits", true)`. `getByTestId("tax-code")` reads `M`, then `M SL`, then `ME SL`.
- **Tax credit paid.** Open Results. `await showResults(page)`. The `tax-credit` row reads `+$520.00`.
- **Second job.** Turn on Secondary income. `await setTile(page, "Secondary income", true)`. The code reads `S SL`.
- **Pick a secondary code.** Open settings and choose SH. `await openSettings(page)`, `getByRole("combobox", { name: "Secondary tax code" }).selectOption("SH")` and `await closeSettings(page)`. The code reads `SH SL`.
- **Second-job results.** Open Results. The `tax` row reads `−$15,000.00` (30%), the `tax-credit` row says `Not for a second job` and reads `$0.00`.
- **Help.** Choose the help button. `getByRole("button", { name: "What does my tax code mean?" }).click()`. The heading `Your tax code` appears. Choose `Got it` and it goes away.
- **Proof.** Each test folder has `01-me-sl.png` to `05-help-closed.png` with their `.aria.yml` files and `steps.jsonl`.

## Gotchas

- ME needs income from $24,000 up to, but not including, $70,000. At exactly $70,000 the credit has run out and the code goes back to M. `tests/e2e/calculator.spec.ts` has the edge cases.
- The secondary code only shows while Secondary income is on. Changing it in settings does nothing visible until then.
- The help is a native popover. Escape and clicking outside close it too, and `getByRole("heading", { name: "Your tax code" })` is hidden while it's closed.
- `Tax code` is an `<output>` named by its label, not a textbox. Use `getByTestId("tax-code")`.

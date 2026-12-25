# Tax codes

The Tax code box shows the code the user's options add up to, and a help button explains the codes. M is a main job. ME adds the independent earner tax credit, for incomes from $24,000 to $70,000. SB, S, SH, ST and SA are second jobs, picked in Advanced settings. SL on the end means a student loan. A second job never gets the tax credit.

## Sub-features

- `codes-main` shows M, M SL, ME and ME SL as the tiles and income change.
- `codes-secondary` works out a second job's code from the pay from both jobs, with SL when there's a loan, and turns the tax credit off.
- `codes-year-end` says whether the second job's code takes about the right tax, or how much may come back at year end.
- `codes-help` opens a popover that explains the codes and closes again.

## How to get to it (user POV)

- Read the `Tax code` box next to Income on Details.
- Choose the `?` button in that box (`What does my tax code mean?`).
- For a second job, turn on `This is a second job` and fill in `Main job pays about`.

## Driving it with verify drive

Preconditions:

- `verify doctor` prints only ✓ lines for the instance.
- The page is fresh from `page.goto("/")`, so the code reads `M`.
- Run it with `verify drive tax-codes` (projects `desktop,phone`).

- **Main job codes.** Type 50000 and turn on Student loan, then Tax credits. `await setIncome(page, "50000")`, `await setTile(page, "Student loan", true)` and `await setTile(page, "Tax credits", true)`. `getByTestId("tax-code")` reads `M`, then `M SL`, then `ME SL`.
- **Tax credit paid.** Open Results. `await showResults(page)`. The `tax-credit` row reads `+$520.00`.
- **Second job.** Turn on This is a second job. `await setTile(page, "This is a second job", true)`. With no main job pay, the $50,000 total is in the 17.5% band, so the code reads `S SL`.
- **Main job's pay.** Type 20000. `await setMainJobPay(page, "20000")`. The $70,000 total is in the 30% band, so the code reads `SH SL`.
- **Second-job results.** Open Results. The `tax` row reads `−$15,000.00` (30%), the `tax-credit` row says `Not for a second job` and reads `$0.00`.
- **Year end.** Below the breakdown, `getByTestId("year-end")` reads `You may get about $4,188 back`: with $20,000 from the main job, $33,500 of the $50,000 is in the 17.5% band, but SH takes 30% of all of it. Its `tailored tax code` link goes to Inland Revenue's tailored tax options page. Its last line says it counts income tax only, not tax credits, and assumes the main job's code is M. Under $1 back, the title is `About right at the end of the tax year`. It then says `Some of this job’s pay is in a lower band, but the difference is under $1`, or `All` of the pay is in the code's band when the refund rounds to $0.
- **Help.** Choose the help button. `getByRole("button", { name: "What does my tax code mean?" }).click()`. The heading `Your tax code` appears. Choose `Got it` and it goes away.
- **Proof.** Each test folder has `01-me-sl.png` to `05-help-closed.png` with their `.aria.yml` files and `steps.jsonl`.

## Gotchas

- ME needs income from $24,000 up to, but not including, $70,000. At exactly $70,000 the credit has run out and the code goes back to M. `tests/e2e/calculator.spec.ts` has the edge cases.
- The main job's pay only picks the code. The results show the second job's pay alone, and `Main job pays about` only appears while This is a second job is on.
- The help is a native popover. Escape and clicking outside close it too, and `getByRole("heading", { name: "Your tax code" })` is hidden while it's closed.
- `Tax code` is an `<output>` named by its label, not a textbox. Use `getByTestId("tax-code")`.

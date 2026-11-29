# Advanced settings

A dialog where the user changes the KiwiSaver contribution rate, the hours they work a week, and the secondary tax code for a second job. Hours outside 1 to 168 show an error and fall back to 40 until fixed. Changes apply straight away and stay when the dialog closes, however it's closed. A summary next to the button shows the current KiwiSaver rate (when KiwiSaver is on), the secondary code (when Secondary income is on) and the hours.

## Sub-features

- `settings-open` opens a modal dialog showing the current values: KiwiSaver 3.5% (default), 40 hours, code S.
- `settings-hours` rejects hours outside 1 to 168 with a message, and accepts them again once fixed.
- `settings-kiwisaver` changes the KiwiSaver rate in the summary and the breakdown.
- `settings-close` closes with `Done`, `Close` or Escape, and keeps the changes every time.

## How to get to it (user POV)

- On Details, choose `Advanced settings`. On phones the button reads `Settings`.
- The summary next to the button, such as `KiwiSaver 3.5% · 40 hours a week`, shows the current settings without opening it.

## Driving it with verify drive

Preconditions:

- `verify doctor` prints only ✓ lines for the instance.
- The page is fresh from `page.goto("/")`.
- Run it with `verify drive advanced-settings` (projects `desktop,phone`).

- **Set up.** Type 70000 and turn on KiwiSaver. `await setIncome(page, "70000")` and `await setTile(page, "KiwiSaver", true)`. The summary reads `KiwiSaver 3.5% · 40 hours a week`.
- **Open.** Choose the settings button. `await openSettings(page)`. The dialog `Advanced settings` is open, `KiwiSaver contribution` has the value `0.035`, `Hours a week` has `40`, and `Secondary tax code` has `S`.
- **Bad hours.** Enter 0 hours. `getByRole("spinbutton", { name: "Hours a week" }).fill("0")`. The field has `aria-invalid="true"` and the text `Enter between 1 and 168 hours. Until then it uses 40.` appears.
- **Fix the hours.** Enter 38. `.fill("38")`. `aria-invalid` is `false` and the message goes away.
- **Change KiwiSaver.** Choose 6%. `getByRole("combobox", { name: "KiwiSaver contribution" }).selectOption("0.06")`.
- **Done.** `await closeSettings(page)`. The dialog closes and the summary reads `KiwiSaver 6% · 38 hours a week`. On Results, the `kiwisaver` row reads `−$4,200.00`.
- **Escape keeps changes.** On a fresh page, open settings, choose 4% and press Escape. `selectOption("0.04")` and `page.keyboard.press("Escape")`. The dialog closes. Turning on KiwiSaver shows `KiwiSaver 4%` in the summary.
- **Close button.** Open settings again, change the hours and choose `Close`. `hours.fill("37.5")` and `getByRole("button", { name: "Close" }).click()`. The dialog closes and the summary reads `KiwiSaver 4% · 37.5 hours a week`.
- **Proof.** Each test folder has `01-open-defaults.png` to `06-closed-kept.png` with their `.aria.yml` files and `steps.jsonl`.

## Gotchas

- The button's name is `Advanced settings` from 640px up and `Settings` below. `openSettings(page)` matches both with `/settings/i`.
- `Done` still closes the dialog while the hours are invalid. The sums use 40 hours until the field is fixed, and the summary shows `40 hours a week`.
- The summary only lists KiwiSaver when the KiwiSaver tile is on, and the code only when Secondary income is on. The hours are always there.
- Settings reset on reload, like everything else. A journey that reloads must set them again.
- The option values are decimals (`0.06`), but their labels are percentages (`6%`, and `3.5% (default)`).

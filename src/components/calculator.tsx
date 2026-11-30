"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import type { KeyboardEvent } from "react";
import { a11y } from "@/styles/shared";
import { sx } from "@/styles/sx";
import {
  breakpoints,
  colors,
  fonts,
  fontSizes,
  lineHeights,
  radii,
  shadows,
  space,
  strokes,
} from "@/styles/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

import type { Inputs, Period, TaxYear } from "@/lib/tax";
import {
  companion,
  formatAmountInput,
  formatMoney,
  HOURS_PER_WEEK,
  parseAmount,
  parseHours,
  PER_PERIOD,
  PERIOD_OPTIONS,
  settingsSummary,
} from "@/lib/format";
import { calculate, perPeriod, taxCode, taxYearOn } from "@/lib/tax";

import type { IconName } from "./icons";
import { Button } from "./button";
import { IncomeField, TaxCodeField } from "./field";
import { Icon } from "./icons";
import { OptionTile } from "./option-tile";
import { Results } from "./results";
import { SegmentedControl } from "./segmented-control";
import { SettingsDialog } from "./settings-dialog";

// Three layouts:
// phone (under 640px): full-bleed white, Details and Results as tabs
// tablet (640 to 1199px): a centred card on the 2020 background art, still with tabs
// desktop (1200px and up): the card splits into Details and Results side by side
// Desktop starts at 1200px because below that the Details pane is too narrow for four tiles.
const styles = stylex.create({
  page: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: { default: space.s24, [breakpoints.desktop]: space.s32 },
    minHeight: "100vh",
    paddingTop: { default: space.s16, [breakpoints.tabletUp]: space.s40 },
    paddingInline: {
      default: space.s24,
      [breakpoints.desktopNarrow]: space.s40,
      [breakpoints.desktopWide]: 80,
    },
    paddingBottom: 0,
    // From tablet up, the card sits on the 2020 background art
    backgroundColor: { default: null, [breakpoints.tabletUp]: colors.bgPage },
    backgroundImage: {
      default: null,
      [breakpoints.tabletUp]: 'url("/background.webp")',
    },
    backgroundPosition: "50% -260px",
    backgroundSize: "max(1440px, 100%) auto",
    backgroundRepeat: "no-repeat",
  },
  top: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.s16,
    width: "100%",
    maxWidth: { default: 1280, [breakpoints.tablet]: 640 },
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: { default: space.s8, [breakpoints.tabletUp]: space.s12 },
    fontSize: {
      default: fontSizes.small,
      [breakpoints.tabletUp]: fontSizes.body,
    },
    lineHeight: {
      default: lineHeights.small,
      [breakpoints.tabletUp]: lineHeights.body,
    },
    fontWeight: 700,
  },
  mark: {
    display: "grid",
    alignItems: "center",
    justifyItems: "center",
    width: { default: 28, [breakpoints.tabletUp]: 40 },
    height: { default: 28, [breakpoints.tabletUp]: 40 },
    borderRadius: { default: radii.sm, [breakpoints.tabletUp]: radii.md },
    backgroundColor: colors.accentFill,
    color: colors.iconOnAccent,
  },
  markIcon: {
    width: { default: 20, [breakpoints.tabletUp]: 24 },
    height: { default: 20, [breakpoints.tabletUp]: 24 },
  },
  // White with a hairline border: accent text on the lilac tint was 4.4:1, under AA
  chip: {
    paddingBlock: space.s4,
    paddingInline: space.s12,
    borderWidth: strokes.thin,
    borderStyle: "solid",
    borderColor: colors.borderSubtle,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceCard,
    fontSize: fontSizes.small,
    lineHeight: lineHeights.small,
    fontWeight: 700,
    color: colors.textAccent,
    whiteSpace: "nowrap",
  },
  chipLong: {
    display: { default: "none", [breakpoints.tabletUp]: "inline" },
  },
  card: {
    display: "grid",
    gridTemplateColumns: {
      default: null,
      [breakpoints.desktop]: "minmax(0, 11fr) minmax(0, 9fr)",
    },
    width: "100%",
    maxWidth: { default: 1280, [breakpoints.tablet]: 640 },
    borderRadius: { default: null, [breakpoints.tabletUp]: radii.xxl },
    backgroundColor: colors.surfaceCard,
    boxShadow: { default: null, [breakpoints.tabletUp]: shadows.card },
    overflow: { default: null, [breakpoints.tabletUp]: "clip" },
  },
  pane: {
    display: "flex",
    flexDirection: "column",
    gap: space.s24,
    minWidth: 0,
    paddingTop: {
      default: 0,
      [breakpoints.tablet]: space.s40,
      [breakpoints.desktop]: space.s48,
    },
    paddingInline: {
      default: 0,
      [breakpoints.tablet]: space.s40,
      [breakpoints.desktop]: space.s48,
    },
    paddingBottom: { default: 0, [breakpoints.desktop]: space.s48 },
  },
  // Below desktop only the selected tab's pane shows; on desktop both do
  paneHidden: {
    display: { default: "none", [breakpoints.desktop]: "flex" },
  },
  details: {
    gap: { default: space.s24, [breakpoints.desktop]: space.s32 },
  },
  results: {
    backgroundColor: {
      default: null,
      [breakpoints.desktop]: colors.surfaceSubtle,
    },
  },
  heading: {
    display: "grid",
    gap: space.s4,
  },
  title: {
    fontFamily: fonts.heavy,
    fontSize: { default: 36, [breakpoints.desktop]: fontSizes.display },
    lineHeight: { default: "44px", [breakpoints.desktop]: lineHeights.display },
    fontWeight: 800,
    letterSpacing: { default: "-0.005em", [breakpoints.desktop]: "-0.01em" },
  },
  subtitle: {
    fontSize: { default: null, [breakpoints.desktop]: 18 },
    lineHeight: { default: null, [breakpoints.desktop]: "26px" },
    color: colors.textSecondary,
  },
  fields: {
    display: "flex",
    gap: space.s12,
  },
  options: {
    minWidth: 0,
    margin: 0,
    padding: 0,
    borderWidth: 0,
  },
  optionsHeading: {
    float: "left",
    width: "100%",
    marginBottom: space.s12,
    padding: 0,
    fontSize: fontSizes.title,
    lineHeight: lineHeights.title,
    fontWeight: 700,
  },
  tiles: {
    clear: "both",
    display: "grid",
    gridTemplateColumns: {
      default: "repeat(2, minmax(0, 1fr))",
      [breakpoints.tilesInOneRow]: "repeat(4, minmax(0, 1fr))",
    },
    // A two-line label can make a tile taller than square; every row matches it
    gridAutoRows: "1fr",
    gap: space.s12,
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    rowGap: space.s12,
    columnGap: space.s16,
  },
  // Results are always in view on desktop, so Calculate isn't needed there
  calculate: {
    display: { default: "inline-flex", [breakpoints.desktop]: "none" },
    flexGrow: { default: 1, [breakpoints.tabletUp]: 0 },
    flexShrink: 1,
    flexBasis: { default: 160, [breakpoints.tabletUp]: "auto" },
  },
  longLabel: {
    display: { default: "none", [breakpoints.tabletUp]: "inline" },
  },
  shortLabel: {
    display: { default: null, [breakpoints.tabletUp]: "none" },
  },
  summary: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: { default: "100%", [breakpoints.tabletUp]: 200 },
    fontSize: fontSizes.small,
    lineHeight: lineHeights.small,
    color: colors.textSecondary,
  },
  tabs: {
    position: "sticky",
    bottom: 0,
    display: { default: "flex", [breakpoints.desktop]: "none" },
    justifyContent: "center",
    gap: space.s16,
    marginTop: { default: space.s24, [breakpoints.tabletUp]: space.s32 },
    // Edge to edge on phones, out over the page's side padding, so its top edge spans the screen
    marginInline: {
      default: null,
      [breakpoints.phone]: `calc(-1 * ${space.s24})`,
    },
    paddingTop: space.s12,
    paddingInline: 0,
    paddingBottom: {
      default: `calc(${space.s12} + env(safe-area-inset-bottom))`,
      [breakpoints.tabletUp]: `calc(${space.s16} + env(safe-area-inset-bottom))`,
    },
    backgroundColor: colors.surfaceCard,
    transitionProperty: "box-shadow",
    transitionDuration: { default: "120ms", [breakpoints.reducedMotion]: "0s" },
  },
  // While content scrolls under the stuck bar, a hairline and a soft shadow mark its edge
  tabsStuck: {
    boxShadow: `0 calc(-1 * ${strokes.thin}) 0 ${colors.borderSubtle}, ${shadows.docked}`,
  },
  tab: {
    width: 120,
    minHeight: 44,
    paddingTop: 0,
    paddingInline: 0,
    paddingBottom: space.s8,
    borderWidth: 0,
    borderBottomWidth: 3,
    borderBottomStyle: "solid",
    borderBottomColor: colors.borderSubtle,
    backgroundColor: "transparent",
    fontSize: fontSizes.small,
    lineHeight: lineHeights.small,
    fontWeight: 700,
    color: colors.textSecondary,
    cursor: "pointer",
  },
  tabSelected: {
    borderBottomColor: colors.accentFill,
    color: colors.textPrimary,
  },
  footer: {
    paddingBottom: space.s24,
    fontSize: fontSizes.small,
    lineHeight: lineHeights.small,
    color: colors.textSecondary,
    textAlign: "center",
  },
  footerLink: {
    fontWeight: 700,
    color: colors.textAccent,
    textDecorationLine: "underline",
    textDecorationThickness: { default: "auto", ":hover": "2px" },
    textUnderlineOffset: "2px",
  },
});

type OptionKey = "kiwiSaver" | "secondary" | "studentLoan" | "taxCredits";

const TABS = ["details", "results"] as const;
type Tab = (typeof TABS)[number];
const TAB_LABEL: Record<Tab, string> = {
  details: "Details",
  results: "Results",
};

// Long enough to outlast a pause between keys, so a typed amount is read once
const ANNOUNCE_DELAY_MS = 500;

const OPTIONS: { key: OptionKey; label: string; icon: IconName }[] = [
  { key: "kiwiSaver", label: "KiwiSaver", icon: "wallet" },
  { key: "secondary", label: "This is a second job", icon: "travel-case" },
  { key: "studentLoan", label: "Student loan", icon: "education" },
  { key: "taxCredits", label: "Tax credits", icon: "currency-dollar" },
];

/**
 * Where a key moves along the tabs, wrapping round at either end.
 * @param key - The key pressed
 * @param current - The selected tab's index
 * @returns The index of the tab to select, or null for any other key
 */
function tabFor(key: string, current: number) {
  switch (key) {
    case "ArrowLeft": {
      return (current - 1 + TABS.length) % TABS.length;
    }
    case "ArrowRight": {
      return (current + 1) % TABS.length;
    }
    case "Home": {
      return 0;
    }
    case "End": {
      return TABS.length - 1;
    }
    default: {
      return null;
    }
  }
}

// A tab left open over 1 April picks up the new year when it's shown again
function subscribeToVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function useTaxYearToday(builtOn: string) {
  return useSyncExternalStore(
    subscribeToVisibility,
    () => taxYearOn(new Date()),
    () => taxYearOn(new Date(builtOn))
  );
}

export function CalculatorToday({
  year,
  builtOn,
}: {
  year: number;
  builtOn: string;
}) {
  const taxYear = useTaxYearToday(builtOn);
  return <Calculator year={year} taxYear={taxYear} />;
}

// `year` comes from the page at build time, so the footer stays current without a client clock
export default function Calculator({
  year,
  taxYear,
}: {
  year: number;
  taxYear: TaxYear;
}) {
  const [incomeText, setIncomeText] = useState("");
  const [period, setPeriod] = useState<Period>("year");
  const [shownChoice, setShownChoice] = useState<Period | null>(null);
  const [options, setOptions] = useState<Record<OptionKey, boolean>>({
    kiwiSaver: false,
    secondary: false,
    studentLoan: false,
    taxCredits: false,
  });
  const [kiwiSaverChoice, setKiwiSaverChoice] = useState<number | null>(null);
  const [hoursText, setHoursText] = useState(String(HOURS_PER_WEEK.fallback));
  const [mainJobText, setMainJobText] = useState("");
  const [tab, setTab] = useState<Tab>("details");
  const [tabsStuck, setTabsStuck] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const tabId = (t: Tab) => `${id}tab-${t}`;
  const panelId = (t: Tab) => `${id}panel-${t}`;

  // Until the hours are valid, the sums use a 40-hour week (the dialog says so)
  const hoursPerWeek = parseHours(hoursText) ?? HOURS_PER_WEEK.fallback;
  const income = parseAmount(incomeText);
  // Until someone picks a rate, it follows the tax year's default
  const kiwiSaverRate = kiwiSaverChoice ?? taxYear.kiwiSaver.defaultRate;
  const inputs: Inputs = {
    taxYear,
    income,
    period,
    hoursPerWeek,
    kiwiSaverRate,
    mainJobIncome: parseAmount(mainJobText),
    ...options,
  };
  const annual = calculate(inputs);
  const shown = shownChoice ?? period;
  const breakdown = perPeriod(annual, shown, hoursPerWeek);
  const code = taxCode(inputs, annual.gross);
  const hasIncome = annual.gross > 0;
  const takeHomeText = hasIncome
    ? `Take-home pay ${formatMoney(breakdown.takeHome)} ${PER_PERIOD[shown]}`
    : "";

  // Announced to screen readers once typing settles, rather than on every key
  useEffect(() => {
    const timer = setTimeout(
      () => setAnnouncement(takeHomeText),
      ANNOUNCE_DELAY_MS
    );
    return () => clearTimeout(timer);
  }, [takeHomeText]);

  // The tab bar sticks to the bottom of a screen too short for the pane. With the
  // viewport's bottom edge pulled up 1px, a stuck bar never fits inside it, while a
  // bar resting below the content always does. `root: document` measures against
  // this page's own viewport, which is also right inside an iframe like Storybook's.
  useEffect(() => {
    const tabs = tabsRef.current;
    if (!tabs) return;
    const observer = new IntersectionObserver(
      ([entry]) => setTabsStuck((entry?.intersectionRatio ?? 1) < 1),
      { root: document, rootMargin: "0px 0px -1px", threshold: 1 }
    );
    observer.observe(tabs);
    return () => observer.disconnect();
  }, []);

  function showResults() {
    setTab("results");
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0 });
      resultsHeadingRef.current?.focus();
    });
  }

  // Arrow keys, Home and End move between the tabs, as screen reader users expect
  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const next = tabFor(event.key, TABS.indexOf(tab));
    if (next === null) return;
    event.preventDefault();
    const nextTab = TABS[next] ?? tab;
    setTab(nextTab);
    document.getElementById(tabId(nextTab))?.focus();
  }

  function formatAmountOnBlur(text: string, set: (text: string) => void) {
    if (text === "") return;
    const n = parseAmount(text);
    set(n > 0 ? formatAmountInput(n) : "");
  }

  return (
    <div {...stylex.props(styles.page)}>
      <header {...stylex.props(styles.top)}>
        <span {...stylex.props(styles.brand)}>
          <span {...stylex.props(styles.mark)} aria-hidden="true">
            <Icon name="calculator" xstyle={styles.markIcon} />
          </span>
          Calculate Tax
        </span>
        <span {...stylex.props(styles.chip)}>
          {taxYear.name}
          <span {...stylex.props(styles.chipLong)}> tax year</span>
        </span>
      </header>

      <main {...stylex.props(styles.card)}>
        <section
          id={panelId("details")}
          {...stylex.props(
            styles.pane,
            styles.details,
            tab !== "details" && styles.paneHidden
          )}
          role="tabpanel"
          aria-labelledby={tabId("details")}
        >
          <div {...stylex.props(styles.heading)}>
            <h1 {...stylex.props(styles.title)}>Tax Calculator</h1>
            <p {...stylex.props(styles.subtitle)}>Enter your details</p>
          </div>
          <div {...stylex.props(styles.fields)}>
            <IncomeField
              label="Income"
              value={incomeText}
              onChange={setIncomeText}
              onBlur={() => formatAmountOnBlur(incomeText, setIncomeText)}
            />
            <TaxCodeField code={code} taxYear={taxYear} />
          </div>
          <SegmentedControl
            legend="Income is per"
            name="income-period"
            options={PERIOD_OPTIONS}
            value={period}
            onChange={setPeriod}
          />
          <fieldset {...stylex.props(styles.options)}>
            <legend {...stylex.props(styles.optionsHeading)}>
              Select all that apply
            </legend>
            <div {...stylex.props(styles.tiles)}>
              {OPTIONS.map((o) => (
                <OptionTile
                  key={o.key}
                  label={o.label}
                  icon={o.icon}
                  checked={options[o.key]}
                  onChange={(checked) =>
                    setOptions((prev) => ({ ...prev, [o.key]: checked }))
                  }
                />
              ))}
            </div>
          </fieldset>
          {options.secondary && (
            <div {...stylex.props(styles.fields)}>
              <IncomeField
                label="Main job pays about"
                suffix="a year"
                hint="Only picks your tax code. It isn't added to your take-home pay."
                value={mainJobText}
                onChange={setMainJobText}
                onBlur={() => formatAmountOnBlur(mainJobText, setMainJobText)}
              />
            </div>
          )}
          <div {...stylex.props(styles.actions)}>
            <Button
              icon="calculator"
              xstyle={styles.calculate}
              onClick={showResults}
            >
              Calculate
            </Button>
            <Button
              variant="secondary"
              icon="cog"
              onClick={() => dialogRef.current?.showModal()}
            >
              <span {...stylex.props(styles.longLabel)}>Advanced settings</span>
              <span {...stylex.props(styles.shortLabel)}>Settings</span>
            </Button>
            <span {...stylex.props(styles.summary)}>
              {settingsSummary(inputs)}
            </span>
          </div>
        </section>

        <section
          id={panelId("results")}
          {...stylex.props(
            styles.pane,
            styles.results,
            tab !== "results" && styles.paneHidden
          )}
          role="tabpanel"
          aria-labelledby={tabId("results")}
        >
          <Results
            breakdown={breakdown}
            inputs={inputs}
            shown={shown}
            onShownChange={setShownChoice}
            annualGross={annual.gross}
            companion={companion(annual, shown, hoursPerWeek)}
            headingRef={resultsHeadingRef}
          />
        </section>

        <div
          ref={tabsRef}
          {...stylex.props(styles.tabs, tabsStuck && styles.tabsStuck)}
          role="tablist"
          aria-label="Calculator"
        >
          {TABS.map((t) => (
            <button
              key={t}
              id={tabId(t)}
              type="button"
              role="tab"
              tabIndex={tab === t ? 0 : -1}
              aria-selected={tab === t}
              aria-controls={panelId(t)}
              {...stylex.props(styles.tab, tab === t && styles.tabSelected)}
              onClick={() => (t === "results" ? showResults() : setTab(t))}
              onKeyDown={onTabKeyDown}
            >
              {TAB_LABEL[t]}
            </button>
          ))}
        </div>
      </main>

      <footer {...stylex.props(styles.footer)}>
        © {year} Designed and built by{" "}
        <a {...stylex.props(styles.footerLink)} href="https://joshuabooth.nz">
          Joshua Booth
        </a>
      </footer>

      <p {...sx("visually-hidden", a11y.visuallyHidden)} aria-live="polite">
        {announcement}
      </p>

      <SettingsDialog
        dialogRef={dialogRef}
        taxYear={taxYear}
        kiwiSaverRate={kiwiSaverRate}
        onKiwiSaverRateChange={setKiwiSaverChoice}
        hoursText={hoursText}
        onHoursChange={setHoursText}
      />
    </div>
  );
}

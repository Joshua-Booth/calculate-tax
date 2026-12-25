// Checks a PR title. A title is one line, so the body and footer rules are off.
import type { UserConfig } from "@commitlint/types";

import { RuleConfigSeverity } from "@commitlint/types";

import baseConfig from "./commitlint.config";

const OFF = RuleConfigSeverity.Disabled;

const config: UserConfig = {
  ...baseConfig,

  rules: {
    ...baseConfig.rules,

    "body-max-line-length": [OFF],
    "body-leading-blank": [OFF],
    "footer-max-line-length": [OFF],
    "footer-leading-blank": [OFF],

    // A title can use ! without a body, because the PR description explains the change
    "function-rules/body-case": [OFF],

    // The two JB-XXX ticket checks are for the body and footer
    "function-rules/header-case": [OFF],
    "function-rules/header-full-stop": [OFF],
  },
};

export default config;

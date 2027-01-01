import { defineConfig } from "vite-plus";

const FLOW_CARDS = ["power-flow-card-plus", "energy-flow-card-plus"];

/** The cards whose users write an option of each config type. */
const CARDS_BY_CONFIG_TYPE = {
  mainConfigOptions: FLOW_CARDS,
  EnergyFlowCardPlusConfig: ["energy-flow-card-plus"],
  CardButton: FLOW_CARDS,
  Battery: FLOW_CARDS,
  Grid: FLOW_CARDS,
  Solar: FLOW_CARDS,
  Home: FLOW_CARDS,
  FossilFuelPercentage: FLOW_CARDS,
  Auxiliary: FLOW_CARDS,
  ConfigEntities: FLOW_CARDS,
  BaseConfigEntity: FLOW_CARDS,
  GridPowerOutage: FLOW_CARDS,
  IndividualDeviceType: FLOW_CARDS,
  SecondaryInfoType: FLOW_CARDS,
  SummableSecondaryInfoType: FLOW_CARDS,
  CardOptions: ["home-flow-card"],
  HouseBattery: ["home-flow-card"],
  HouseCar: ["home-flow-card"],
  HouseGenerator: ["home-flow-card"],
  HouseHeatPump: ["home-flow-card"],
  HomeFlowEnergyEntities: ["home-flow-card"],
  HomeFlowNodes: ["home-flow-card"],
  EnergyBreakdownCardConfig: ["energy-breakdown-card"],
  EnergyBreakdownEntityConfig: ["energy-breakdown-card"],
  EnergyGaugeBundleCardConfig: ["energy-gauge-bundle-card"],
  EnergyPeriodSelectorPlusConfig: ["energy-period-selector-plus"],
  SortableListCardConfig: ["sortable-list-card"],
  SortableListItemConfig: ["sortable-list-card"],
  SortableListSaveAction: ["sortable-list-card"],
};

export default defineConfig({
  lint: {
    plugins: ["oxc", "typescript", "unicorn", "import", "promise", "vitest"],
    jsPlugins: [
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
      "./packages/tooling/lint-rules/plugin.js",
    ],
    categories: {
      correctness: "error",
      suspicious: "error",
      perf: "error",
    },
    env: { builtin: true, browser: true },
    ignorePatterns: [
      ".claude/**",
      "**/dist/**",
      "**/node_modules/**",
      "apps/web/src/routeTree.gen.ts",
    ],
    options: {
      typeAware: true,
      typeCheck: true,
      reportUnusedDisableDirectives: "error",
    },
    rules: {
      // Types
      "typescript/no-explicit-any": "error",
      "typescript/no-non-null-assertion": "error",
      "typescript/ban-ts-comment": "error",
      "typescript/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "typescript/no-unsafe-assignment": "error",
      "typescript/no-unsafe-member-access": "error",
      "typescript/no-unsafe-call": "error",
      "typescript/no-unsafe-return": "error",
      "typescript/no-unsafe-argument": "error",
      "typescript/no-unnecessary-type-assertion": "error",
      "typescript/switch-exhaustiveness-check": "error",
      "typescript/prefer-nullish-coalescing": "error",
      "typescript/restrict-plus-operands": "error",
      "typescript/restrict-template-expressions": "error",
      // Promises
      "typescript/no-floating-promises": "error",
      "typescript/no-misused-promises": "error",
      "typescript/await-thenable": "error",
      // Errors: never swallow
      "no-empty": "error",
      "typescript/only-throw-error": "error",
      "preserve-caught-error": "error",
      // Clarity
      eqeqeq: "error",
      curly: "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
      "no-var": "error",
      "prefer-const": "error",
      "no-unused-vars": "error",
      "no-unused-expressions": "error",
      "no-useless-assignment": "error",
      "import/no-cycle": "error",
      "import/no-duplicates": "error",
      "unicorn/filename-case": ["error", { case: "kebabCase" }],
      "no-underscore-dangle": "off",
      // Repo-specific guards for bugs that already shipped once
      complexity: ["error", { max: 20 }],
      "flixlix/cognitive-complexity": ["error", { max: 15 }],
      "flixlix/no-index-fallback": "error",
      "flixlix/no-identity-arithmetic": "error",
      "flixlix/no-entity-undefined-check": "error",
      "flixlix/no-reactive-mutation": "error",
      "flixlix/no-card-type-sniffing": "error",
      "flixlix/no-camelcase-event-binding": "error",
      "flixlix/no-mwc-elements": "error",
      "flixlix/no-sliced-svg": "error",
      "flixlix/ha-localize-keys": "error",
      "flixlix/no-native-date-input": "error",
      "flixlix/no-paced-key-points": "error",
      // CODING_STANDARDS.md, as far as a linter can check it
      "flixlix/domain-names": "error",
      "flixlix/no-assertion-bypass": "error",
      "flixlix/no-swallowed-error": "error",
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    overrides: [
      {
        files: [
          "**/*.test.ts",
          "**/*.test.js",
          "packages/shared/src/testing/**",
          // A partial `hass` asserted to the full type, for the docs and the tests.
          "packages/shared/src/preview/fake-hass.ts",
        ],
        rules: {
          "typescript/no-non-null-assertion": "off",
          "typescript/no-unsafe-member-access": "off",
          "typescript/no-unsafe-assignment": "off",
          "typescript/no-unsafe-call": "off",
          "typescript/no-unsafe-type-assertion": "off",
          "vitest/require-mock-type-parameters": "off",
          "flixlix/no-tautological-test": "error",
          "flixlix/test-beside-module": "error",
          "vitest/no-disabled-tests": "error",
          "vitest/no-focused-tests": "error",
          // Vitest's expect takes a failure message; scenario tables assert through expectFlowCard.
          "vitest/valid-expect": ["error", { maxArgs: 2 }],
          "vitest/expect-expect": [
            "error",
            { assertFunctionNames: ["expect", "expectFlowCard", "expectDotsOnLines"] },
          ],
        },
      },
      {
        // Shipped in the card bundles, which target older browsers than apps/web.
        files: ["packages/shared/src/**", "packages/flixlix-cards/*/src/**"],
        excludeFiles: ["**/*.test.ts", "packages/shared/src/testing/**"],
        rules: { "flixlix/no-unsupported-runtime-apis": "error" },
      },
      {
        // Card styles reach the browser as written; the docs-only preview targets newer browsers.
        files: ["packages/shared/src/**", "packages/flixlix-cards/*/src/**"],
        excludeFiles: [
          "**/*.test.ts",
          "packages/shared/src/testing/**",
          "packages/shared/src/preview/**",
        ],
        rules: { "flixlix/no-unsupported-css": "error" },
      },
      {
        // Cards watch their width through the shared WidthController, which owns the observer.
        files: ["packages/flixlix-cards/*/src/**"],
        excludeFiles: ["**/*.test.ts"],
        rules: { "flixlix/no-card-resize-observer": "error" },
      },
      {
        files: ["apps/web/**", "packages/ui/**"],
        plugins: ["react", "jsx-a11y"],
        rules: {
          "unicorn/filename-case": "off",
          "react/react-in-jsx-scope": "off",
          // TanStack Router signals a redirect and not-found by throwing these.
          "typescript/only-throw-error": [
            "error",
            {
              allow: [
                {
                  from: "package",
                  package: "@tanstack/router-core",
                  name: ["Redirect", "NotFoundError"],
                },
              ],
            },
          ],
        },
      },
      {
        files: ["**/*.js", "**/*.mjs"],
        rules: {
          "typescript/no-unsafe-member-access": "off",
          "typescript/no-unsafe-assignment": "off",
          "typescript/no-unsafe-call": "off",
          "typescript/no-unsafe-argument": "off",
          "typescript/no-unsafe-return": "off",
        },
      },
      {
        // Cards render; calculations belong in shared/card-state.
        files: ["packages/flixlix-cards/*-flow-card-plus/src/**"],
        excludeFiles: ["**/*.test.ts"],
        rules: {
          "max-lines": ["error", { max: 450, skipBlankLines: true, skipComments: true }],
          "max-lines-per-function": [
            "error",
            { max: 120, skipBlankLines: true, skipComments: true },
          ],
        },
      },
      {
        // A tighter budget for the newest card: state, scene and rendering each in their own file.
        files: ["packages/flixlix-cards/home-flow-card/src/**"],
        excludeFiles: ["**/*.test.ts"],
        rules: {
          "max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
          "max-lines-per-function": [
            "error",
            { max: 60, skipBlankLines: true, skipComments: true },
          ],
          complexity: ["error", { max: 10 }],
          "flixlix/cognitive-complexity": ["error", { max: 10 }],
        },
      },
      {
        // Stands in for HA's date range picker in the docs, where HA's picker does not exist.
        files: ["packages/shared/src/preview/date-range-picker.ts"],
        rules: { "flixlix/no-native-date-input": "off" },
      },
      {
        files: ["packages/shared/src/card-state/**"],
        excludeFiles: ["**/*.test.ts"],
        rules: {
          "flixlix/no-mutation": "error",
          // Pure: the clock, the page and the browser's storage come in as arguments.
          "no-restricted-globals": [
            "error",
            "window",
            "document",
            "navigator",
            "localStorage",
            "sessionStorage",
            "fetch",
          ],
          "no-param-reassign": ["error", { props: true }],
          "max-lines-per-function": [
            "error",
            { max: 80, skipBlankLines: true, skipComments: true },
          ],
        },
      },
      {
        // links people follow to install a card; the rule's own tests hold bad links on purpose
        files: ["**/*"],
        excludeFiles: ["packages/tooling/lint-rules/**"],
        rules: { "flixlix/hacs-link-category": "error" },
      },
      {
        // A new option reaches the README, the docs site and the UI editor in the same change.
        files: ["packages/flixlix-cards/*/src/types.ts", "packages/shared/src/types/*.ts"],
        rules: { "flixlix/documented-options": ["error", CARDS_BY_CONFIG_TYPE] },
      },
      {
        files: ["packages/shared/src/utils/logging.ts"],
        rules: { "no-console": "off" },
      },
    ],
  },
  fmt: {
    semi: true,
    singleQuote: false,
    printWidth: 100,
    tabWidth: 2,
    trailingComma: "es5",
    arrowParens: "always",
    sortPackageJson: false,
    ignorePatterns: [
      ".claude",
      "**/dist",
      "**/node_modules",
      ".pnpm-store",
      "*.log",
      ".output",
      "routeTree.gen.ts",
    ],
  },
});

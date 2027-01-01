import { RuleTester } from "vite-plus/lint/plugins-dev";
import { describe, it } from "vite-plus/test";
import rule from "./test-beside-module.js";

RuleTester.describe = describe;
RuleTester.it = it;

new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } }).run(
  "test-beside-module",
  rule,
  {
    valid: [
      { code: "it();", filename: `${import.meta.dirname}/no-mutation.test.js` },
      { code: "it();", filename: `${import.meta.dirname}/no-mutation.browser.test.ts` },
      { code: "it();", filename: `${import.meta.dirname}/no-mutation.visual.browser.test.ts` },
    ],
    invalid: [
      { code: "it();", filename: `${import.meta.dirname}/removed-rule.test.js`, errors: 1 },
      {
        code: "it();",
        filename: `${import.meta.dirname}/__tests__/no-mutation.test.js`,
        errors: 1,
      },
    ],
  }
);

import { RuleTester } from "vite-plus/lint/plugins-dev";
import { describe, it } from "vite-plus/test";
import rule from "./no-tautological-test.js";

RuleTester.describe = describe;
RuleTester.it = it;

new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } }).run(
  "no-tautological-test",
  rule,
  {
    valid: [
      "expect(total(readings)).toBe(3);",
      "expect(layout(seed)).toEqual(layout(seed));",
      'JSON.parse(readFileSync("languages/en.json", "utf8"));',
    ],
    invalid: [
      { code: 'import styles from "./styles.css?raw";', errors: 1 },
      { code: 'const source = readFileSync("src/styles.ts", "utf8");', errors: 1 },
      { code: "expect(total).toBe(total);", errors: 1 },
      { code: "expect(true).toEqual(true);", errors: 1 },
    ],
  }
);

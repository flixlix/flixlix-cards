import { RuleTester } from "vite-plus/lint/plugins-dev";
import { describe, it } from "vite-plus/test";
import rule from "./no-assertion-bypass.js";

RuleTester.describe = describe;
RuleTester.it = it;

new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } }).run(
  "no-assertion-bypass",
  rule,
  {
    valid: ["const card = element as Card;", "const parsed = JSON.parse(text) as unknown;"],
    invalid: [
      { code: "const card = element as unknown as Card;", errors: 1 },
      { code: "const card = (element as any) as Card;", errors: 1 },
      { code: "setConfig(config as never);", errors: 1 },
    ],
  }
);

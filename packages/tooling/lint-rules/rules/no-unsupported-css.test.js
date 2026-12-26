import { RuleTester } from "vite-plus/lint/plugins-dev";
import { describe, it } from "vite-plus/test";
import rule from "./no-unsupported-css.js";

RuleTester.describe = describe;
RuleTester.it = it;

new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } }).run(
  "no-unsupported-css",
  rule,
  {
    valid: [
      "css`.flows { position: absolute; top: 0; right: 0; bottom: 0; left: 0; }`",
      "css`.tab { clip-path: inset(0 10% 0 0 round 999px); }`",
      "css`:host { --safe-area-inset-top: 0px; --tab-inset: 2px; padding: var(--tab-inset); }`",
      'html`<div style="inset: 0"></div>`',
    ],
    invalid: [
      { code: "css`.flows { position: absolute; inset: 0; }`", errors: 1 },
      { code: "css`.flows {\n  inset: var(--gap);\n}`", errors: 1 },
      { code: "css`.a{inset:0}.b{width: ${w}px; inset: 0}`", errors: 2 },
    ],
  }
);

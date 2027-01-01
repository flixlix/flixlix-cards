import { RuleTester } from "vite-plus/lint/plugins-dev";
import { describe, it } from "vite-plus/test";
import rule from "./documented-options.js";

RuleTester.describe = describe;
RuleTester.it = it;

new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } }).run(
  "documented-options",
  rule,
  {
    valid: [
      { code: "type Config = { title?: string };", options: [{ Config: ["sortable-list-card"] }] },
      { code: "type Other = { undocumented_option: string };", options: [{ Config: [] }] },
      {
        code: "type Config = { /** @deprecated Use `title`. */ undocumented_option: string };",
        options: [{ Config: ["sortable-list-card"] }],
      },
      {
        code: "type Config = { /** @yamlOnly */ multiplier: number };",
        options: [{ Config: ["energy-breakdown-card"] }],
      },
    ],
    invalid: [
      {
        code: "interface Config { nested: { undocumented_option: string } }",
        options: [{ Config: ["sortable-list-card"] }],
        errors: 2,
      },
      {
        code: "type Config = { /** @yamlOnly */ undocumented_option: string };",
        options: [{ Config: ["sortable-list-card"] }],
        errors: [
          {
            message:
              "`undocumented_option` is missing from the README of sortable-list-card, the docs site page of sortable-list-card. Add it there; an old name takes `@deprecated`, an option kept out of the UI editor `@yamlOnly`.",
          },
        ],
      },
    ],
  }
);

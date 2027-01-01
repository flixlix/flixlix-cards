import { RuleTester } from "vite-plus/lint/plugins-dev";
import { describe, it } from "vite-plus/test";
import rule from "./domain-names.js";

RuleTester.describe = describe;
RuleTester.it = it;

new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } }).run("domain-names", rule, {
  valid: [
    "type FlowRate = number;",
    "const findHassEntity = () => entity;",
    "class DropdownItem {}",
    // Home Assistant's own names, and plain values
    "const stateObj = hass.states[id]; const data = form.data;",
    { code: "export const a = 1;", filename: "metadata-icon.ts" },
  ],
  invalid: [
    { code: "class SubscriptionManager {}", errors: 1 },
    { code: "type TemplatesObj = object;", errors: 1 },
    { code: "interface PeriodData {}", errors: 1 },
    { code: "function colorHelper() {}", errors: 1 },
    { code: "const toFormData = () => form;", errors: 1 },
    { code: "export const a = 1;", filename: "flow-helpers.ts", errors: 1 },
  ],
});

import { RuleTester } from "vite-plus/lint/plugins-dev";
import { describe, it } from "vite-plus/test";
import rule from "./no-swallowed-error.js";

RuleTester.describe = describe;
RuleTester.it = it;

new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } }).run(
  "no-swallowed-error",
  rule,
  {
    valid: [
      "try { run(); } catch { return fallback; }",
      "try { run(); } catch (error) { if (!(error instanceof DOMException)) { throw error; } }",
      "load().catch((error) => { console.error(error); show(error); });",
      "load().catch(() => ({}));",
      "load().catch(report);",
    ],
    invalid: [
      { code: "try { run(); } catch { /* about to retry */ }", errors: 1 },
      { code: "try { run(); } catch (error) { console.warn(error); }", errors: 1 },
      { code: "load().catch(() => {});", errors: 1 },
      { code: "load().catch(() => undefined);", errors: 1 },
      { code: "load().catch((error) => console.error(error));", errors: 1 },
    ],
  }
);

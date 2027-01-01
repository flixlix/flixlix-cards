import { existsSync } from "node:fs";
import { defineRule } from "vite-plus/lint/plugins";

const TEST_FILE = /^(.*?)(?:\.visual)?(?:\.browser)?\.test\.[jt]sx?$/;
const MODULE_EXTENSIONS = [".ts", ".tsx", ".js"];

const testBesideModule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Require `<module>.test.ts` to sit next to the module it tests, and disallow `__tests__` directories.",
    },
    messages: {
      directory: "No `__tests__` directories: put the test next to the module it tests.",
      orphan:
        "No module `{{module}}` next to this test. Name a test after the module it tests: `<module>.test.ts`, `<module>.browser.test.ts` or `<module>.visual.browser.test.ts`.",
    },
  },
  create(context) {
    return {
      Program(node) {
        const path = context.filename.replaceAll("\\", "/");
        if (path.includes("/__tests__/")) {
          context.report({ node, messageId: "directory" });
          return;
        }
        const modulePath = TEST_FILE.exec(path)?.[1];
        if (
          modulePath !== undefined &&
          !MODULE_EXTENSIONS.some((extension) => existsSync(modulePath + extension))
        ) {
          context.report({
            node,
            messageId: "orphan",
            data: { module: modulePath.slice(modulePath.lastIndexOf("/") + 1) },
          });
        }
      },
    };
  },
});

export default testBesideModule;

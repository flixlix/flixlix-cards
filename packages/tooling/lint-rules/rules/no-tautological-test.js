import { defineRule } from "vite-plus/lint/plugins";

const READS = new Set(["readFile", "readFileSync"]);
const SOURCE_FILE = /\.(?:[cm]?[jt]sx?|css)$/;
const EQUALITY = new Set(["toBe", "toEqual", "toStrictEqual", "toMatchObject"]);

const nameOf = (callee) =>
  callee.type === "MemberExpression" ? callee.property.name : callee.name;

/** The `x` of `expect(x).matcher(…)`. */
const expectedValue = (callee) => {
  const call = callee.type === "MemberExpression" ? callee.object : undefined;
  return call?.type === "CallExpression" && nameOf(call.callee) === "expect"
    ? call.arguments[0]
    : undefined;
};

const noTautologicalTest = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow tests that read a module's source text or compare a value with itself; they prove nothing about behaviour.",
    },
    messages: {
      source: "This test reads source code as text. Import the module and assert on what it does.",
      same: "Both sides are `{{text}}`, so this cannot fail. Compare with the value you expect.",
    },
  },
  create(context) {
    const text = (node) => context.sourceCode.getText(node);
    return {
      ImportDeclaration(node) {
        if (node.source.value.endsWith("?raw")) {
          context.report({ node, messageId: "source" });
        }
      },
      CallExpression(node) {
        const method = nameOf(node.callee);
        const literals = text(node).matchAll(/["'`]([^"'`]+)["'`]/g);
        if (READS.has(method) && [...literals].some(([, literal]) => SOURCE_FILE.test(literal))) {
          context.report({ node, messageId: "source" });
          return;
        }
        const actual = EQUALITY.has(method) ? expectedValue(node.callee) : undefined;
        const [expected] = node.arguments;
        // Two calls of the same function can differ, which is what a determinism test checks.
        if (actual && expected && !text(actual).includes("(") && text(actual) === text(expected)) {
          context.report({ node, messageId: "same", data: { text: text(actual) } });
        }
      },
    };
  },
});

export default noTautologicalTest;

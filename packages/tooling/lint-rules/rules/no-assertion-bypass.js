import { defineRule } from "vite-plus/lint/plugins";

const ERASED = new Map([
  ["TSUnknownKeyword", "unknown"],
  ["TSAnyKeyword", "any"],
  ["TSNeverKeyword", "never"],
]);

const isAssertion = (node) => node.type === "TSAsExpression" || node.type === "TSTypeAssertion";

const withoutParentheses = (node) =>
  node.type === "ParenthesizedExpression" ? withoutParentheses(node.expression) : node;

const noAssertionBypass = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow `as unknown as T` and `as never`, which assert a type the checker knows is wrong.",
    },
    messages: {
      double:
        "`as {{via}} as …` silences the type checker. Narrow the value with a type guard, or fix the type it comes from.",
      never:
        "`as never` fits everywhere, so it silences the type checker. Give the value its real type.",
    },
  },
  create(context) {
    const check = (node) => {
      if (node.typeAnnotation.type === "TSNeverKeyword") {
        context.report({ node, messageId: "never" });
        return;
      }
      const inner = withoutParentheses(node.expression);
      const via = isAssertion(inner) ? ERASED.get(inner.typeAnnotation.type) : undefined;
      if (via !== undefined && via !== "never") {
        context.report({ node, messageId: "double", data: { via } });
      }
    };
    return { TSAsExpression: check, TSTypeAssertion: check };
  },
});

export default noAssertionBypass;

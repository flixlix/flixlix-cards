import { defineRule } from "vite-plus/lint/plugins";

const isConsoleCall = (node) =>
  node.type === "CallExpression" &&
  node.callee.type === "MemberExpression" &&
  node.callee.object.type === "Identifier" &&
  node.callee.object.name === "console";

const isNothing = (node) =>
  (node.type === "Identifier" && node.name === "undefined") ||
  (node.type === "UnaryExpression" && node.operator === "void") ||
  (node.type === "Literal" && node.value === null);

/** Why these statements lose the error, or undefined when they handle it. */
const lossOf = (statements) => {
  if (statements.length === 0) {
    return "swallowed";
  }
  return statements.every(
    (statement) => statement.type === "ExpressionStatement" && isConsoleCall(statement.expression)
  )
    ? "logged"
    : undefined;
};

const lossOfHandler = (handler) => {
  if (handler.type !== "ArrowFunctionExpression" && handler.type !== "FunctionExpression") {
    return undefined;
  }
  if (handler.body.type === "BlockStatement") {
    return lossOf(handler.body.body);
  }
  if (isNothing(handler.body)) {
    return "swallowed";
  }
  return isConsoleCall(handler.body) ? "logged" : undefined;
};

const noSwallowedError = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow catching an error only to drop it or log it; a comment in an empty `catch` does not handle it.",
    },
    messages: {
      swallowed:
        "This drops the error. Return a fallback, show it to the user, or rethrow every error but the one you expect.",
      logged:
        "This logs the error and carries on as if nothing happened. Return a fallback, show it to the user, or rethrow.",
    },
  },
  create(context) {
    return {
      CatchClause(node) {
        const messageId = lossOf(node.body.body);
        if (messageId) {
          context.report({ node, messageId });
        }
      },
      CallExpression(node) {
        const { callee } = node;
        const [handler] = node.arguments;
        if (
          callee.type !== "MemberExpression" ||
          callee.property.type !== "Identifier" ||
          callee.property.name !== "catch" ||
          !handler
        ) {
          return;
        }
        const messageId = lossOfHandler(handler);
        if (messageId) {
          context.report({ node: handler, messageId });
        }
      },
    };
  },
});

export default noSwallowedError;

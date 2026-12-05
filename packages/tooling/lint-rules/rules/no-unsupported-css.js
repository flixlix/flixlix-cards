import { defineRule } from "vite-plus/lint/plugins";

// Newer than the cards' browser targets (Chrome 67 — see packages/tooling/bundler). Styles live in
// `css` templates, which the build passes through untouched, so older browsers drop the declaration.
const UNSUPPORTED_PROPERTIES = new Map([
  ["inset", "`inset` (Chrome 87): use `top`, `right`, `bottom` and `left`"],
]);
const DECLARATION = /(?:^|[{;\s])([a-z-]+)\s*:/g;

const noUnsupportedCss = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow CSS properties newer than the cards' browser targets; older browsers ignore the declaration and the layout breaks.",
    },
    messages: {
      unsupported:
        "{{property}}. Older browsers (Cast, kiosk tablets) ignore it, so the card's layout breaks there.",
    },
  },
  create(context) {
    return {
      TaggedTemplateExpression(node) {
        if (node.tag.type !== "Identifier" || node.tag.name !== "css") {
          return;
        }
        const template = node.quasi.quasis.map((quasi) => quasi.value.raw).join("${}");
        for (const [, name] of template.matchAll(DECLARATION)) {
          const property = UNSUPPORTED_PROPERTIES.get(name);
          if (property) {
            context.report({ node: node.quasi, messageId: "unsupported", data: { property } });
          }
        }
      },
    };
  },
});

export default noUnsupportedCss;

import { basename } from "node:path";
import { defineRule } from "vite-plus/lint/plugins";

// Words for a thing's shape or lifecycle. "Item" is missing on purpose: a menu item is a menu item.
const VAGUE = new Set(["data", "helper", "helpers", "manager", "obj"]);

const wordsOf = (name) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .split(/[-_.]/);

const domainNames = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Require files, types, classes and functions to be named after what they are in the domain, not `…Data`, `…Helper`, `…Manager` or `…Obj`.",
    },
    messages: {
      declaration:
        '"{{word}}" in `{{name}}` says nothing about the domain. Name it after what it is (node, flow, entity, tolerance), see CONTEXT.md.',
      file: '"{{word}}" in the file name says nothing about the domain. Name the file after what it holds.',
    },
  },
  create(context) {
    const checkName = (id) => {
      const word = id ? wordsOf(id.name).at(-1) : undefined;
      if (word !== undefined && VAGUE.has(word)) {
        context.report({ node: id, messageId: "declaration", data: { word, name: id.name } });
      }
    };
    const checkDeclaration = (node) => checkName(node.id);
    return {
      Program(node) {
        const word = wordsOf(basename(context.filename)).find((part) => VAGUE.has(part));
        if (word !== undefined) {
          context.report({ node, messageId: "file", data: { word } });
        }
      },
      ClassDeclaration: checkDeclaration,
      FunctionDeclaration: checkDeclaration,
      TSInterfaceDeclaration: checkDeclaration,
      TSTypeAliasDeclaration: checkDeclaration,
      VariableDeclarator(node) {
        const isFunction =
          node.init?.type === "ArrowFunctionExpression" || node.init?.type === "FunctionExpression";
        if (isFunction && node.id.type === "Identifier") {
          checkName(node.id);
        }
      },
    };
  },
});

export default domainNames;

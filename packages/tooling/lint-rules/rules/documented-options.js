import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { defineRule } from "vite-plus/lint/plugins";

const ROOT = resolve(import.meta.dirname, "../../../..");
const DOCS = "apps/web/src/components/docs";
const UI_EDITOR = "UI editor";
const SHARED_EDITOR = "packages/shared/src/ui-editor";

const DOCS_PAGES = {
  "energy-breakdown-card": "breakdown-card-docs-content.tsx",
  "energy-flow-card-plus": "card-docs-content.tsx",
  "energy-gauge-bundle-card": "gauge-card-docs-content.tsx",
  "energy-period-selector-plus": "energy-period-selector-plus-docs-content.tsx",
  "home-flow-card": "home-flow-card-docs-content.tsx",
  "power-flow-card-plus": "card-docs-content.tsx",
  "sortable-list-card": "sortable-list-card-docs-content.tsx",
};

const readSources = (directory) =>
  existsSync(directory)
    ? readdirSync(directory, { recursive: true })
        .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
        .map((file) => readFileSync(join(directory, file), "utf8"))
        .join("\n")
    : "";

// Any mention counts. That misses an option only named in passing, and never flags a documented one.
const wordsIn = (text) => new Set(text.match(/\w+/g));

const surfacesOf = (card) => {
  const package_ = join(ROOT, "packages/flixlix-cards", card);
  return [
    { surface: "README", names: wordsIn(readFileSync(join(package_, "README.md"), "utf8")) },
    {
      surface: "docs site page",
      names: wordsIn(readFileSync(join(ROOT, DOCS, DOCS_PAGES[card]), "utf8")),
    },
    {
      surface: UI_EDITOR,
      names: wordsIn(
        readSources(join(package_, "src/ui-editor")) + readSources(join(ROOT, SHARED_EDITOR))
      ),
    },
  ];
};

const DECLARATIONS = new Set(["TSInterfaceDeclaration", "TSTypeAliasDeclaration"]);

const declarationOf = (node) =>
  !node || DECLARATIONS.has(node.type) ? node : declarationOf(node.parent);

const documentedOptions = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Require every config option to appear in the card's README, docs site page and UI editor. `@deprecated` exempts an old name, `@yamlOnly` an option left out of the UI editor on purpose.",
    },
    messages: {
      missing:
        "`{{option}}` is missing from {{surfaces}}. Add it there; an old name takes `@deprecated`, an option kept out of the UI editor `@yamlOnly`.",
    },
    // Config type name to the cards that take it.
    schema: [
      { type: "object", additionalProperties: { type: "array", items: { type: "string" } } },
    ],
  },
  create(context) {
    const cardsByType = context.options[0] ?? {};
    // Read per linted file, so an editor running the linter sees the README it just changed.
    const surfaces = new Map();
    const surfacesFor = (card) => {
      if (!surfaces.has(card)) {
        surfaces.set(card, surfacesOf(card));
      }
      return surfaces.get(card);
    };
    return {
      TSPropertySignature(node) {
        const cards = cardsByType[declarationOf(node)?.id.name];
        if (!cards || node.key.type !== "Identifier") {
          return;
        }
        const option = node.key.name;
        const tags = context.sourceCode
          .getCommentsBefore(node)
          .map((comment) => comment.value)
          .join("\n");
        if (tags.includes("@deprecated")) {
          return;
        }
        const yamlOnly = tags.includes("@yamlOnly");
        const missing = cards.flatMap((card) =>
          surfacesFor(card)
            .filter(({ surface }) => !(yamlOnly && surface === UI_EDITOR))
            .filter(({ names }) => !names.has(option))
            .map(({ surface }) => `the ${surface} of ${card}`)
        );
        if (missing.length > 0) {
          context.report({
            node: node.key,
            messageId: "missing",
            data: { option, surfaces: missing.join(", ") },
          });
        }
      },
    };
  },
});

export default documentedOptions;

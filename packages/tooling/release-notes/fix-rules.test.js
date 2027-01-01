import { expect, it } from "vite-plus/test";
import { untestedFixes } from "./fix-rules.js";

const changesets = {
  ".changeset/calm-dots.md": '---\n"home-flow-card": patch\n---\n\nfix: dots stop at the home.\n',
  ".changeset/new-car.md": '---\n"home-flow-card": patch\n---\n\nfeat: a car.\n',
};
const read = (file) => changesets[file];

it("names a fix that changes no test", () => {
  expect(untestedFixes([...Object.keys(changesets), "packages/shared/src/flow.ts"], read)).toEqual([
    ".changeset/calm-dots.md",
  ]);
});

it.each([
  "packages/shared/src/card-state/flows.test.ts",
  "packages/tooling/lint-rules/rules/no-unsupported-css.test.js",
  "packages/flixlix-cards/home-flow-card/src/__screenshots__/a.visual.browser.test.ts/car.png",
  "packages/shared/src/testing/flow-scenarios.ts",
])("accepts a fix that comes with %s", (proof) => {
  expect(untestedFixes([".changeset/calm-dots.md", proof], read)).toEqual([]);
});

it("asks nothing of a feature", () => {
  expect(untestedFixes([".changeset/new-car.md"], read)).toEqual([]);
});

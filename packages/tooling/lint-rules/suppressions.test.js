import { describe, expect, it } from "vite-plus/test";
import { suppressionsIn } from "./suppressions.js";

// Joined here, so that this file holds no such comment itself.
const comment = (opening, directive) => [opening, directive].join(" ");

describe("suppressionsIn", () => {
  it.each([
    ["//", "oxlint-disable-next-line no-console"],
    ["/*", "oxlint-disable */"],
    ["/*", "eslint-disable no-console -- a reason does not help */"],
    ["//", "@ts-expect-error the type is wrong"],
    ["//", "@ts-ignore"],
    ["//", "@ts-nocheck"],
  ])("finds %s %s", (opening, directive) => {
    const source = `const a = 1;\nconst b = 2; ${comment(opening, directive)}\n`;

    expect(suppressionsIn(source)).toEqual([{ line: 2, directive: directive.split(" ")[0] }]);
  });

  it("leaves other comments and the directive's name in text alone", () => {
    expect(suppressionsIn("// why: see the eslint docs\nconst name = 'oxlint-disable';")).toEqual(
      []
    );
  });
});

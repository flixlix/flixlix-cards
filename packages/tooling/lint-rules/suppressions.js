const DIRECTIVE =
  /(?:\/\/|\/\*)[\s*]*((?:oxlint|eslint|tslint)[-:]disable[\w-]*|@ts-(?:ignore|expect-error|nocheck))/g;

/**
 * The comments in a source file that switch the linter or type checker off. A lint rule can't do
 * this: the comment it looks for would switch the rule off too.
 */
export const suppressionsIn = (source) =>
  source
    .split("\n")
    .flatMap((line, index) =>
      Array.from(line.matchAll(DIRECTIVE), ([, directive]) => ({ line: index + 1, directive }))
    );

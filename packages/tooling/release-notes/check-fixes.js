import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { untestedFixes } from "./fix-rules.js";

const base = process.argv[2] ?? "origin/main";
// Without deletions: a release removes the changesets it ships.
const changedFiles = execFileSync(
  "git",
  ["-c", "core.quotePath=false", "diff", "--merge-base", "--name-only", "--diff-filter=d", base],
  { encoding: "utf8" }
)
  .split("\n")
  .filter(Boolean);

const untested = untestedFixes(changedFiles, (file) => readFileSync(file, "utf8"));

if (untested.length > 0) {
  console.error(
    untested
      .map((file) => `${file}: a \`fix:\` needs a test that fails without it, or a lint rule`)
      .join("\n")
  );
  process.exit(1);
}

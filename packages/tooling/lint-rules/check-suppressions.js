import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { suppressionsIn } from "./suppressions.js";

const GENERATED = new Set(["apps/web/src/routeTree.gen.ts"]);

// Untracked files too, so a new file fails before it is committed.
const files = execFileSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard", "*.ts", "*.tsx", "*.js", "*.mjs"],
  { encoding: "utf8" }
)
  .split("\n")
  .filter((file) => file !== "" && !GENERATED.has(file) && existsSync(file));

const failures = files.flatMap((file) =>
  suppressionsIn(readFileSync(file, "utf8")).map(
    ({ line, directive }) =>
      `${file}:${line}: \`${directive}\` silences a check. Fix the code or the type; if the rule is wrong here, change its options in vite.config.ts.`
  )
);

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

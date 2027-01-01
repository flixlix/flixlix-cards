import { CHANGESET_TYPES, parseSummary } from "./categories.js";

export const MAX_SUMMARY_LENGTH = 280;

/**
 * Changesets that may bump `minor`, by file name without `.md`: only very large features, such as
 * multiple batteries, while the cards are on 0.x. Empty this again after the release.
 */
const LARGE_FEATURES = new Set([]);

const bumpProblems = (changeset, name) => {
  const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(changeset)?.[1] ?? "";
  const bumps = new Set(
    Array.from(frontmatter.matchAll(/:\s*["']?(major|minor)\b/g), ([, bump]) => bump)
  );
  return [...bumps]
    .filter((bump) => bump === "major" || !LARGE_FEATURES.has(name))
    .map(
      (bump) =>
        `bump \`patch\`, not \`${bump}\`, also for new options and features; a very large feature goes in LARGE_FEATURES (packages/tooling/release-notes/changeset-rules.js) to bump \`minor\``
    );
};

/** What keeps a changeset from becoming one short, categorized line of the release notes. */
export function changesetProblems(changeset, name) {
  const summary = changeset.replace(/^---\n[\s\S]*?\n---\n/, "").trim();
  if (summary === "") {
    return ["the summary is empty"];
  }
  const problems = bumpProblems(changeset, name);
  const { type, text } = parseSummary(summary);
  if (!type) {
    problems.push(
      `start the summary with its type, one of ${CHANGESET_TYPES.map((t) => `"${t}:"`).join(", ")}`
    );
  }
  if (/\n\s*\n/.test(text)) {
    problems.push("keep the summary to one paragraph; details belong in the README and docs");
  }
  if (text.length > MAX_SUMMARY_LENGTH) {
    problems.push(
      `the summary is ${text.length} characters; keep it to ${MAX_SUMMARY_LENGTH} (one or two sentences)`
    );
  }
  return problems;
}

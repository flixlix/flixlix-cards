import { parseSummary } from "./categories.js";

const CHANGESET = /^\.changeset\/.+\.md$/;
const PROOF = /\.(?:test|spec)\.[jt]sx?$|\/__screenshots__\/|^packages\/shared\/src\/testing\//;

const summaryOf = (changeset) => changeset.replace(/^---\n[\s\S]*?\n---\n/, "").trim();

/** The `fix:` changesets among a pull request's changed files that no changed test backs up. */
export const untestedFixes = (changedFiles, read) =>
  changedFiles.some((file) => PROOF.test(file))
    ? []
    : changedFiles.filter(
        (file) => CHANGESET.test(file) && parseSummary(summaryOf(read(file))).type === "fix"
      );

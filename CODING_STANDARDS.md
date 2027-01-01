# Coding standards

Read by `/code-review` (Standards axis). One line per standard.

## For review

What a tool can't judge.

- Only mention in comments what cannot be discerned from the code. Delete any claim derivable from the code.
- Tautological tests considered harmful: a test that restates the implementation or asserts on file contents proves nothing.
- Test behaviour through the public surface of a package, not its internals.
- Name things after what they are in the domain (node, flow, entity, tolerance, secondary info), not after their shape or lifecycle (data, item, manager, helper, obj). Prefer plain, jargon-free file names.
- Prefer a small named function over a comment explaining a block.
- No speculative abstractions: an interface with one implementation needs a reason in the PR description.
- Errors carry enough context to act on them.
- Changesets describe the change for the reader of the changelog, not the reviewer: what the user notices, not how it works. Details, examples and tables go in the README and docs. One changeset per user-visible change.
- A bug fix's test fails without the fix; a bug class that can recur lands with a rule in `packages/tooling/lint-rules`.
- Card modules render; calculations (states, tolerance, distribution, flow rates) live in shared, pure, typed modules that take their inputs as arguments.
- A change to a user-facing option or behaviour updates, in the same PR, the card's README, the docs site (`apps/web`), the UI editor schema (for config options) and a changeset.

## Enforced

These fail `pnpm check`, which also runs before every commit. The other mechanical rules live in `vite.config.ts` (oxlint/oxfmt) and `packages/tooling/lint-rules`, not here.

- Never silence the linter or type checker: no `oxlint-disable`, `@ts-expect-error` and the like (`pnpm check:suppressions`), no `any` (`no-explicit-any`), no `as unknown as` or `as never` (`no-assertion-bypass`). Fix the type or the code. If a rule is wrong for a case, change its options in `vite.config.ts`, where it shows in review.
- Tests sit next to the module they test (`<module>.test.ts`); no `__tests__` directories (`test-beside-module`). They don't read source code as text or compare a value with itself (`no-tautological-test`).
- No files, types, classes or functions named `…Data`, `…Helper`, `…Manager` or `…Obj` (`domain-names`).
- Never swallow an error, never log and continue (`no-swallowed-error`).
- `packages/shared/src/card-state` mutates nothing and reads no browser globals (`no-mutation`, `no-restricted-globals`).
- Every config option is mentioned in the card's README, docs site page and UI editor (`documented-options`). Tag an old name `@deprecated`, and an option left out of the UI editor on purpose `@yamlOnly`. A new config type goes in `CARDS_BY_CONFIG_TYPE` in `vite.config.ts`.
- Changesets bump `patch`, also for new options and features; `minor` only for very large features (e.g. multiple batteries) while the cards are on 0.x, listed in `LARGE_FEATURES` (`pnpm check:changesets`).
- A changeset is one paragraph of at most 280 characters, starting with its type: `breaking:`, `feat:`, `fix:`, `perf:`, `docs:`, `chore:` (`pnpm check:changesets`).
- A pull request with a `fix:` changeset changes a test, in CI only (`pnpm check:fixes`).

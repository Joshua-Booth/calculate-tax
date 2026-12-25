<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- git-workflow:start -->

## Commits

- Commits use Conventional Commits with a lowercase imperative subject, checked by commitlint. Don't skip the hooks.
- Before the first commit in a fresh clone, install the hooks with `pnpm install`.
- Commits on a branch get a short body with context. PRs are squash-merged, so the default branch gets one subject-only commit.
- A PR's title is the subject its squash commit lands with, in the same style, even where another tool suggests a different format.

## Merging

- Merge with a lone `gh pr merge <n> --squash --match-head-commit <sha>`, never chained with other commands. Never use `--admin` or `--auto`. In a cloud session, use the GitHub MCP merge tool with `merge_method` set to `squash` and `expectedHeadSha` set to the head commit.
- The git-workflow skill's merge check prints each PR's outcome and the steps it needs.
- `merge`, for a PR of only docs and notes, merges once CI is green.
- `verify`, for code, tests, config, agent instructions and everything else, merges once CI is green and an independent verifier that didn't write the code passes it.
- `ask`, for security, data, deploys, CI workflows, agent permissions and PRs from a fork or an unknown author, merges once CI is green, a verifier passes it and Joshua approves the guard hook's prompt.
- If you can't run the merge check, treat the PR as `ask`.
- Land a PR as soon as its steps are met, without waiting to be asked. Anything Joshua said in the session, like "don't merge yet", still wins.

<!-- git-workflow:end -->

## Pull requests

- Don't put Claude session links in PR descriptions or commit messages.
- When a change affects what people see or do on screen, put screenshots in the PR description. Show before and after when something changed.

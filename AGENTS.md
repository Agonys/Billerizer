# Billerizer

A personal finance tracker: NestJS API with Drizzle and Postgres, a SvelteKit app later.
pnpm workspace: `backend/`, `frontend/`, `packages/api-client`.

Read [CONVENTIONS.md](CONVENTIONS.md) before changing code. Plans and product and design decisions
live in Taskora, project `BIL`, not in the repo.

## Rules

- Do only what's asked. Ask when the choice is the user's.
- The user edits files too: check `git status` first and never revert their changes.
- The backend owns all data types. Frontend work doesn't change `backend/`: raise what you need
  and discuss it first.
- Never edit generated files in `packages/api-client`; run `pnpm api:generate`.
- Never commit secrets or `.har` files. This repository is public.
- Readable code matters: the user maintains it by hand.
- Before changing the Drizzle schema, queries or migrations, read
  `backend/node_modules/drizzle-kit/skills/drizzle/SKILL.md`.
- Don't take over the user's running containers, ports or database. Run your own copy.
- `pnpm api:check`, `pnpm check` and `pnpm test:e2e` pass before work is handed over.

## Git

- Branch from `main` (`feat/…`, `fix/…`, `docs/…`). Merge only after the user confirms it works,
  with `pnpm merge-branch`, which squash-merges if the checks pass. Push `main` after merging.
- Commit messages: `feat: …`, `fix: …`, `docs: …`. No `Co-Authored-By` line, ever.
- A worker in a worktree runs `git switch --detach` after its last commit, and
  `git switch <branch>` again before any correction. Workers never push or merge.
- Ask before force-pushing, rewriting pushed history, releasing or changing repo visibility.

## Replies

Lead with the result. Never cut failures, skipped steps, assumptions or choices left to the user.
A delegated worker reports the checks run, their result and the commit, plus only problems and what
it couldn't check.

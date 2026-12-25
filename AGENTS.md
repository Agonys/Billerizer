# Billerizer

Personal finance tracker: a pnpm workspace with a NestJS API (`backend/`) and, later, a SvelteKit app (`frontend/`).

Read [CONVENTIONS.md](CONVENTIONS.md) before changing code, and [ROADMAP.md](ROADMAP.md) for what is next.

- Working on the frontend: don't change `backend/`. Raise what you need and discuss it first.
- Never edit generated files in `packages/api-client`; run `pnpm api:generate`.
- Never commit secrets or `.har` files. This repository is public.
- Before calling work done: `pnpm check` and `pnpm test:e2e`.

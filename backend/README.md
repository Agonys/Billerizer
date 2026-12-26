# Billerizer API

NestJS + Drizzle + PostgreSQL. Needs Node 26+, pnpm and Docker.

```bash
docker compose up -d db          # from the repo root
cd backend
cp .env.example .env             # fill in the values from ../.env
pnpm install                     # installs the whole workspace
pnpm db:migrate
pnpm db:seed                     # optional fake data, only on an empty database
pnpm start:dev                   # http://localhost:3000/api, docs at /api/docs
```

| Command                        | What it does                                     |
| ------------------------------ | ------------------------------------------------ |
| `pnpm db:generate`             | New migration from `src/database/schema/`        |
| `pnpm test`                    | Unit tests                                       |
| `pnpm test:e2e`                | e2e tests on a throwaway Postgres (needs Docker) |
| `pnpm lint` / `pnpm typecheck` | Static checks                                    |

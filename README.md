# <img src="docs/brand/logo.svg" alt="" width="32" height="32"> Billerizer

A personal finance tracker. Early work in progress: the web app has Google sign-in, accounts,
categories, transactions, bank file import and recurring payments with a calendar.

NestJS, PostgreSQL and Drizzle, with a SvelteKit app.

## Run it

Needs Node 26+, pnpm and Docker.

1. Create `.env` (database) and `backend/.env` (database and Google sign-in), as described in
   [backend/README.md](backend/README.md).
2. Then:

```bash
pnpm install
docker compose up -d db
pnpm --filter billerizer-api db:migrate
pnpm dev                         # http://localhost:3000
```

The web app is described in [frontend/README.md](frontend/README.md).

# Billerizer web app

SvelteKit single-page app (static build, no server rendering), Tailwind and shadcn-svelte. Layout
rules are in [../CONVENTIONS.md](../CONVENTIONS.md).

## Run it

Set up the database and `backend/.env` first, see [../backend/README.md](../backend/README.md).
Then, in the repo root:

```bash
pnpm dev                         # API and web app, http://localhost:3000
```

Vite serves the app on port 3000 and passes `/api` on to the API on port 3001, so `APP_URL` and the
Google client stay `http://localhost:3000`. To use other ports, set `WEB_PORT` (with a matching
`APP_URL`) or `API_PORT`:

```bash
API_PORT=4001 pnpm dev
```

## Commands

Run in `frontend/`.

| Command       | What it does                                                           |
| ------------- | ---------------------------------------------------------------------- |
| `pnpm check`  | Format, lint, import boundaries, types, unit tests and a build         |
| `pnpm format` | Formats the code                                                       |
| `pnpm test`   | Unit tests                                                             |
| `pnpm build`  | Static files in `build/`, to be served with `/api` on the same address |

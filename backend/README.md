# Billerizer API

NestJS + Drizzle + PostgreSQL. Needs Node 26+, pnpm and Docker.

```bash
docker compose up -d db          # from the repo root
cd backend
cp .env.example .env             # database values from ../.env; sign-in below
pnpm install                     # installs the whole workspace
pnpm db:migrate
pnpm start:dev                   # the API alone, on PORT: http://localhost:3000/api
```

To use it with the web app, run `pnpm dev` in the repo root instead, see
[../frontend/README.md](../frontend/README.md). The API then runs on port 3001, whatever `PORT` says,
and the browser still reaches it at http://localhost:3000/api (docs at `/api/docs`).

## Sign-in

Google is the only way in, and every endpoint except sign-in needs a session. You need your own
OAuth client:

1. In the [Google Cloud console](https://console.cloud.google.com/), create a project and open
   **Google Auth Platform**.
2. Set up the consent screen with audience **External** and add your address as a test user. The
   only scopes used are `openid`, `email` and `profile`.
3. Create a client of type **Web application** with:
   - Authorised JavaScript origin: `http://localhost:3000`
   - Authorised redirect URI: `http://localhost:3000/api/auth/callback/google`
4. Put the client ID and secret into `.env`, and set `AUTH_SECRET` and `ALLOWED_EMAILS`.

`APP_URL`, `AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `ALLOWED_EMAILS` are
required to start. With made-up Google values the API runs, but nobody can sign in.

### Who may sign in

Only the addresses in `ALLOWED_EMAILS`, separated by commas; case and surrounding spaces don't
matter:

```bash
ALLOWED_EMAILS=ada@example.com, grace@example.com
```

Any other Google account, or an unverified address, can't sign in and no user is created. The API
doesn't start with an empty list. The list is read at startup: after removing an address, restart the
API, and that user's open sessions get 403 too.

Sign in on the web app, at http://localhost:3000. `/api/docs` in the same browser can then call the
other endpoints.

A sign-in that fails ends on `/sign-in?error=<code>`:

| Code                | Reason                                   |
| ------------------- | ---------------------------------------- |
| `email_not_allowed` | The address is unlisted or not verified  |
| `cancelled`         | Access was denied or cancelled at Google |
| `sign_in_failed`    | Anything else                            |

### Your profile

`GET /api/auth/me` returns your profile. The only thing you can change is the display name, with
`PATCH /api/auth/me` and `{ "displayName": "..." }` (1 to 40 characters). It is copied from Google
at the first sign-in, cut off after 40 characters, and later sign-ins leave it alone. The avatar is
your Google picture, refreshed at every sign-in. Email and Google account can't be changed.

### Accounts and balances

Signing up creates no account. The first transaction can bring one along, named "Main": send
`defaultAccount` (`currency`, `currentBalance`, `openingDate`) instead of `accountId`. The opening
balance is calculated backwards from the current one.

A transaction dated before its account's start date moves the start date back and adjusts the
opening balance, so that today's balance stays the same. Editing an account refuses a start date
after its first transaction.

An account's current balance is its opening balance plus all of its transactions.

### Dashboard

Four read-only endpoints under `/api/dashboard`: `summary`, `balance-history`,
`category-distribution` and `category-history`. All take an optional `accountId`; the last three need
`range` (`1m`, `3m`, `6m`, `1y`, `3y` or `all`). Figures are per currency and everything but the
current balance stops at today. `summary` compares this month so far with last month up to the same
day (`comparedPeriod`), or with all of it on the last day of a month. Transfers between your own accounts count like other transactions.

### Recurring payments

`/api/recurring-payments` holds the bills that are due every month, always money out. A month without
a payment's day uses its last one. `GET /api/dashboard/calendar?month=YYYY-MM` tells which are paid,
upcoming or overdue, with totals per currency.

A transaction of any account pays a payment when it has the same category and currency, is within 10%
of the amount and is booked at most 5 days before or after the due date. It pays one payment at most;
the closest dates are paired first. A payment without a category (it was deleted) takes uncategorised
transactions. Inactive payments are left out, and so are unpaid months from before a payment was added.

### Importing from your bank

Alior Bank is supported. On its website, open the account's history with the developer tools on the
Network tab, scroll or page as far back as you want, and save the log as HAR **with content**.
The file holds your session's cookies and tokens: keep it out of the repository and delete it
afterwards. The API reads it in memory and stores only the transactions.

To upload it, run this in the console on `/api/docs` and pick the file:

```js
const input = Object.assign(document.createElement('input'), {
  type: 'file',
  accept: '.har',
});
input.onchange = async () => {
  const [account] = await (await fetch('/api/accounts')).json();
  const form = new FormData();
  form.append('file', input.files[0]);
  if (account) form.append('accountId', account.id);
  else
    form.append(
      'currentBalance',
      prompt('Balance of this account today, such as 1234.56'),
    );
  const response = await fetch('/api/imports', { method: 'POST', body: form });
  console.log(response.status, await response.json());
};
input.click();
```

It takes your first account by name; with several, set `accountId` yourself. `GET /api/imports` lists
past imports, and `DELETE /api/imports/:id` undoes one.

- Importing an operation again adds nothing to that account, unless you deleted it in between.
- A file that reaches back before the account's start date moves the start and keeps today's
  balance. Otherwise the new transactions change the balance.
- One bank account per file, in the account's currency. Operations that are not booked yet are left
  out; import them once they are.

### Your data

Accounts, categories, transactions and recurring payments belong to the user who created them; nobody else can see or
change them. To fill your own user with made-up data, sign in once and then run:

```bash
pnpm db:seed                     # or `pnpm db:seed <email>` when there are several users
```

It skips a user who already has accounts or categories.

The migration `data_ownership` deletes all accounts, categories and transactions made before it,
because they have no owner. Users stay signed in.

Requests that change something need an `Origin` header equal to `APP_URL`. Browsers send it; with
`curl`, add `-H 'Origin: http://localhost:3000'`.

## Commands

| Command                        | What it does                                     |
| ------------------------------ | ------------------------------------------------ |
| `pnpm db:generate`             | New migration from `src/database/schema/`        |
| `pnpm test`                    | Unit tests                                       |
| `pnpm test:e2e`                | e2e tests on a throwaway Postgres (needs Docker) |
| `pnpm lint` / `pnpm typecheck` | Static checks                                    |

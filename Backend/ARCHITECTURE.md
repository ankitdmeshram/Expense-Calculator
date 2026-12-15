# Backend Architecture

Node.js + **Express 5** + TypeScript (ESM), **MySQL** (cloud) via **Knex** (query builder + migrations) and the `mysql2` driver, validation with **zod**,
JWT auth, logging with **pino**.

## Run it

```bash
cp .env.example .env          # then set the DB_* values and JWT_SECRET
npm install
npm run db:migrate            # apply pending migrations
npm run dev                   # http://localhost:4000/api (restarts on save)
```

Other scripts: `build`, `start`, `typecheck`, `lint`, `db:status`, `db:rollback`, `db:make -- <name>`,
`db:migrate:prod` (runs the compiled migrations after `npm run build`).

## Folder structure

```
src/
├── server.ts              # entry: connect DB, listen, graceful shutdown
├── app.ts                 # builds the Express app (middleware order lives here)
├── container.ts           # composition root: creates & wires every class
├── config/                # env.ts (zod-validated env), logger.ts
├── db/
│   ├── knex.ts            # the single Knex instance (MySQL pool)
│   ├── knexConfig.ts      # connection (TLS), pool, migrations settings
│   ├── migrate.ts         # migration runner behind the db:* scripts
│   └── migrations/        # timestamped migration files — commit these
├── routes/index.ts        # mounts each module's router under /api
├── docs/                  # Swagger: registry, OpenAPI builder, /api/docs router
├── middlewares/           # validateBody, authenticate, rate limiters, error handler
├── modules/               # one folder per business domain
│   ├── auth/              # routes → controller → service (+ schemas, token, password)
│   ├── users/             # repository, types, user.table.ts (row type for Knex)
│   └── health/
├── shared/                # AppError, Express type augmentation, utils
```

## Database

- Connection: `DB_HOST`, `DB_PORT` (default 3306), `DB_USER`, `DB_PASSWORD`, `DB_NAME`.
  Values are used as-is — no URL-encoding needed for special characters in the password.
- `DB_SSL=true` (default) for cloud providers; `DB_SSL_CA=path/to/ca.pem` if the provider
  gives you a CA file. `DB_POOL_SIZE` (default 5) — keep it under the plan's connection limit.
- **Changing the schema:** `npm run db:make -- add_expenses`, write `up`/`down` in the new file,
  then `npm run db:migrate`. Never edit a migration that has already run; add a new one.
- **Typed tables:** each module declares its row type and registers it on Knex's `Tables`
  interface (see `modules/users/user.table.ts`), so `db('users')` is type-checked.
- Rows are snake_case; repositories map them to camelCase entities. Nothing outside a repository
  sees a row.

## Layers (each only calls the one below)

| Layer          | Job                                                    | Must not                          |
| -------------- | ------------------------------------------------------ | --------------------------------- |
| **routes**     | URL + method → middleware chain → controller           | contain logic                     |
| **controller** | read `req`, call a service, write `res`                | contain business rules            |
| **service**    | business rules; throws `AppError`                      | know about `req`/`res` or Knex    |
| **repository** | database access through Knex; row ↔ entity mapping     | contain business rules            |

- Services depend on **interfaces** (`UserRepository`, `TokenService`, `PasswordService`) passed
  in through the constructor. Only `container.ts` creates the concrete classes, so implementations can
  be swapped (e.g. in-memory fakes in tests) without editing a service.
- Request bodies are validated with zod in `validateBody(schema)` before the controller runs.
- Express 5 forwards errors from async handlers automatically: just `throw`.
- All errors come back as `{ message, code, details? }`. Throw `AppError.*` for expected errors;
  anything else is logged and returned as a generic 500.

## Adding a module (e.g. expenses)

1. `npm run db:make -- create_expenses`, write the table, run `npm run db:migrate`.
2. Create `modules/expenses/`: `expense.table.ts`, `expense.schemas.ts`, `expense.repository.ts` (interface + Knex class),
   `expense.service.ts`, `expense.controller.ts`, `expense.routes.ts`.
3. Wire the classes in `container.ts` and mount the router in `routes/index.ts`.
4. Document it: add `expense.docs.ts` (register paths with the same zod schemas) and import it in `docs/openapi.ts`.

## API docs (Swagger)

- UI: **http://localhost:4000/api/docs**: try requests in the browser. Click **Authorize** and paste
  a `token` from login/register to call protected endpoints.
- Raw spec: `/api/docs/openapi.json` (OpenAPI 3.1; import into Postman/Insomnia or generate clients).
- Generated from the **same zod schemas** used for validation, so docs can't drift from behaviour.
  Each module describes its endpoints in `<module>.docs.ts`; `.meta({ example, description })` on a
  schema adds docs only.
- `SWAGGER_ENABLED` turns it on/off; defaults to off when `NODE_ENV=production`.

## API

| Method | Path                 | Auth   | Body                        | Response          |
| ------ | -------------------- | ------ | --------------------------- | ----------------- |
| GET    | `/api/health`        | —      | —                           | `{ status, database }` |
| POST   | `/api/auth/register` | —      | `{ name, email, password }` | 201 `{ user, token }` |
| POST   | `/api/auth/login`    | —      | `{ email, password }`       | `{ user, token }` |
| GET    | `/api/auth/me`       | Bearer | —                           | `user`            |
| POST   | `/api/auth/logout`   | Bearer | —                           | 204               |

| GET    | `/api/expenses`      | Bearer | query: `page, pageSize, categoryId, accountId, from, to` (dates included), `where`, `match` | `{ items, total, page, pageSize }` |
| POST   | `/api/expenses`      | Bearer | `{ title, amount, categoryId, date, accountId?, note? }` (`accountId`: paid from; one of your open accounts) | 201 `expense` |
| PUT    | `/api/expenses/:id`  | Bearer | `{ title, amount, categoryId, date, accountId?, note? }` (all fields) | `expense`, 404 if not yours |
| DELETE | `/api/expenses/:id`  | Bearer | — | 204, 404 if not yours |
| GET    | `/api/categories`     | Bearer | — | built-in + your own, each with `isDefault`, `expenseCount` |
| POST   | `/api/categories`     | Bearer | `{ name, icon, color }` | 201 `category`, 409 if the name is taken |
| PUT    | `/api/categories/:id` | Bearer | `{ name, icon, color }` | `category`, 403 for built-ins |
| DELETE | `/api/categories/:id` | Bearer | — | 204; its expenses move to `other`; 403 for built-ins |
| GET    | `/api/analytics/summary` | Bearer | query: `from, to` (YYYY-MM-DD, both included), `where`, `match` | totals, previous period, `byCategory` (each with `share` and `previousAmount`), `overTime` (per day ≤ 62 days, else per month, zero-filled), `byWeekday` |
| GET    | `/api/subscriptions`          | Bearer | — | all yours: active (soonest bill first), paused, cancelled; with `monthlyCost`, `paidCount`, `totalPaid` |
| POST   | `/api/subscriptions`          | Bearer | `{ name, amount, categoryId, intervalMonths, nextDueDate, accountId?, note? }` (`accountId`: pays from) | 201 `subscription` |
| PUT    | `/api/subscriptions/:id`      | Bearer | same as POST (all fields) | `subscription`; a new `nextDueDate`/interval restarts the schedule |
| PATCH  | `/api/subscriptions/:id/status` | Bearer | `{ status: active \| paused \| cancelled }` | `subscription` |
| DELETE | `/api/subscriptions/:id`      | Bearer | — | 204; its paid expenses stay |
| POST   | `/api/subscriptions/:id/pay`  | Bearer | `{ amount, paidOn, accountId?, note? }` (left out: its own account if still open; null: not tracked) | 201 `{ subscription, expense }`; 409 if not active or already handled |
| POST   | `/api/subscriptions/:id/skip` | Bearer | — | `subscription` (next bill, no expense) |
| POST   | `/api/subscriptions/:id/undo` | Bearer | — | `{ subscription, removedExpense }`; 409 if nothing to undo |
| GET    | `/api/bills`                  | Bearer | — | all yours: active (soonest first), paused, stopped; with `paidCount`, `totalPaid`, `lastPaidAmount`, `lastPaidOn`, `averagePaid`, `estimatedAmount`, `monthlyEstimate` |
| POST   | `/api/bills`                  | Bearer | `{ name, expectedAmount?, categoryId, intervalMonths, nextDueDate, accountId?, note? }` (amount varies: `expectedAmount` is only an estimate) | 201 `bill` |
| PUT    | `/api/bills/:id`              | Bearer | same as POST (all fields) | `bill`; a new `nextDueDate`/interval restarts the schedule |
| PATCH  | `/api/bills/:id/status`       | Bearer | `{ status: active \| paused \| stopped }` | `bill` |
| DELETE | `/api/bills/:id`              | Bearer | — | 204; its paid expenses stay |
| POST   | `/api/bills/:id/pay`          | Bearer | `{ amount, paidOn, accountId?, note? }` (`amount`: what this bill came to) | 201 `{ bill, expense }`; 409 if not active or already handled |
| POST   | `/api/bills/:id/skip`         | Bearer | — | `bill` (next bill, no expense) |
| POST   | `/api/bills/:id/undo`         | Bearer | — | `{ bill, removedExpense }`; 409 if nothing to undo |
| GET    | `/api/loans`                  | Bearer | — | all yours: being repaid (soonest EMI first), then repaid; with `outstanding`, `instalmentsPaid`, `nextAmount`, `endDate`, interest totals |
| POST   | `/api/loans`                  | Bearer | `{ name, type, kind?, principal, disbursedAmount?, annualRate, tenureMonths, interestOnlyMonths?, openingOutstanding?, emi?, categoryId, firstEmiDate, instalmentsPaid?, accountId?, note? }` | 201 `loan`; no `emi` = calculated; 422 if the EMI can't repay it in the tenure. `kind: 'flexi'`: `principal` is the limit (see below) |
| PUT    | `/api/loans/:id`              | Bearer | same as POST (all fields) | `loan`; moving the next EMI restarts undo history there; `emi` → `flexi` allowed, not back (422) |
| DELETE | `/api/loans/:id`              | Bearer | — | 204; its paid expenses stay |
| POST   | `/api/loans/:id/pay`          | Bearer | `{ amount, paidOn, accountId?, note? }` (as for subscriptions) | 201 `{ loan, expense }`; 409 if repaid or already paid |
| POST   | `/api/loans/:id/undo`         | Bearer | — | `{ loan, removedExpense }`; 409 if nothing to undo |
| GET    | `/api/loans/:id/movements`    | Bearer | — | flexi statement, newest first, each with `usedAfter`; 409 for an EMI loan |
| POST   | `/api/loans/:id/withdraw`     | Bearer | `{ amount, date, accountId?, note? }` | 201 `loan`; 422 if more than available that day |
| POST   | `/api/loans/:id/repay`        | Bearer | same | 201 `loan`; 422 if more than owed |
| DELETE | `/api/loans/:id/movements/:movementId` | Bearer | — | `loan`; withdrawals/repayments only; 409 if later repayments would exceed what was owed |
| GET    | `/api/accounts`               | Bearer | `?today=YYYY-MM-DD` | all yours with `kind`, latest `balance`/`balanceDate` and the one before, `liveBalance` and `since` (money in/out after the latest balance); open (assets, then liabilities), archived last |
| POST   | `/api/accounts`               | Bearer | `{ name, type, institution?, includeInNetWorth?, note?, balance, balanceDate }` | 201 `account`; 409 if the name is taken |
| GET    | `/api/accounts/net-worth`     | Bearer | `?months=12&today=YYYY-MM-DD` | `{ date, assets, liabilities, netWorth, loans, history[] }` (month ends, last = today) |
| POST   | `/api/accounts/balances`      | Bearer | `{ asOf, entries: [{ accountId, balance, note? }] }` | every account; replaces a balance already entered that day |
| PUT    | `/api/accounts/:id`           | Bearer | `{ name, type, institution?, includeInNetWorth?, note? }` | `account` |
| DELETE | `/api/accounts/:id`           | Bearer | — | 204; its balances go too |
| POST   | `/api/accounts/:id/archive`   | Bearer | — | `account`; stops counting from today, keeps history (`/restore` undoes) |
| GET    | `/api/accounts/expected`      | Bearer | `?asOf=YYYY-MM-DD` | `{ [accountId]: number \| null }`: what each open account should hold that day (balance before it + flows) |
| GET    | `/api/accounts/:id/balances`  | Bearer | — | its balances, newest first, each with `expected` (the difference was not recorded) |
| GET    | `/api/accounts/:id/activity`  | Bearer | `?limit=50` | newest first: expenses, income, transfers and balances entered (with `unrecorded`), each with `balanceAfter` |
| GET    | `/api/transfers`              | Bearer | query: `page, pageSize, accountId` (from or to), `from, to` | `{ items, total, page, pageSize }` |
| GET    | `/api/transfers/:id`          | Bearer | — | `transfer` |
| POST   | `/api/transfers`              | Bearer | `{ fromAccountId, toAccountId, amount, date, note? }` | 201 `transfer`; 422 if the same account or not one of your open ones |
| PUT    | `/api/transfers/:id`          | Bearer | same as POST | `transfer` |
| DELETE | `/api/transfers/:id`          | Bearer | — | 204 |
| GET    | `/api/incomes`                | Bearer | query: `page, pageSize, source, accountId, from, to` | `{ items, total, page, pageSize }` |
| GET    | `/api/incomes/summary`        | Bearer | query: `from, to` (+ `source`, `accountId`) | `{ total, previous, bySource[] }` (previous = same number of days before) |
| GET    | `/api/incomes/:id`            | Bearer | — | `income` |
| POST   | `/api/incomes`                | Bearer | `{ title, amount, source, date, accountId?, note? }` | 201 `income`; `source`: salary, business, freelance, interest, dividend, rent, refund, gift, other |
| PUT    | `/api/incomes/:id`            | Bearer | same as POST | `income` |
| DELETE | `/api/incomes/:id`            | Bearer | — | 204 |
| DELETE | `/api/accounts/:id/balances/:date` | Bearer | — | `account`; 409 for its only balance |
| GET    | `/api/admin/users`            | Admin | query: `page, pageSize, search, role` | `{ items, total, page, pageSize }` |
| GET    | `/api/admin/users/:id`        | Admin | —                 | `user`            |
| PATCH  | `/api/admin/users/:id/role`   | Admin | `{ role }`        | `user`            |
| DELETE | `/api/admin/users/:id`        | Admin | —                 | 204               |

`user` is `{ id, name, email, role, createdAt }`. `expense` is `{ id, title, amount, category: { id, name, icon, color }, date, note, createdAt }`;
`category` is `{ id, name, icon, color, isDefault, expenseCount }`. Built-in categories have readable ids (`food`, …, `other`)
and `user_id` NULL; custom ones are UUIDs owned by one user;
`date` is a calendar date `YYYY-MM-DD`, `amount` is stored as exact `DECIMAL(12,2)`. Expenses are always scoped to the signed-in user. Roles: `user` (default) and `admin`.

**Conditions (`where`, `match`)** narrow both the expense list and the summary (previous period included), so a filtered
dashboard and the list behind it agree. Each `where` is `field.operator.value`, repeatable, max 10; `match=all` (default) or `any`:
`amount` eq/ne/gt/gte/lt/lte/between (`100,500`) · `category` in/nin (comma-separated ids) · `title` contains/ncontains/eq/ne ·
`note` contains/ncontains/empty/nempty. Parsing and SQL live in `modules/expenses/expense.conditions.ts`; text matching is
case-insensitive and `%`/`_` are literal. Bad conditions are a 422 saying what's wrong.

**Subscriptions** (`modules/subscriptions/`): `next_due_date` points at the next unpaid bill. Pay/skip move it on with
a conditional update (only if it still points at that bill), so a bill is never handled twice; pay also inserts the
expense in the same transaction, linked by `expenses.subscription_id` + `due_date` (unique). `billing_day` keeps the
anchor (31st → 28 Feb → 31 Mar, see `billing.ts`). Undo steps back one bill but never before `start_date`, which
editing the date or interval resets. Nothing runs on a timer: what's due is worked out when you look.

**Loans** (`modules/loans/`): fixed-rate loans repaid in monthly EMIs. Only the terms are stored (principal, rate,
tenure, EMI, first EMI date); the schedule, outstanding balance and interest are calculated on read by
`amortization.ts` (in paise, interest rounded monthly, the last EMI clears what's left; the frontend has a copy for the
schedule and form preview). `next_due_date` works like a subscription's: EMIs before it are paid, those before
`start_date` outside the app ("EMIs already paid" when it was added). Pay/undo use the same conditional update +
transaction, linked by `expenses.loan_id` + `due_date` (unique). A loan is repaid once the pointer passes the last EMI.
Optional `disbursed_amount` is the part of the sanctioned `principal` paid out so far; when set, the schedule, EMI and
interest are worked out on it (`amountLent`), and `undisbursed` = principal − disbursed.

**Flexi loans** (`kind = 'flexi'`, arithmetic in `flexi.ts`, mirrored in the frontend): `principal` is a limit to
withdraw from and repay into at any time. What is owed is a ledger, `loan_movements`: `opening` (owed when tracking
started, dated the start of the current due period), `withdrawal` (into an account), `repayment` (from one; not an
expense) and `principal` (the part of a due paid beyond its interest, dated and keyed by its due date so undo removes
it). Each due = interest on each day's closing outstanding since the previous due (rate ÷ days in the year, 366
in a leap year; rounded to the rupee). The first `interest_only_months` dues are interest only (hybrid); after that a
fixed EMI repays what is owed by the last due (worked out on what was owed when that phase began, and again after any
withdrawal or repayment), and the due's principal = EMI − interest. The limit stays whole through the interest-only
months, then falls with each due by the same share of the limit as the principal paid is of what was owed, and is 0
after the last due. This matches the lender's repayment schedule (Bajaj Finance RPS) to the rupee. "Mark paid"
records the whole amount as an expense, as for EMI loans; 0 is allowed when nothing is due (no expense). Withdrawals and repayments are account flows; net worth uses the ledger for past days.

**Accounts** (`modules/accounts/`): what the user owns (bank, cash, wallet, deposits, retirement, investments, gold,
property, money lent) and owes (credit cards, money borrowed). Balances are **snapshots**, not a ledger:
`account_balances` keeps one balance per account per day, and the latest is the current one. A liability stores what
is owed as a positive number; its type says which side it is on. Net worth (`netWorth.ts`) on any day = latest
balance on or before it of every counted account (not archived by then) − liabilities − what is owed on loans. Loans
come from the loans module: today their `outstanding`, earlier days estimated from the schedule (EMIs due by then,
never more than are paid now); a flexi loan's from its movements.

**Flows** (expenses and incomes with an `account_id`, and `transfers`) move balances between snapshots. Live balance on day D =
the latest balance on or before D + every flow after that balance and up to D. A flow dated the same day as a balance
is decided by when each was saved (`created_at` of the flow vs `updated_at` of the balance): recorded before the balance
was entered, the balance already includes it; recorded after, it adds on top. Assets: an expense lowers the balance, income or a transfer in raises it. Liabilities run the other way: spending on a
card raises what is owed, a transfer into it (paying the bill) lowers it. Net worth uses live balances. Entering a new
balance resets the account; `expected` (the balance before + flows) minus it is what was not recorded. Transfers
aren't spending, so they never show up in expenses or analytics. Deleting an account unlinks its expenses and
income (`ON DELETE SET NULL`) and deletes its transfers. An account's activity (`timeline` in `netWorth.ts`) is worked
out oldest first: each balance entered resets a running balance and reports how far it was from it.

**Income** (`modules/incomes/`): money coming in, optionally into an account. Cash flow on the dashboard = the income
summary for the period − the spending summary's total. **Pays from:** subscriptions and loans keep a default
`account_id`; "Mark paid" uses it unless the request names another account (or `null`). A default account archived
since is ignored (not tracked). `accounts/accountChoice.ts` holds the shared check: one of the user's accounts, open
(an archived one only if the record already had it).

**Admin access:** `requireRole(users, 'admin')` checks the role in the database on every request, so
changes apply immediately. Admins can't demote or delete themselves, and there's always ≥ 1 admin.
Make the first admin from the command line: `npm run admin:promote -- you@example.com`.

Login/register are rate-limited to 20 requests per 15 minutes per IP.

## Deploying on Plesk / cPanel (Node.js / Passenger)

Passenger loads one CommonJS file and doesn't pass `--env-file`, so **`app.cjs`** (keep it!) loads
`.env` and then imports the compiled server from `dist/`.

1. Locally: **`npm run package`**: clean build + `deploy.zip` with only `app.cjs`, `package.json`,
   `package-lock.json`, `dist/`. Never upload an old `dist/`: it may not match the code.
2. Migrations: run `npm run db:migrate` locally (the DB is remote).
3. Upload `deploy.zip` to the application root (Plesk: `httpdocs/Backend`) and extract it there.
4. Plesk → domain → **Node.js**: Node 22, Application root = that folder, Document root = a
   subfolder of it (e.g. `…/Backend/public`), mode Production, **startup file `app.cjs`**.
   Add env vars (`NODE_ENV=production`, `DB_*`, `JWT_SECRET`, `CORS_ORIGIN`, …) there or upload a `.env`.
5. **NPM install**, then **Restart App**. Check `https://<domain>/api/health`.

Errors: Plesk → domain → **Logs**, or run `/opt/plesk/node/22/bin/node app.cjs` in the app folder over SSH.

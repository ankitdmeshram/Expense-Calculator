# Backend Architecture

Node.js + **Express 5** + TypeScript (ESM), **PostgreSQL** via **Prisma 7**, validation with **zod**,
JWT auth, logging with **pino**.

## Run it

```bash
cp .env.example .env          # then set DATABASE_URL and JWT_SECRET
npm install                   # also generates the Prisma client
npm run db:migrate            # create/update tables
npm run dev                   # http://localhost:4000/api (restarts on save)
```

Other scripts: `build`, `start`, `typecheck`, `lint`, `db:studio` (browse data), `db:deploy` (production migrations).

## Folder structure

```
prisma/
├── schema.prisma          # database models
└── migrations/            # generated SQL migrations — commit these
src/
├── server.ts              # entry: connect DB, listen, graceful shutdown
├── app.ts                 # builds the Express app (middleware order lives here)
├── container.ts           # composition root: creates & wires every class
├── config/                # env.ts (zod-validated env), logger.ts
├── db/                    # prisma.ts — the single PrismaClient
├── routes/index.ts        # mounts each module's router under /api
├── middlewares/           # validateBody, authenticate, rate limiters, error handler
├── modules/               # one folder per business domain
│   ├── auth/              # routes → controller → service (+ schemas, token, password)
│   ├── users/             # repository + types
│   └── health/
├── shared/                # AppError, Express type augmentation, utils
└── generated/prisma/      # Prisma client (generated, git-ignored)
```

## Layers (each only calls the one below)

| Layer          | Job                                                    | Must not                          |
| -------------- | ------------------------------------------------------ | --------------------------------- |
| **routes**     | URL + method → middleware chain → controller           | contain logic                     |
| **controller** | read `req`, call a service, write `res`                | contain business rules            |
| **service**    | business rules; throws `AppError`                      | know about `req`/`res` or Prisma  |
| **repository** | database access through Prisma                         | contain business rules            |

- Services depend on **interfaces** (`UserRepository`, `TokenService`, `PasswordService`) passed
  in through the constructor. Only `container.ts` creates the concrete classes, so implementations can
  be swapped (e.g. in-memory fakes in tests) without editing a service.
- Request bodies are validated with zod in `validateBody(schema)` before the controller runs.
- Express 5 forwards errors from async handlers automatically: just `throw`.
- All errors come back as `{ message, code, details? }`. Throw `AppError.*` for expected errors;
  anything else is logged and returned as a generic 500.

## Adding a module (e.g. expenses)

1. Add the model to `prisma/schema.prisma`, then run `npm run db:migrate -- --name add_expenses`.
2. Create `modules/expenses/`: `expense.schemas.ts`, `expense.repository.ts` (interface + Prisma class),
   `expense.service.ts`, `expense.controller.ts`, `expense.routes.ts`.
3. Wire the classes in `container.ts` and mount the router in `routes/index.ts`.

## API

| Method | Path                 | Auth   | Body                        | Response          |
| ------ | -------------------- | ------ | --------------------------- | ----------------- |
| GET    | `/api/health`        | —      | —                           | `{ status, database }` |
| POST   | `/api/auth/register` | —      | `{ name, email, password }` | 201 `{ user, token }` |
| POST   | `/api/auth/login`    | —      | `{ email, password }`       | `{ user, token }` |
| GET    | `/api/auth/me`       | Bearer | —                           | `user`            |
| POST   | `/api/auth/logout`   | Bearer | —                           | 204               |

Login/register are rate-limited to 20 requests per 15 minutes per IP.

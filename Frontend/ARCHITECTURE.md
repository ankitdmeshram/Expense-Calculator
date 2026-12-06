# Frontend Architecture

React 19 + TypeScript + Vite, UI built with **MUI v9**, routing with **React Router**,
forms with **react-hook-form + zod**.

## Folder structure

```
src/
├── main.tsx              # Entry point: fonts + <App />
├── app/                  # App shell — wiring only, no UI or business logic
│   ├── App.tsx
│   ├── providers/        # AppProviders: theme (+ future: data cache, auth, i18n)
│   └── router/           # router.tsx (route table), paths.ts (route constants)
├── config/               # env.ts — the only file that reads import.meta.env
├── theme/                # MUI theme: palette, typography, component overrides
├── layouts/              # AppShell (shared frame), MainLayout, AdminLayout, AuthLayout
├── pages/                # One folder per route. Thin: compose features, no logic
├── features/             # Business domains — where most code lives
│   ├── expenses/
│   │   ├── components/   # UI specific to this feature
│   │   ├── hooks/            # useQuery (load + refetch + abort), useDebouncedValue        # State + data hooks (useExpenses, …)
│   │   ├── services/     # API/storage calls for this feature
│   │   ├── types/        # Domain models (Expense, …)
│   │   ├── utils/        # Pure helpers (calculations, grouping)
│   │   └── index.ts      # PUBLIC API — the only file others may import
│   ├── auth/             # login/register, session, route guards (+ schemas/, context/)
│   ├── admin/            # admin-only user management (UsersManager, adminService)
│   ├── dashboard/        # DashboardView: stat cards + ECharts charts (over time, by category, by weekday), analyticsService (HTTP + mock)
│   ├── categories/       # CategoriesView, CategoryFormDialog, CategoryChip/Avatar/Icon, categoryService (HTTP + mock)
│   ├── expenses/         # ExpensesView, ExpenseFormDialog (add/edit), DeleteExpenseDialog, expenseService (HTTP + mock)
│   └── dashboard/        # same shape
├── services/
│   ├── http/             # httpClient: fetch wrapper, adds Bearer token, HttpError
│   └── storage/          # tokenStorage (localStorage)
└── shared/               # Reusable, domain-agnostic building blocks
    ├── components/       # PageHeader, EChart (the only ECharts wrapper), …
    ├── hooks/
    ├── utils/            # formatCurrency, …
    ├── constants/
    └── types/            # ID, ISODateString, Paginated<T>
```

## Rules

1. **Dependency direction** — imports only flow downward:
   `app → layouts/pages → features → services/shared/theme/config`.
   `shared` never imports from `features`; a feature never imports from `pages`.
2. **Features are isolated.** Import a feature only via its `index.ts`
   (`import { Expense } from '@/features/expenses'`), never its internals.
   If two features need the same thing, move it to `shared/`.
3. **Pages are thin.** A page arranges feature components; logic lives in feature hooks/services.
4. **Components don't fetch.** Components → hooks → services → `httpClient`.
5. **Styling** goes through the theme (`theme/`) and the `sx` prop. Use theme tokens
   (`'primary.main'`, `spacing`) — no hard-coded colors in components.
6. **Absolute imports** with `@/` (configured in `vite.config.ts` + `tsconfig.app.json`).
7. **Route strings** live in `app/router/paths.ts`; pages are lazy-loaded in `router.tsx`.
8. **Charts** use Apache ECharts only through `shared/components/EChart`. Register new chart
   types/components in `EChart/echarts.ts` (tree-shaken: unregistered pieces aren't bundled).
   Build `option` with `useMemo`, take colours from `useChartTheme()` (canvas can't read CSS vars),
   and escape user text in HTML tooltips.

## Adding things

- **New page:** create `pages/XPage/{XPage.tsx,index.ts}`, add a path in `paths.ts`,
  a route in `router.tsx`, and (optionally) a nav item in `layouts/MainLayout/navigation.ts`.
- **New feature:** copy the `features/<name>/` shape and export its public API from `index.ts`.

## Auth

- `features/auth/services/authService.types.ts` defines the `AuthService` interface.
  `httpAuthService` calls the backend; `mockAuthService` keeps users in localStorage for development.
  `VITE_USE_MOCK_API` picks which one is used:
  - `.env.development` (`npm run dev`): real backend at `http://localhost:4000/api`
  - `.env.production` (`npm run build`): mock, until the backend is deployed
  - put personal overrides in `.env.local` / `.env.development.local` (git-ignored)
- `AuthProvider` holds `{ user, status }` and restores the session from the stored token on load.
- Routes: `<GuestOnly>` wraps login/register, `<RequireAuth>` wraps everything private.
  After login the user is returned to the page they originally tried to open.
- Form rules live in `features/auth/schemas/auth.schemas.ts` (zod).

**Backend endpoints the HTTP service expects**

| Method | Path             | Body                        | Response            |
| ------ | ---------------- | --------------------------- | ------------------- |
| POST   | `/auth/register` | `{ name, email, password }` | `{ user, token }`   |
| POST   | `/auth/login`    | `{ email, password }`       | `{ user, token }`   |
| GET    | `/auth/me`       | — (Bearer token)            | `user`              |
| POST   | `/auth/logout`   | — (Bearer token)            | 204                 |

`user` is `{ id, name, email }`. Errors should return JSON `{ message }`; it is shown in the form.

## Roles & the admin area

- `user.role` is `'user' | 'admin'` (from `/auth/me`).
- **Admin UI lives only under `/admin/*`**, in `AdminLayout` with its own navigation
  (`layouts/AdminLayout/navigation.ts`). The main app navigation (`layouts/MainLayout/navigation.ts`)
  never contains admin items.
- Both layouts are the same `AppShell` with different `nav`; `AdminLayout` adds an "Admin" badge.
- `/admin` is wrapped once in `<RequireRole roles={['admin']} />`; non-admins are sent to `/`.
  `/admin` itself redirects to `/admin/users`.
- The only admin link outside `/admin` is "Admin panel" in the account menu, shown to admins only.
- **Adding an admin page:** create `pages/AdminXPage`, add `paths.adminX = '/admin/x'`, add the route
  under the admin block in `router.tsx`, and an item in `AdminLayout/navigation.ts`.
- UI checks only hide things; the backend checks the role on every `/api/admin` call.

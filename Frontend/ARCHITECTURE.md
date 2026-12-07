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
│   ├── dashboard/        # DashboardView: stat cards + ECharts charts, analyticsService. Cards, bars, categories link to the filtered Expenses list; recent rows open the edit dialog; UpcomingPaymentsCard merges subscription bills and loan EMIs; NetWorthCard comes from accounts, CashFlowCard from income
│   ├── income/           # IncomeView (period + source filters, by source, "Add again" a month later), IncomeFormDialog, incomeService, CashFlowCard (dashboard)
│   ├── subscriptions/    # SubscriptionsView, useBillActions (pay/skip/undo + Undo snackbar), subscriptionService; a default "Pays from" account
│   ├── accounts/         # AccountsView (net worth, trend, what you own/owe incl. loans), UpdateBalancesDialog (all balances on one date, prefilled with live balances, shows what's unrecorded), AccountHistoryDialog (one timeline: expenses, income, transfers, balances entered, with the running balance; plus the balances table), TransferDialog (move money, pay a card bill), transferService, useAccountOptions (open accounts for "Paid from" / "Received in" in forms; pages pass them down, since expenses, income, subscriptions and loans must not import accounts), NetWorthCard (dashboard)
│   ├── loans/            # LoansView, LoanFormDialog (Regular EMIs | Flexi; live EMI + preview), LoanScheduleDialog, useEmiActions, amortization + flexi (copies of the backend's); a default "EMIs paid from" account. Flexi loans: FlexiStatementDialog (movements), FlexiMoveDialog (withdraw / repay), flexi card and row variants; `monthlyPayment(loan)` is the EMI or a flexi loan's next due
│   ├── categories/       # CategoriesView, CategoryFormDialog, CategoryChip/Avatar/Icon, categoryService (HTTP + mock)
│   ├── expenses/         # ExpensesView (category + period filters, kept in the URL: ?category=&from=&to=; build links with expenseFiltersSearch), ExpenseFormDialog (add/edit; optional "Paid from" account, given as `accounts` by the page because expenses can't import accounts (accounts → loans → expenses), and the last one used is remembered), DeleteExpenseDialog, expenseService
│   └── dashboard/        # same shape
├── services/
│   ├── http/             # httpClient: fetch wrapper, adds Bearer token, HttpError
│   └── storage/          # tokenStorage (localStorage)
└── shared/               # Reusable, domain-agnostic building blocks
    ├── components/       # PageHeader, SummaryCard, EChart (the only ECharts wrapper), PeriodSelect (preset periods + custom range dialog), AccountSelect (pick an account or none; `AccountOption`, `withAccount`), …
    ├── hooks/
    ├── utils/            # formatCurrency, dateRange (calendar-date helpers), dueDates (monthly schedules, "in 3 days"), …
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

## Filters (conditions)

The dashboard and the Expenses page share one filter: conditions like "Amount > ₹500" or "Title contains uber",
combined with match all/any. It lives in the expenses feature (`features/expenses/conditions/`: model, URL format,
`ConditionsBar` + `ConditionDialog`) and mirrors the backend's `where`/`match` parameters exactly. The URL holds it
(`?where=amount.gt.500&where=title.contains.uber&match=any`), so dashboard links carry it to the list. To add a field
or operator, change both `conditions.ts` here and `expense.conditions.ts` in the backend.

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

## PWA (installable app)

Set up with `vite-plugin-pwa` in `vite.config.ts` (manifest, icons, Workbox service worker).

- **Cached:** the app shell only (HTML, JS, CSS, icons), so the app installs, starts instantly and opens offline.
  Fonts are cached on first use. **API responses are never cached** — they are private per user.
- **Updates:** `registerType: 'prompt'`. After a deploy, open apps show "A new version is available — Reload"
  (`src/app/pwa/PwaUpdatePrompt.tsx`); nothing reloads by itself. Open apps also check for updates hourly.
- **Offline:** `src/app/pwa/OfflineNotice.tsx` shows a notice while the device has no connection.
- **Install:** "Install app" in the account menu (`src/services/pwa/installPrompt.ts`).
  Chrome/Edge/Android: opens the browser's install dialog. iPhone/iPad (no install dialog for websites):
  opens the Share → Add to Home Screen steps (`shared/components/IosInstallDialog`), and a one-time
  banner suggests it (`layouts/AppShell/IosInstallBanner.tsx`; "Not now" hides it for 30 days).
- **Status bar:** `<meta name="theme-color">` matches the top bar and follows the in-app light/dark toggle
  (`src/app/pwa/ThemeColorSync.tsx`). iOS tags in `index.html`: standalone window, normal status bar,
  Home Screen name "Expenses".
- **Icons:** `public/pwa-192x192.png`, `pwa-512x512.png`, `maskable-icon-512x512.png`, `apple-touch-icon.png`,
  all drawn from the logo (`shared/components/Logo`, `public/favicon.svg`).
- **Hosting:** `public/_headers` keeps `sw.js` and the manifest uncached. The service worker is off in
  `npm run dev`; test it with `npm run build && npm run preview`.

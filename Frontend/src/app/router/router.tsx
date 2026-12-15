import { createBrowserRouter } from 'react-router';
import { GuestOnly, RequireAuth, RequireRole } from '@/features/auth';
import { AdminLayout } from '@/layouts/AdminLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { MainLayout } from '@/layouts/MainLayout';
import { paths } from './paths';

/** Pages are lazy-loaded so each one becomes its own bundle chunk. */
export const router = createBrowserRouter([
  // Public pages: only for signed-out users.
  {
    element: <GuestOnly />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: paths.login, lazy: async () => ({ Component: (await import('@/pages/LoginPage')).default }) },
          { path: paths.register, lazy: async () => ({ Component: (await import('@/pages/RegisterPage')).default }) },
        ],
      },
    ],
  },
  // Private pages: require a signed-in user.
  {
    element: <RequireAuth />,
    children: [
      {
        element: <MainLayout />,
        children: [
          { path: paths.dashboard, lazy: async () => ({ Component: (await import('@/pages/DashboardPage')).default }) },
          { path: paths.expenses, lazy: async () => ({ Component: (await import('@/pages/ExpensesPage')).default }) },
          { path: paths.income, lazy: async () => ({ Component: (await import('@/pages/IncomePage')).default }) },
          {
            path: paths.categories,
            lazy: async () => ({ Component: (await import('@/pages/CategoriesPage')).default }),
          },
          {
            path: paths.subscriptions,
            lazy: async () => ({ Component: (await import('@/pages/SubscriptionsPage')).default }),
          },
          { path: paths.bills, lazy: async () => ({ Component: (await import('@/pages/BillsPage')).default }) },
          { path: paths.loans, lazy: async () => ({ Component: (await import('@/pages/LoansPage')).default }) },
          {
            path: paths.accounts,
            lazy: async () => ({ Component: (await import('@/pages/AccountsPage')).default }),
          },
        ],
      },
      // Admin area: everything under /admin, admins only, with its own layout and navigation.
      {
        path: paths.admin,
        element: <RequireRole roles={['admin']} />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              {
                index: true,
                lazy: async () => ({ Component: (await import('@/pages/AdminDashboardPage')).default }),
              },
              {
                path: paths.adminUsers,
                lazy: async () => ({ Component: (await import('@/pages/AdminUsersPage')).default }),
              },
              {
                path: paths.adminAuditLog,
                lazy: async () => ({ Component: (await import('@/pages/AdminAuditLogPage')).default }),
              },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', lazy: async () => ({ Component: (await import('@/pages/NotFoundPage')).default }) },
]);

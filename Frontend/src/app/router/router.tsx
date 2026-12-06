import { createBrowserRouter } from 'react-router';
import { GuestOnly, RequireAuth } from '@/features/auth';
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
        ],
      },
    ],
  },
  { path: '*', lazy: async () => ({ Component: (await import('@/pages/NotFoundPage')).default }) },
]);

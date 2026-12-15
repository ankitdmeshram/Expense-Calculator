/** All route paths live here so links never hard-code strings. */
export const paths = {
  dashboard: '/',
  expenses: '/expenses',
  income: '/income',
  categories: '/categories',
  subscriptions: '/subscriptions',
  bills: '/bills',
  loans: '/loans',
  accounts: '/accounts',
  login: '/login',
  register: '/register',
  admin: '/admin',
  adminUsers: '/admin/users',
  adminAuditLog: '/admin/audit-log',
} as const;

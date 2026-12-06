/**
 * Single place to read environment variables.
 * Never read `import.meta.env` anywhere else in the app.
 */
export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api',
  appName: import.meta.env.VITE_APP_NAME ?? 'Expense Analyzer',
  /** Use in-browser mock services instead of the real backend. On until the backend exists. */
  useMockApi: (import.meta.env.VITE_USE_MOCK_API ?? 'true') === 'true',
  isDev: import.meta.env.DEV,
} as const;

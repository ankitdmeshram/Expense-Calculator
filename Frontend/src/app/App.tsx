import { RouterProvider } from 'react-router/dom';
import { AppProviders } from './providers/AppProviders';
import { OfflineNotice, PwaUpdatePrompt, ThemeColorSync } from './pwa';
import { router } from './router/router';

export function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
      <PwaUpdatePrompt />
      <OfflineNotice />
      <ThemeColorSync />
    </AppProviders>
  );
}

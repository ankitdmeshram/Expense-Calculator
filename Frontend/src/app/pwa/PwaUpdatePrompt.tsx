import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import { useRegisterSW } from 'virtual:pwa-register/react';

/** How often an open app checks the server for a new version. */
const UPDATE_CHECK_MS = 60 * 60 * 1000;

/**
 * Registers the service worker and tells the user about it:
 * - "Ready to work offline" once, after the first install;
 * - "New version available — Reload" after a deploy. Nothing reloads on its own, so a half-filled
 *   form is never lost.
 */
export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      setInterval(() => {
        // Skip while offline or mid-install; the next tick tries again.
        if (navigator.onLine && !registration.installing) void registration.update();
      }, UPDATE_CHECK_MS);
    },
    onRegisterError(error) {
      console.error('Service worker registration failed', error);
    },
  });

  return (
    <>
      <Snackbar open={needRefresh} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert
          severity="info"
          variant="filled"
          onClose={() => setNeedRefresh(false)}
          action={
            <Button color="inherit" size="small" onClick={() => void updateServiceWorker(true)}>
              Reload
            </Button>
          }
        >
          A new version of the app is available.
        </Alert>
      </Snackbar>
      <Snackbar
        open={offlineReady}
        autoHideDuration={4000}
        onClose={() => setOfflineReady(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setOfflineReady(false)}>
          The app is installed on this device and opens even without internet.
        </Alert>
      </Snackbar>
    </>
  );
}

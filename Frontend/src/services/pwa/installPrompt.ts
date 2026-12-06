import { useSyncExternalStore } from 'react';

/**
 * "Install app" support. Chrome/Edge/Android fire `beforeinstallprompt` once, often before React
 * has rendered, so we listen from module load (imported in main.tsx) and keep the event until
 * the user asks to install. Safari/iOS never fire it: there, people use Share → Add to Home Screen.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // we show our own "Install app" entry instead of the mini-infobar
    deferred = event as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

/** Shows the browser's install dialog. True if the user accepted. */
async function install(): Promise<boolean> {
  const event = deferred;
  if (!event) return false;
  deferred = null; // the event can be used only once
  notify();
  await event.prompt();
  return (await event.userChoice).outcome === 'accepted';
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** True when running as the installed app (its own window), not in a browser tab. */
export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** iPhone, iPad or iPod. iPadOS reports itself as a Mac, so also check for a touch screen. */
export const isIosDevice = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/**
 * - `canInstall`: the browser can show its own install dialog (Chrome, Edge, Android) → call `install()`.
 * - `needsManualInstall`: iPhone/iPad, not installed yet. Apple has no install dialog for websites,
 *   so show the "Share → Add to Home Screen" steps instead.
 */
export function useInstallPrompt() {
  const canInstall = useSyncExternalStore(
    subscribe,
    () => deferred !== null,
    () => false,
  );
  const needsManualInstall = typeof window !== 'undefined' && isIosDevice() && !isStandalone();
  return { canInstall, needsManualInstall, install };
}

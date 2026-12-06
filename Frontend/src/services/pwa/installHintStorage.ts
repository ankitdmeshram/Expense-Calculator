const KEY = 'ea.pwa.iosHintDismissedAt';
/** After "Not now", the install banner stays hidden this long. */
const SNOOZE_MS = 30 * 24 * 60 * 60 * 1000;

/** Remembers when the iPhone "install the app" banner was dismissed. */
export const installHintStorage = {
  isSnoozed: (now = Date.now()): boolean => {
    const at = Number(localStorage.getItem(KEY));
    return Number.isFinite(at) && at > 0 && now - at < SNOOZE_MS;
  },
  snooze: (now = Date.now()): void => localStorage.setItem(KEY, String(now)),
};

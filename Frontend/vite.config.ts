import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const APP_NAME = 'Expense Tracker';
/**
 * The light page background (theme `background.default`). Android paints the installed app's bottom
 * navigation bar (and launch/task-switcher chrome) with the manifest `theme_color`, so a brand colour
 * there shows as a coloured strip under the page. The status bar at the top follows
 * <meta name="theme-color"> instead (index.html + src/app/pwa/ThemeColorSync.tsx).
 */
const PAGE_BACKGROUND = '#F5F7FB';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Installable PWA: web app manifest + a Workbox service worker that caches the app itself
    // (HTML, JS, CSS, icons) so it starts instantly and opens offline. https://vite-pwa-org.netlify.app/
    VitePWA({
      // New versions wait for the user ("Reload" prompt, see src/app/pwa) instead of swapping mid-task.
      registerType: 'prompt',
      // apple-touch-icon.png and favicon.svg are linked from index.html; precache them too.
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: APP_NAME,
        short_name: 'Expenses',
        description: 'Track your expenses and see where your money goes.',
        lang: 'en-IN',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        theme_color: PAGE_BACKGROUND,
        background_color: PAGE_BACKGROUND, // splash screen behind the icon
        categories: ['finance', 'productivity'],
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Dashboard', url: '/', icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
          { name: 'Expenses', url: '/expenses', icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        // The app shell. Fonts are left out here (Roboto ships many language subsets the browser
        // mostly never needs) and cached at runtime instead, only the ones actually used.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        // Any in-app URL (/expenses, /admin/users, …) opens the cached app offline.
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: ({ request, sameOrigin }) => sameOrigin && request.destination === 'font',
            handler: 'CacheFirst',
            options: {
              cacheName: 'fonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
        // API responses are NEVER cached: they are private, per signed-in user, and must be fresh.
        // (The API is on another origin, which Workbox leaves alone unless a rule matches it.)
      },
      // The service worker is off in `npm run dev` so it never serves stale code while developing.
      // Try it with `npm run build && npm run preview`.
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});

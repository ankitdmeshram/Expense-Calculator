/**
 * Startup file for hosts that start the app with require(), e.g. Plesk / cPanel Node.js
 * (Phusion Passenger). Set "Application startup file" to: app.cjs
 *
 * Needs the compiled `dist/` (npm run build). Loads `.env` if present, then the ESM server.
 * Variables set in the hosting panel take precedence over `.env`.
 * DO NOT DELETE: without it the host cannot start the API.
 */
const fs = require('node:fs');
const path = require('node:path');

const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

import('./dist/server.js').catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});

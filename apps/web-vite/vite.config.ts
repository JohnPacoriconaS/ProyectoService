import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vite';
import proxyConfig from './vite.proxy.config.mjs';

const appRoot = fileURLToPath(new URL('.', import.meta.url));
const sourceRoot = fileURLToPath(new URL('./src/', import.meta.url));

// Reuse the already-tested same-origin proxy rules. Only replace the demo root
// and add this app's React/Tailwind plugins and source alias.
export default defineConfig(
  mergeConfig(proxyConfig, {
    root: appRoot,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': sourceRoot,
      },
    },
    // jsPDF is loaded on demand when exporting reports. Prebundle it so its first
    // browser import does not race Vite's dependency optimizer during development.
    optimizeDeps: {
      include: ['jspdf'],
    },
  }),
);

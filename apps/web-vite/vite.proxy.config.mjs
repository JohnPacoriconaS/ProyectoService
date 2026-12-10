import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

function getApiTarget() {
  const value = process.env.API_PROXY_TARGET ?? 'http://localhost:3001';
  let target;

  try {
    target = new URL(value);
  } catch {
    throw new Error('API_PROXY_TARGET debe ser un origen HTTP(S) válido');
  }

  if (
    !['http:', 'https:'].includes(target.protocol) ||
    target.username ||
    target.password ||
    (target.pathname !== '' && target.pathname !== '/') ||
    target.search ||
    target.hash
  ) {
    throw new Error('API_PROXY_TARGET debe ser un origen HTTP(S), sin credenciales ni path');
  }

  return target.origin;
}

const apiTarget = getApiTarget();

export default defineConfig({
  root: fileURLToPath(new URL('./vite-proxy-example/', import.meta.url)),
  // Vite publica solo variables VITE_*; API_PROXY_TARGET permanece del lado del servidor.
  envPrefix: 'VITE_',
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
    proxy: {
      '^/api(?:/|$)': {
        target: apiTarget,
        changeOrigin: false,
        rewrite: (path) => path.replace(/^\/api(?=\/|$)/, '') || '/',
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyRequest, request) => {
            const upstreamPath = proxyRequest.path?.split('?', 1)[0];
            if (!request.headers.origin && upstreamPath === '/admin-auth/session/csrf') {
              // Browsers omit Origin on same-origin GETs. This fixed dev origin is
              // scoped to the read-only CSRF bootstrap route only.
              proxyRequest.setHeader('Origin', 'http://localhost:5173');
            }
          });
        },
      },
    },
  },
});

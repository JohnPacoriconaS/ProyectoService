import { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { clearSessionMemory } from '../src/features/auth/session-client';

let root: Root;
let container: HTMLDivElement;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('SPA routes', () => {
  beforeEach(() => {
    clearSessionMemory();
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  it('renders the institutional landing at /', async () => {
    window.history.replaceState({}, '', '/');
    await act(async () => {
      root.render(<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>);
    });

    expect(container.textContent).toContain('Cada opinión puede abrir un');
    expect(container.querySelector('a[href="/admin"]')).not.toBeNull();
  });

  it('supports a direct deep link to an admin section and keeps that URL while showing login', async () => {
    window.history.replaceState({}, '', '/admin/reportes');
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/admin-auth/session') return json({ message: 'No session' }, 401);
      if (url.endsWith('/csrf')) return json({ message: 'No session' }, 401);
      return json({}, 401);
    }));

    await act(async () => {
      root.render(<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(window.location.pathname).toBe('/admin/reportes');
    expect(container.textContent).toContain('Iniciar sesión');
  });
});

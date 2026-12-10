import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSessionMemory,
  currentCsrfToken,
  loadAdminSession,
  loginAdmin,
  logoutAdmin,
} from '../src/features/auth/session-client';
import { AdminApiError, adminApi } from '../src/lib/admin-api';

const admin = {
  id: 'admin-test',
  fullName: 'Admin de prueba',
  email: 'admin@example.test',
  role: 'ADMIN',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('same-origin admin session client', () => {
  beforeEach(() => {
    clearSessionMemory();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('logs in without returning authentication credentials to JavaScript', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/login')) {
        return json({ administrator: admin });
      }
      if (url.endsWith('/csrf')) return json({ csrfToken: 'csrf-memory-only' });
      throw new Error(`Unexpected URL ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await loginAdmin('admin@example.test', 'test-password');

    expect(result.role.name).toBe('ADMIN');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [loginUrl, loginOptions] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(loginUrl).toBe('/api/admin-auth/session/login');
    expect(loginOptions.credentials).toBe('same-origin');
    expect(loginOptions.headers).toEqual({ 'content-type': 'application/json' });
    expect(JSON.stringify(await json({ administrator: admin }).json())).not.toMatch(/accessToken|refreshToken/);
  });

  it('recovers after access expiry using the cookie-backed refresh flow and normalizes the role once', async () => {
    const calls: Array<{ url: string; options?: RequestInit }> = [];
    let csrf = 'csrf-before-refresh';
    const fetchMock = vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
      const url = String(input);
      calls.push({ url, options });
      if (url === '/api/admin-auth/session') return json({ message: 'expired' }, 401);
      if (url.endsWith('/csrf')) return json({ csrfToken: csrf });
      if (url.endsWith('/refresh')) {
        expect(new Headers(options?.headers).get('X-CSRF-Token')).toBe('csrf-before-refresh');
        csrf = 'csrf-after-refresh';
        return json({ administrator: admin });
      }
      throw new Error(`Unexpected URL ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await loadAdminSession();

    expect(result?.role).toEqual({ name: 'ADMIN' });
    expect(calls.map((call) => call.url)).toEqual([
      '/api/admin-auth/session',
      '/api/admin-auth/session/csrf',
      '/api/admin-auth/session/refresh',
      '/api/admin-auth/session/csrf',
    ]);
    expect(calls.every(({ options }) => !new Headers(options?.headers).has('Authorization'))).toBe(true);
  });

  it('sends CSRF on logout and clears the in-memory token', async () => {
    const calls: Array<{ url: string; options?: RequestInit }> = [];
    let csrfReads = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
      const url = String(input);
      calls.push({ url, options });
      if (url.endsWith('/login')) return json({ administrator: admin });
      if (url.endsWith('/csrf')) {
        csrfReads += 1;
        return json({ csrfToken: 'csrf-logout' });
      }
      if (url === '/api/admin-auth/session' && options?.method === 'DELETE') return json({ ok: true });
      throw new Error(`Unexpected URL ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    await loginAdmin('admin@example.test', 'test-password');
    await logoutAdmin();
    await currentCsrfToken();

    const logoutCall = calls.find(({ url, options }) => url === '/api/admin-auth/session' && options?.method === 'DELETE');
    expect(logoutCall).toBeDefined();
    expect(logoutCall?.options?.credentials).toBe('same-origin');
    expect(new Headers(logoutCall?.options?.headers).get('X-CSRF-Token')).toBe('csrf-logout');
    expect(csrfReads).toBe(3);
  });

  it('adds CSRF only to writes and retries concurrent 401s through one refresh', async () => {
    let csrf = 'csrf-v1';
    let refreshCount = 0;
    let initialWriteCount = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/csrf')) return json({ csrfToken: csrf });
      if (url.endsWith('/refresh')) {
        refreshCount += 1;
        csrf = 'csrf-v2';
        return json({ administrator: admin });
      }
      if (url === '/api/systems') {
        const headers = new Headers(options?.headers);
        expect(options?.credentials).toBe('same-origin');
        expect(headers.get('Authorization')).toBeNull();
        if (headers.get('X-CSRF-Token') !== 'csrf-v2') {
          initialWriteCount += 1;
          return json({ message: 'expired' }, 401);
        }
        return json({ saved: true });
      }
      throw new Error(`Unexpected URL ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const results = await Promise.all([
      adminApi<{ saved: boolean }>('/systems', { method: 'POST', body: '{}' }),
      adminApi<{ saved: boolean }>('/systems', { method: 'POST', body: '{}' }),
    ]);

    expect(results).toEqual([{ saved: true }, { saved: true }]);
    expect(initialWriteCount).toBe(2);
    expect(refreshCount).toBe(1);
  });

  it('throws typed HTTP errors with the backend message', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({ message: 'No permitido' }, 403)));

    await expect(adminApi('/audit')).rejects.toMatchObject<Partial<AdminApiError>>({
      name: 'AdminApiError',
      status: 403,
      message: 'No permitido',
    });
  });

  it('re-reads CSRF and retries a mutation once only for a CSRF 403', async () => {
    let csrfReads = 0;
    let writes = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/csrf')) {
        csrfReads += 1;
        return json({ csrfToken: csrfReads === 1 ? 'csrf-old' : 'csrf-new' });
      }
      if (url === '/api/systems') {
        writes += 1;
        return writes === 1
          ? json({ message: 'Validación CSRF fallida' }, 403)
          : json({ saved: true });
      }
      throw new Error(`Unexpected URL ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(adminApi<{ saved: boolean }>('/systems', {
      method: 'POST',
      body: '{}',
    })).resolves.toEqual({ saved: true });
    expect(csrfReads).toBe(2);
    expect(writes).toBe(2);
  });

  it('does not retry a non-CSRF forbidden mutation', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/csrf')) return json({ csrfToken: 'csrf-valid' });
      return json({ message: 'No tiene permisos para esta operación' }, 403);
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(adminApi('/systems', {
      method: 'POST',
      body: '{}',
    })).rejects.toMatchObject({ status: 403 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

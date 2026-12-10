import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuditView } from '../src/features/admin/views/audit';

let root: Root;
let container: HTMLDivElement;

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
}

describe('audit detail HTTP flow', () => {
  beforeEach(() => {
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

  it('loads an event detail through its existing API endpoint', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/audit?page=1&limit=15') {
        return json({ data: [{
          id: 'audit-1', createdAt: '2026-12-07T12:00:00.000Z', action: 'UPDATE',
          entity: 'System', entityId: 'system-1', description: 'Sistema actualizado',
          admin: { fullName: 'Admin de prueba', email: 'admin@example.test' },
        }], pagination: { page: 1, limit: 15, total: 1, totalPages: 1 } });
      }
      if (url === '/api/audit/audit-1') {
        return json({
          id: 'audit-1', createdAt: '2026-12-07T12:00:00.000Z', action: 'UPDATE',
          entity: 'System', entityId: 'system-1', description: 'Sistema actualizado',
          admin: { fullName: 'Admin de prueba', email: 'admin@example.test' },
        });
      }
      throw new Error(`Unexpected URL ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    await act(async () => {
      root.render(<AuditView />);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    const details = [...container.querySelectorAll('button')].find((button) => button.textContent?.includes('Ver detalle'));
    expect(details).toBeDefined();
    await act(async () => {
      details?.click();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(document.body.textContent).toContain('Detalle del evento');
    expect(document.body.textContent).toContain('system-1');
    expect(document.body.textContent).toContain('admin@example.test');
    expect(fetchMock).toHaveBeenCalledWith('/api/audit/audit-1', expect.objectContaining({
      credentials: 'same-origin',
      cache: 'no-store',
    }));
  });
});

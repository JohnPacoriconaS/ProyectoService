import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SystemsView } from '../src/features/admin/views/systems';

let root: Root;
let container: HTMLDivElement;

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
}

describe('system detail HTTP flow', () => {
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

  it('loads system details through GET /systems/:id', async () => {
    const system = {
      id: 'system-1', name: 'Biblioteca', code: 'BIB', description: 'Servicio de consulta',
      baseUrl: 'https://library.example.test', active: true, createdAt: '2026-12-01T12:00:00.000Z',
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/systems?page=1&limit=25') {
        return json({ data: [system], pagination: { page: 1, limit: 25, total: 1, totalPages: 1 } });
      }
      if (url === '/api/systems/system-1') return json(system);
      throw new Error(`Unexpected URL ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    await act(async () => {
      root.render(<SystemsView onToast={vi.fn()} />);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    const details = container.querySelector<HTMLButtonElement>('[aria-label="Ver detalles de Biblioteca"]');
    expect(details).not.toBeNull();
    await act(async () => {
      details?.click();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(document.body.textContent).toContain('DETALLE DEL SISTEMA');
    expect(document.body.textContent).toContain('Servicio de consulta');
    expect(fetchMock).toHaveBeenCalledWith('/api/systems/system-1', expect.objectContaining({
      credentials: 'same-origin',
      cache: 'no-store',
    }));
  });
});

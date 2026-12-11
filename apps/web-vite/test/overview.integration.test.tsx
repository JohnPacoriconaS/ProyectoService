import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OverviewView } from '../src/features/admin/views/overview';

let root: Root;
let container: HTMLDivElement;

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

describe('overview dashboard API integration', () => {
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

  it('loads aggregate data and recent activity from the backend routes', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/reports/overview') {
        return json({ users: 3, systems: 1, evaluations: 2, averageRating: 4.5 });
      }
      if (url === '/api/reports/systems') return json([]);
      if (url === '/api/reports/ratings') {
        return json([1, 2, 3, 4, 5].map((rating) => ({ rating, total: rating === 5 ? 2 : 0 })));
      }
      if (url === '/api/integrations?page=1&limit=1') {
        return json({ data: [], pagination: { page: 1, limit: 1, total: 4, totalPages: 4 } });
      }
      if (url === '/api/evaluations/admin-history?page=1&limit=5') {
        return json({ data: [{
          id: 'recent-evaluation',
          rating: 5,
          comment: 'Atencion clara',
          answeredAt: '2026-12-07T12:00:00.000Z',
          evaluation: {
            user: { externalUserId: 'EXTERNAL-001', fullName: 'María Pérez' },
            system: { id: 'system-1', name: 'Biblioteca', code: 'BIB' },
          },
        }], pagination: { page: 1, limit: 5, total: 1, totalPages: 1 } });
      }
      if (url === '/api/audit?page=1&limit=5') {
        return json({ data: [{
          id: 'audit-entry',
          createdAt: '2026-12-07T12:00:00.000Z',
          action: 'UPDATE',
          entity: 'WidgetConfiguration',
          description: 'Configuración actualizada',
          admin: { fullName: 'Administradora' },
        }] });
      }
      throw new Error(`Unexpected URL ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    await act(async () => {
      root.render(<OverviewView setView={vi.fn()} />);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(container.textContent).toContain('Actividad reciente');
    expect(container.textContent).toContain('Administradora');
    expect(container.textContent).toContain('Integraciones');
    expect(container.textContent).toContain('Evaluaciones recientes');
    expect(container.textContent).toContain('Biblioteca');
    expect(container.textContent).toContain('EXTERNAL-001');
    expect(container.textContent).toContain('María Pérez');
    expect(container.textContent).toContain('Configuración actualizada');
    expect(fetchMock).toHaveBeenCalledWith('/api/audit?page=1&limit=5', expect.objectContaining({
      credentials: 'same-origin',
      cache: 'no-store',
    }));
  });
});

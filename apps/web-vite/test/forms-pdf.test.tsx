import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CreateIntegrationSchema,
  CreateSystemSchema,
  UpdateWidgetConfigurationSchema,
} from '@satisfaccion/schemas';
import { ReportsView } from '../src/features/admin/views/reports';

let root: Root;
let container: HTMLDivElement;

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

describe('shared form schemas and report PDF export', () => {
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

  it('applies the shared Zod normalization and rejects invalid form payloads', () => {
    expect(CreateSystemSchema.parse({ name: 'Biblioteca', code: 'biblio' }).code).toBe('BIBLIO');
    expect(CreateSystemSchema.safeParse({ name: 'x', code: 'b' }).success).toBe(false);
    expect(CreateIntegrationSchema.parse({ allowedOrigins: ['https://client.example/path'] }).allowedOrigins)
      .toEqual(['https://client.example']);
    expect(UpdateWidgetConfigurationSchema.safeParse({}).success).toBe(false);
  });

  it('builds and opens a PDF preview from the report API response', async () => {
    const report = {
      from: null,
      to: null,
      systemId: null,
      totalEvaluations: 0,
      averageRating: 0,
      previousPeriod: null,
      ratings: [1, 2, 3, 4, 5].map((rating) => ({ rating, total: 0 })),
      systems: [],
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('/api/systems')) {
        return json({ data: [], pagination: { page: 1, limit: 100, total: 0, totalPages: 0 } });
      }
      if (url.startsWith('/api/reports/custom')) return json(report);
      throw new Error(`Unexpected URL ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('Image', class {
      onload: ((event: Event) => void) | null = null;
      onerror: ((event: Event) => void) | null = null;
      naturalWidth = 0;

      set src(_value: string) {
        queueMicrotask(() => this.onerror?.(new Event('error')));
      }
    });
    const createObjectUrl = vi.fn(() => 'blob:report-preview');
    const revokeObjectUrl = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectUrl });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectUrl });

    await act(async () => root.render(<ReportsView theme="light" />));
    await vi.waitFor(() => expect(
      [...container.querySelectorAll('button')].some((button) => button.textContent?.includes('Descargar PDF')),
    ).toBe(true));

    const submit = [...container.querySelectorAll('button')]
      .find((button) => button.textContent?.includes('Descargar PDF'));
    expect(submit).toBeDefined();

    await act(async () => {
      submit?.click();
      await vi.waitFor(() => expect(createObjectUrl).toHaveBeenCalledOnce(), { timeout: 10_000 });
    });

    expect(createObjectUrl).toHaveBeenCalledOnce();
    expect(createObjectUrl.mock.calls[0]?.[0]).toBeInstanceOf(Blob);
    expect(document.body.querySelector('iframe[title="Vista previa del informe PDF"]')).not.toBeNull();
    expect(document.body.textContent).toContain('Confirmar y descargar');
  }, 15_000);

  it('exports CSV from the filtered persisted report endpoint', async () => {
    const report = {
      from: null,
      to: null,
      systemId: null,
      totalEvaluations: 1,
      averageRating: 5,
      previousPeriod: null,
      ratings: [{ rating: 5, total: 1 }],
      systems: [],
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('/api/systems')) return json({ data: [], pagination: { page: 1, limit: 100, total: 0, totalPages: 0 } });
      if (url.startsWith('/api/reports/custom')) return json(report);
      throw new Error(`Unexpected URL ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await act(async () => root.render(<ReportsView theme="light" />));
    await vi.waitFor(() => expect(
      [...container.querySelectorAll('button')].some((button) => button.textContent?.includes('Descargar CSV')),
    ).toBe(true));
    const csvButton = [...container.querySelectorAll('button')].find((button) => button.textContent?.includes('Descargar CSV'));
    expect(csvButton).toBeDefined();
    await act(async () => {
      csvButton?.click();
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/reports/custom?', expect.objectContaining({
      credentials: 'same-origin',
      cache: 'no-store',
    }));
    expect(click).toHaveBeenCalledOnce();
  });
});

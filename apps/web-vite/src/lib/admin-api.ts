import {
  currentCsrfToken,
  refreshAdminSession,
  refreshCsrfToken,
  SessionApiError,
} from '@/features/auth/session-client';

export type PageResult<T> = {
  data: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export class AdminApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'AdminApiError';
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = { message: text };
    }
  }
  if (!response.ok) {
    const detail = payload as { message?: string | string[]; error?: string } | null;
    const message = Array.isArray(detail?.message)
      ? detail.message.join(', ')
      : detail?.message || detail?.error || `Error HTTP ${response.status}`;
    throw new AdminApiError(message, response.status);
  }
  return payload as T;
}

function isMutation(method: string): boolean {
  return !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());
}

async function isCsrfFailure(response: Response): Promise<boolean> {
  if (response.status !== 403) return false;
  try {
    const payload = await response.clone().json() as { message?: unknown };
    const message = Array.isArray(payload?.message)
      ? payload.message.join(', ')
      : typeof payload?.message === 'string'
        ? payload.message
        : '';
    return /csrf/i.test(message);
  } catch {
    return false;
  }
}

export async function adminApi<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `/api/${path.replace(/^\/+/, '')}`;
  const method = (init?.method ?? 'GET').toUpperCase();
  const request = async (csrf?: string) => {
    const headers = new Headers(init?.headers);
    if (init?.body && !(init.body instanceof FormData) && !headers.has('content-type')) {
      headers.set('content-type', 'application/json');
    }
    if (csrf) headers.set('X-CSRF-Token', csrf);
    return fetch(url, {
      ...init,
      method,
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
    });
  };

  let csrf: string | undefined;
  if (isMutation(method)) {
    try {
      csrf = await currentCsrfToken();
    } catch (error) {
      dispatchSessionExpired(error);
      throw error;
    }
  }
  let response = await request(csrf);

  if (response.status === 401 && await refreshAdminSession()) {
    try {
      csrf = isMutation(method) ? await currentCsrfToken() : undefined;
      response = await request(csrf);
    } catch (error) {
      dispatchSessionExpired(error);
      throw error;
    }
  } else if (isMutation(method) && await isCsrfFailure(response)) {
    try {
      // Re-read once to handle CSRF rotation performed in another browser tab.
      const refreshedCsrf = await refreshCsrfToken();
      if (refreshedCsrf !== csrf) response = await request(refreshedCsrf);
    } catch (error) {
      // Keep the original 403 response for the caller.
      dispatchSessionExpired(error);
    }
  }

  try {
    return await parseResponse<T>(response);
  } catch (error) {
    dispatchSessionExpired(error);
    throw error;
  }
}

function dispatchSessionExpired(error: unknown): void {
  if (
    ((error instanceof AdminApiError || error instanceof SessionApiError) && error.status === 401) &&
    typeof window !== 'undefined'
  ) {
    window.dispatchEvent(new Event('satisfaccion:session-expired'));
  }
}

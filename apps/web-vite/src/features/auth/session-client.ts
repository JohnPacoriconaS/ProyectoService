import type { Admin } from '@/features/admin/types';

const SESSION_ROOT = '/api/admin-auth/session';
const CSRF_HEADER = 'X-CSRF-Token';

type SessionResponse = { administrator: unknown };
type AdministratorPayload = Omit<Admin, 'role'> & {
  role: string | { name: string };
};

export class SessionApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'SessionApiError';
  }
}

let csrfToken: string | null = null;
let refreshPromise: Promise<Admin | null> | null = null;

export function normalizeAdministrator(value: unknown): Admin {
  if (!value || typeof value !== 'object') {
    throw new SessionApiError('La respuesta no contiene un administrador válido.', 500);
  }

  const administrator = value as AdministratorPayload;
  if (
    typeof administrator.id !== 'string' ||
    typeof administrator.fullName !== 'string' ||
    typeof administrator.email !== 'string'
  ) {
    throw new SessionApiError('La respuesta del administrador está incompleta.', 500);
  }

  const roleName = typeof administrator.role === 'string'
    ? administrator.role
    : administrator.role?.name;
  if (typeof roleName !== 'string') {
    throw new SessionApiError('La respuesta del administrador no contiene un rol válido.', 500);
  }

  return {
    id: administrator.id,
    fullName: administrator.fullName,
    email: administrator.email,
    role: { name: roleName },
  };
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { message: text };
  }
}

function errorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === 'object' && 'message' in payload) {
    const message = payload.message;
    if (Array.isArray(message)) return message.join(', ');
    if (typeof message === 'string') return message;
  }
  return fallback;
}

async function getCsrfToken(): Promise<string> {
  const response = await fetch(`${SESSION_ROOT}/csrf`, {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
  });
  const payload = await readJson(response);
  if (!response.ok) {
    csrfToken = null;
    throw new SessionApiError(errorMessage(payload, 'No se pudo validar la sesión CSRF.'), response.status);
  }
  if (!payload || typeof payload !== 'object' || !('csrfToken' in payload) || typeof payload.csrfToken !== 'string') {
    csrfToken = null;
    throw new SessionApiError('La respuesta CSRF no contiene un token válido.', 500);
  }
  csrfToken = payload.csrfToken;
  return csrfToken;
}

async function withRefreshLock<T>(operation: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return await navigator.locks.request<Promise<T>>('satisfaccion-admin-refresh', operation);
  }
  return operation();
}

async function rotateSession(): Promise<Admin | null> {
  if (!refreshPromise) {
    refreshPromise = withRefreshLock(async () => {
      let currentCsrf: string;
      try {
        // Always read the cookie-backed value first: another tab may have rotated it.
        currentCsrf = await getCsrfToken();
      } catch {
        return null;
      }

      const sendRefresh = (token: string) => fetch(`${SESSION_ROOT}/refresh`, {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { [CSRF_HEADER]: token },
      });

      let response = await sendRefresh(currentCsrf);
      if (response.status === 403) {
        try {
          currentCsrf = await getCsrfToken();
          response = await sendRefresh(currentCsrf);
        } catch {
          csrfToken = null;
          return null;
        }
      }
      const payload = await readJson(response);
      if (!response.ok) {
        csrfToken = null;
        return null;
      }

      try {
        await getCsrfToken();
        return normalizeAdministrator((payload as SessionResponse | null)?.administrator);
      } catch {
        csrfToken = null;
        return null;
      }
    }).catch(() => null).finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function loadAdminSession(): Promise<Admin | null> {
  let response: Response;
  try {
    response = await fetch(SESSION_ROOT, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });
  } catch {
    return null;
  }

  if (response.status === 401) return rotateSession();
  const payload = await readJson(response);
  if (!response.ok) {
    throw new SessionApiError(errorMessage(payload, 'No se pudo consultar la sesión.'), response.status);
  }

  const administrator = normalizeAdministrator((payload as SessionResponse | null)?.administrator);
  await getCsrfToken();
  return administrator;
}

export async function loginAdmin(email: string, password: string): Promise<Admin> {
  csrfToken = null;
  const response = await fetch(`${SESSION_ROOT}/login`, {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const payload = await readJson(response);
  if (!response.ok) {
    throw new SessionApiError(errorMessage(payload, 'No se pudo iniciar sesión.'), response.status);
  }

  const administrator = normalizeAdministrator((payload as SessionResponse | null)?.administrator);
  // A transient bootstrap failure must not reject a login after the server has
  // already established the HttpOnly session. A later mutation can retry it.
  try {
    await getCsrfToken();
  } catch {
    csrfToken = null;
  }
  return administrator;
}

export async function refreshAdminSession(): Promise<boolean> {
  return Boolean(await rotateSession());
}

export async function logoutAdmin(): Promise<void> {
  try {
    const token = await getCsrfToken();
    const response = await fetch(SESSION_ROOT, {
      method: 'DELETE',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { [CSRF_HEADER]: token },
    });
    const payload = await readJson(response);
    if (!response.ok) {
      throw new SessionApiError(errorMessage(payload, 'No se pudo cerrar la sesión.'), response.status);
    }
  } finally {
    csrfToken = null;
  }
}

export async function currentCsrfToken(): Promise<string> {
  return csrfToken ?? getCsrfToken();
}

export async function refreshCsrfToken(): Promise<string> {
  return getCsrfToken();
}

export function clearSessionMemory(): void {
  csrfToken = null;
}

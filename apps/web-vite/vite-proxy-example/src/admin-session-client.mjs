async function readJson(response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`La solicitud falló con HTTP ${response.status}`);
  }
  return body;
}

export function createAdminSessionClient(fetchImplementation = globalThis.fetch) {
  let csrfToken = null;

  async function fetchCsrfToken() {
    const response = await fetchImplementation('/api/admin-auth/session/csrf', {
      credentials: 'same-origin',
    });
    const body = await readJson(response);
    if (typeof body.csrfToken !== 'string' || body.csrfToken.length === 0) {
      throw new Error('La respuesta no contiene csrfToken.');
    }
    csrfToken = body.csrfToken;
    return true;
  }

  async function getSession() {
    const response = await fetchImplementation('/api/admin-auth/session', {
      credentials: 'same-origin',
    });
    const body = await readJson(response);
    return body.administrator;
  }

  return {
    async login(email, password) {
      csrfToken = null;
      const loginResponse = await fetchImplementation('/api/admin-auth/session/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      await readJson(loginResponse);
      const administrator = await getSession();
      await fetchCsrfToken();
      return administrator;
    },

    async loadSessionAndCsrf() {
      const administrator = await getSession();
      await fetchCsrfToken();
      return administrator;
    },

    async refresh() {
      if (!csrfToken) throw new Error('No hay token CSRF en memoria.');
      const response = await fetchImplementation('/api/admin-auth/session/refresh', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-CSRF-Token': csrfToken },
      });
      const body = await readJson(response);

      // Refresh rotates the CSRF cookie too; discard the old value and fetch the new one.
      csrfToken = null;
      await fetchCsrfToken();
      return body.administrator;
    },

    async writeProbe() {
      if (!csrfToken) throw new Error('No hay token CSRF en memoria.');
      const response = await fetchImplementation('/api/systems', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        // Empty payload is rejected by CreateSystemSchema after the guard, so this probe
        // demonstrates CSRF acceptance without creating or changing application data.
        body: JSON.stringify({}),
      });
      return {
        status: response.status,
        body: await response.json().catch(() => ({})),
      };
    },

    async logout() {
      if (!csrfToken) {
        csrfToken = null;
        throw new Error('No hay token CSRF en memoria para cerrar la sesión.');
      }
      try {
        const response = await fetchImplementation('/api/admin-auth/session', {
          method: 'DELETE',
          credentials: 'same-origin',
          headers: { 'X-CSRF-Token': csrfToken },
        });
        return await readJson(response);
      } finally {
        csrfToken = null;
      }
    },

    hasCsrfToken() {
      return csrfToken !== null;
    },
  };
}

import { expect, test, type Page, type Route } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const appDirectory = fileURLToPath(new URL('..', import.meta.url));
const screenshotsDirectory = resolve(appDirectory, '../../docs/evidencias/frontend');
const administrator = {
  id: 'admin-test',
  fullName: 'Administradora de prueba',
  email: 'admin@example.test',
  role: { name: 'admin' },
};
const systemOneId = '11111111-1111-4111-8111-111111111111';
const systemTwoId = '22222222-2222-4222-8222-222222222222';
const systemOne = {
  id: systemOneId,
  name: 'Biblioteca Central',
  code: 'BIB',
  description: 'Servicio de consulta bibliográfica',
  baseUrl: 'https://biblioteca.example.test',
  active: true,
  createdAt: '2026-12-01T12:00:00.000Z',
};
const systemTwo = {
  id: systemTwoId,
  name: 'Portal Académico',
  code: 'PA',
  description: 'Servicios académicos',
  baseUrl: 'https://portal.example.test',
  active: true,
  createdAt: '2026-12-02T12:00:00.000Z',
};
const integration = {
  id: 'integration-1',
  systemId: systemOneId,
  allowedOrigins: ['https://biblioteca.example.test'],
  active: true,
  createdAt: '2026-12-01T12:00:00.000Z',
  system: { name: systemOne.name, code: systemOne.code },
};
const historyEntry = {
  id: 'history-1',
  rating: 5,
  comment: 'Atención clara',
  answeredAt: '2026-12-05T12:00:00.000Z',
  evaluation: {
    user: { externalUserId: 'TEST-001' },
    system: { id: systemOneId, name: systemOne.name, code: systemOne.code },
  },
};
const report = {
  from: null,
  to: null,
  systemId: null,
  totalEvaluations: 1,
  averageRating: 5,
  previousPeriod: null,
  ratings: [1, 2, 3, 4, 5].map((rating) => ({ rating, total: rating === 5 ? 1 : 0 })),
  systems: [{
    system: {
      id: systemOneId,
      name: systemOne.name,
      code: systemOne.code,
      description: systemOne.description,
      baseUrl: systemOne.baseUrl,
      integrationActive: true,
      triggerMoments: ['LOGIN'],
      frequencyInterval: 1,
      maxEvaluations: 1,
      frequencyUnit: 'MONTH',
      skippedEvaluations: 0,
      lastEvaluationAt: historyEntry.answeredAt,
      ratings: [1, 2, 3, 4, 5].map((rating) => ({ rating, total: rating === 5 ? 1 : 0 })),
    },
    averageRating: 5,
    totalEvaluations: 1,
  }],
};

function response(body: unknown, status = 200, headers: Record<string, string | string[]> = {}) {
  return { status, contentType: 'application/json', headers, body: JSON.stringify(body) };
}

async function installApiFixtures(page: Page) {
  let authenticated = false;
  let nextKey = 0;
  const mutationHeaders: Record<string, string>[] = [];

  await page.route('**/api/**', async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, '');
    const method = request.method();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && path !== '/admin-auth/session/login') {
      mutationHeaders.push(request.headers());
    }

    if (path === '/admin-auth/session/login' && method === 'POST') {
      if ((request.postDataJSON() as { password?: string }).password !== 'test-only-password') {
        return route.fulfill(response({ message: 'Credenciales inválidas' }, 401));
      }
      authenticated = true;
      await page.context().addCookies([
        { name: 'satisfaccion_admin_session', value: 'test-access', domain: 'localhost', path: '/api', httpOnly: true, sameSite: 'Strict' },
        { name: 'satisfaccion_admin_refresh', value: 'test-refresh', domain: 'localhost', path: '/api/admin-auth', httpOnly: true, sameSite: 'Strict' },
        { name: 'satisfaccion_admin_csrf', value: 'test-csrf-token', domain: 'localhost', path: '/api', httpOnly: false, sameSite: 'Strict' },
      ]);
      return route.fulfill(response({ administrator }));
    }
    if (path === '/admin-auth/session' && method === 'GET') {
      return authenticated
        ? route.fulfill(response({ administrator }))
        : route.fulfill(response({ message: 'Unauthorized' }, 401));
    }
    if (path === '/admin-auth/session/csrf') {
      return route.fulfill(response({ csrfToken: 'test-csrf-token' }));
    }
    if (path === '/admin-auth/session/refresh' && method === 'POST') {
      return authenticated
        ? route.fulfill(response({ administrator }, 200, {
          'set-cookie': [
            'satisfaccion_admin_session=rotated-access; Path=/api; HttpOnly; SameSite=Strict',
            'satisfaccion_admin_refresh=rotated-refresh; Path=/api/admin-auth; HttpOnly; SameSite=Strict',
            'satisfaccion_admin_csrf=rotated-csrf-token; Path=/api; SameSite=Strict',
          ],
        }))
        : route.fulfill(response({ message: 'Unauthorized' }, 401));
    }
    if (path === '/admin-auth/session' && method === 'DELETE') {
      authenticated = false;
      await page.context().clearCookies();
      return route.fulfill(response({ ok: true }));
    }
    if (path === '/admin-auth/profile' && method === 'PATCH') {
      const body = request.postDataJSON() as { fullName?: string; email?: string };
      return route.fulfill(response({ administrator: { ...administrator, ...body } }));
    }
    if (path === '/reports/overview') {
      return route.fulfill(response({ users: 25, systems: 2, evaluations: 1, averageRating: 5 }));
    }
    if (path === '/reports/systems') {
      return route.fulfill(response([
        { system: { id: systemOneId, name: systemOne.name, code: systemOne.code }, averageRating: 5, totalEvaluations: 1 },
        { system: { id: systemTwoId, name: systemTwo.name, code: systemTwo.code }, averageRating: 0, totalEvaluations: 0 },
      ]));
    }
    if (path === '/reports/ratings') return route.fulfill(response(report.ratings));
    if (path === '/reports/custom') return route.fulfill(response(report));
    if (path === '/systems' && method === 'GET') {
      const data = url.searchParams.get('q')?.toLowerCase().includes('portal') ? [systemTwo] : [systemOne, systemTwo];
      return route.fulfill(response({
        data,
        pagination: { page: Number(url.searchParams.get('page') ?? 1), limit: Number(url.searchParams.get('limit') ?? 25), total: data.length, totalPages: 1 },
      }));
    }
    if (path === `/systems/${systemOneId}` && method === 'GET') return route.fulfill(response(systemOne));
    if (path.startsWith('/systems/') && method === 'PATCH') return route.fulfill(response(systemOne));
    if (path === '/systems' && method === 'POST') return route.fulfill(response(systemTwo, 201));
    if (path.startsWith('/systems/') && method === 'DELETE') return route.fulfill(response({ ok: true }));
    if (path === '/integrations' && method === 'GET') {
      const data = url.searchParams.get('q')?.toLowerCase().includes('portal') ? [] : [integration];
      return route.fulfill(response({
        data,
        pagination: { page: Number(url.searchParams.get('page') ?? 1), limit: Number(url.searchParams.get('limit') ?? 25), total: data.length, totalPages: 1 },
      }));
    }
    if (path === `/integrations/${systemTwoId}` && method === 'POST') {
      nextKey += 1;
      return route.fulfill(response({ apiKey: `sat_test_key_${nextKey}`, integration: { id: 'integration-2' } }, 201));
    }
    if (/^\/integrations\/[^/]+\/(activate|deactivate)$/.test(path) && method === 'PATCH') return route.fulfill(response({ ok: true }));
    if (/^\/integrations\/[^/]+\/rotate-key$/.test(path) && method === 'PATCH') {
      nextKey += 1;
      return route.fulfill(response({ apiKey: `sat_rotated_test_key_${nextKey}` }));
    }
    if (/^\/integrations\/[^/]+$/.test(path) && method === 'PATCH') return route.fulfill(response(integration));
    if (path.startsWith('/evaluations/admin-history')) {
      const externalUserId = url.searchParams.get('externalUserId');
      const data = externalUserId && externalUserId !== 'TEST-001' ? [] : [historyEntry];
      return route.fulfill(response({
        data,
        pagination: { page: Number(url.searchParams.get('page') ?? 1), limit: Number(url.searchParams.get('limit') ?? 12), total: data.length, totalPages: 1 },
      }));
    }
    if (path === `/evaluations/configuration/${systemOneId}` && method === 'GET') {
      return route.fulfill(response({ configuration: {
        systemId: systemOneId,
        triggerMoments: ['LOGIN'],
        frequencyInterval: 1,
        maxEvaluations: 1,
        frequencyUnit: 'MONTH',
        promptDelayMinutes: 0,
        promptDelaySeconds: 0,
        allowSkip: true,
        allowComments: true,
        active: true,
      } }));
    }
    if (path === `/evaluations/configuration/${systemOneId}` && method === 'PATCH') {
      return route.fulfill(response({ configuration: request.postDataJSON() }));
    }
    if (path === '/audit' && method === 'GET') {
      return route.fulfill(response({
        data: [{ id: 'audit-1', createdAt: historyEntry.answeredAt, action: 'UPDATE', entity: 'System', entityId: systemOneId, description: 'Sistema actualizado', admin: administrator }],
        pagination: { page: Number(url.searchParams.get('page') ?? 1), limit: Number(url.searchParams.get('limit') ?? 15), total: 1, totalPages: 1 },
      }));
    }
    if (path === '/audit/audit-1' && method === 'GET') {
      return route.fulfill(response({ id: 'audit-1', createdAt: historyEntry.answeredAt, action: 'UPDATE', entity: 'System', entityId: systemOneId, description: 'Sistema actualizado', admin: administrator }));
    }

    return route.fulfill(response({ message: `Fixture HTTP sin definir: ${method} ${path}` }, 501));
  });

  return { mutationHeaders };
}

test('visual and functional browser audit with explicitly mocked API fixtures', async ({ page }) => {
  await mkdir(screenshotsDirectory, { recursive: true });
  const { mutationHeaders } = await installApiFixtures(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/admin/resumen');
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await page.screenshot({ path: resolve(screenshotsDirectory, 'login-desktop-1440x900.png'), fullPage: true });

  await page.getByLabel(/correo/i).fill('admin@example.test');
  await page.getByLabel(/contraseña/i).fill('wrong-test-password');
  await page.getByRole('button', { name: /iniciar sesión/i }).click();
  await expect(page.getByRole('alert')).toContainText('Credenciales inválidas');
  await page.getByLabel(/contraseña/i).fill('test-only-password');
  await page.getByRole('button', { name: /iniciar sesión/i }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Resumen' })).toBeVisible();
  await expect(page.getByRole('row', { name: /Biblioteca Central BIB/ }).first()).toBeVisible();
  const sessionCookies = await page.context().cookies('http://localhost:5173/api/admin-auth/session');
  expect(sessionCookies.find((cookie) => cookie.name === 'satisfaccion_admin_session')).toMatchObject({ httpOnly: true, path: '/api' });
  expect(sessionCookies.find((cookie) => cookie.name === 'satisfaccion_admin_refresh')).toMatchObject({ httpOnly: true, path: '/api/admin-auth' });
  expect(sessionCookies.find((cookie) => cookie.name === 'satisfaccion_admin_csrf')).toMatchObject({ httpOnly: false, path: '/api' });
  expect(await page.evaluate(() => document.cookie)).not.toContain('satisfaccion_admin_csrf');
  expect(await page.evaluate(() => document.cookie)).not.toContain('satisfaccion_admin_session');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  await expect(page.getByRole('button', { name: 'Sistemas', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sistemas', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/sistemas$/);
  await expect(page.locator('.system-summary-card').first()).toBeVisible();

  const sections = [
    { slug: 'resumen', title: 'Resumen', evidence: 'dashboard' },
    { slug: 'sistemas', title: 'Sistemas', evidence: 'systems' },
    { slug: 'widget', title: 'Configuración del widget', evidence: 'widget' },
    { slug: 'evaluaciones', title: 'Evaluaciones', evidence: 'evaluations' },
    { slug: 'reportes', title: 'Reportes', evidence: 'reports' },
    { slug: 'auditoria', title: 'Registro de auditoría', evidence: 'audit' },
  ];
  const readySelectors: Record<string, string> = {
    resumen: '.stats-grid',
    sistemas: '.system-summary-card',
    widget: '.widget-layout',
    evaluaciones: '.mb-4.rounded-xl',
    reportes: '.report-filter',
    auditoria: '.audit-summary',
  };
  const viewports = [
    { label: 'desktop-1440x900', width: 1440, height: 900 },
    { label: 'laptop-1366x768', width: 1366, height: 768 },
    { label: 'tablet-768x1024', width: 768, height: 1024 },
    { label: 'mobile-390x844', width: 390, height: 844 },
  ];

  for (const section of sections) {
    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(`/admin/${section.slug}`);
      await expect(page.getByRole('heading', { level: 1, name: section.title })).toBeVisible();
      await expect(page.locator(`.admin-view:not([hidden]) ${readySelectors[section.slug]}`).first()).toBeVisible();
      const dimensions = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
      }));
      expect(dimensions.document, `${section.slug} horizontal page overflow at ${viewport.label}`).toBeLessThanOrEqual(dimensions.viewport);
      if (viewport.label === 'desktop-1440x900' || viewport.label === 'mobile-390x844') {
        await page.screenshot({
          path: resolve(screenshotsDirectory, `${section.evidence}-${viewport.label}.png`),
          fullPage: true,
        });
      }
    }
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/admin/sistemas');
  await page.getByRole('button', { name: 'Ver detalles de Biblioteca Central' }).click();
  await expect(page.locator('.system-detail-page')).toContainText('Servicio de consulta bibliográfica');
  await page.getByRole('button', { name: /volver a sistemas/i }).click();

  await page.getByRole('button', { name: 'Nuevo sistema' }).click();
  const newSystemDialog = page.getByRole('dialog');
  await expect(newSystemDialog).toContainText('Registra el servicio y deja lista su integración');
  await newSystemDialog.getByLabel('Nombre del servicio').fill('Prueba visual');
  await newSystemDialog.getByLabel('Código único').fill('TEST-VISUAL');
  await newSystemDialog.getByLabel('Dominio permitido para el widget').fill('https://portal.example.test');
  await newSystemDialog.getByRole('button', { name: 'Crear sistema' }).click();
  await expect(newSystemDialog).toContainText('API KEY PRIVADA');
  await newSystemDialog.getByRole('button', { name: 'Listo' }).click();
  await expect(newSystemDialog).toBeHidden();
  await page.getByRole('button', { name: 'Ver detalles de Biblioteca Central' }).click();
  await page.getByRole('button', { name: 'Editar', exact: true }).click();
  const editSystemDialog = page.getByRole('dialog');
  await editSystemDialog.getByLabel('Nombre del servicio').fill('Biblioteca editada');
  await editSystemDialog.getByRole('button', { name: 'Guardar cambios' }).click();
  await page.getByRole('button', { name: 'Ver detalles de Biblioteca Central' }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Desactivar', exact: true }).click();

  await page.goto('/admin/widget');
  await expect(page.getByRole('radio', { name: /iniciar sesión/i })).toBeVisible();
  await expect(page.getByRole('radio', { name: /salir del sistema/i })).toBeVisible();
  await expect(page.getByRole('radio', { name: /terminar una tarea o actividad/i })).toBeVisible();
  await expect(page.getByRole('radio')).toHaveCount(3);

  await page.goto('/admin/evaluaciones');
  await page.getByLabel(/identificador externo/i).fill('TEST-001');
  await expect(page.getByText('TEST-001')).toBeVisible();

  await page.goto('/admin/reportes');
  const csvDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: /descargar csv/i }).click();
  expect((await csvDownload).suggestedFilename()).toMatch(/\.csv$/);
  await page.getByRole('button', { name: /descargar pdf/i }).click();
  await expect(page.getByTitle('Vista previa del informe PDF')).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar' }).click();

  await page.goto('/admin/auditoria');
  await page.getByRole('button', { name: 'Ver detalle' }).click();
  await expect(page.getByRole('dialog')).toContainText(systemOneId);
  await page.getByRole('button', { name: 'Close' }).click();

  await page.locator('.topbar-profile').click();
  await expect(page.getByRole('dialog')).toContainText('Editar perfil');
  await page.screenshot({ path: resolve(screenshotsDirectory, 'profile-desktop-1440x900.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const profileViewportWidth = await page.evaluate(() => window.innerWidth);
  const profileBox = await page.getByRole('dialog').boundingBox();
  expect(profileBox).not.toBeNull();
  expect(profileBox!.x + profileBox!.width).toBeLessThanOrEqual(profileViewportWidth);
  await page.screenshot({ path: resolve(screenshotsDirectory, 'profile-mobile-390x844.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByLabel('Nombre completo').fill('Administradora actualizada');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Perfil actualizado.')).toBeVisible();

  expect(mutationHeaders.length).toBeGreaterThan(0);
  expect(mutationHeaders.every((headers) => headers['x-csrf-token'] === 'test-csrf-token')).toBe(true);
  expect(mutationHeaders.every((headers) => !headers.authorization)).toBe(true);
  const storage = await page.evaluate(() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage) }));
  expect(storage.local.some((key) => /token|csrf|auth|session/i.test(key))).toBe(false);
  expect(storage.session.some((key) => /token|csrf|auth|session/i.test(key))).toBe(false);

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: resolve(screenshotsDirectory, 'login-mobile-390x844.png'), fullPage: true });
});

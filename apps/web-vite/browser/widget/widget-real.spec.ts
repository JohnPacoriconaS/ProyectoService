import { test, expect } from '@playwright/test';

const demoUrl = process.env.WIDGET_DEMO_URL;
const apiUrl = process.env.WIDGET_DEMO_API_URL || 'http://127.0.0.1:3001';
const scenarios = ['LOGIN', 'LOGOUT', 'DURING', 'MANUAL'] as const;

test.skip(!demoUrl, 'Set WIDGET_DEMO_URL to the isolated local widget demo.');

test('each external event trigger displays and submits the real widget', async ({ page, request }) => {
  for (const scenario of scenarios) {
    const configResponse = await request.get(`${demoUrl}/demo/config?scenario=${scenario}`);
    expect(configResponse.ok()).toBeTruthy();
    const config = await configResponse.json() as { apiUrl: string; integrationId: string };
    expect(config.apiUrl).toBe(apiUrl);
    expect(config.integrationId).toMatch(/^[0-9a-f-]{36}$/i);

    const httpResults: number[] = [];
    const widgetResponses: string[] = [];
    page.on('response', (response) => {
      if (response.url().includes('/evaluations/')) {
        widgetResponses.push(`${new URL(response.url()).pathname}:${response.status()}`);
      }
      if (response.url().includes('/evaluations/interaction') || response.url().includes('/evaluations/submit')) {
        httpResults.push(response.status());
      }
    });
    await page.goto(`${demoUrl}/?scenario=${scenario}`);
    await page.locator('#external-user-id').fill(`QA-WIDGET-${scenario}-${Date.now()}`);
    await page.getByRole('button', { name: 'Iniciar sesión de prueba' }).click();
    await expect(page.locator('#status')).toContainText('Sesión iniciada');

    if (scenario !== 'LOGIN') {
      const button = scenario === 'LOGOUT' ? 'Cerrar sesión' : scenario === 'DURING' ? 'Mostrar durante el uso' : 'Abrir encuesta manualmente';
      await page.getByRole('button', { name: button }).click();
    }

    const host = page.locator('[data-satisfaccion-widget-host]');
    const ratingButton = page.getByRole('button', { name: 'Muy satisfecho' });
    await expect.poll(
      () => widgetResponses.some((response) => response.endsWith(':201')),
      { timeout: 12000, message: `Widget HTTP responses for ${scenario}: ${widgetResponses.join(', ') || 'none'}` },
    ).toBe(true);
    await expect(ratingButton).toBeVisible();
    await page.addStyleTag({ content: 'h2, .sat-title { display: none !important; color: magenta !important; font-size: 64px !important; }' });
    const isolatedTitleSize = await page.locator('h2.sat-title').evaluate((element) => getComputedStyle(element).fontSize);
    expect(isolatedTitleSize).toBe('22px');
    await expect(page.locator('h2.sat-title')).toBeVisible();
    await ratingButton.click();
    await expect(page.locator('.sat-success')).toBeVisible();
    await expect.poll(() => httpResults.filter((status) => status === 201).length).toBeGreaterThanOrEqual(2);
    await expect(host).toHaveCount(0, { timeout: 5000 });

    const browserState = await page.evaluate(() => ({
      globalWidgetExists: Boolean((window as Window & { SatisfaccionWidget?: unknown }).SatisfaccionWidget),
      localStorageValues: Object.values(localStorage),
      sessionStorageValues: Object.values(sessionStorage),
      hostCount: document.querySelectorAll('[data-satisfaccion-widget-host]').length,
      hostPageFont: getComputedStyle(document.body).fontFamily,
    }));
    expect(browserState.globalWidgetExists).toBe(true);
    expect(browserState.localStorageValues).toEqual([]);
    expect(browserState.sessionStorageValues).toEqual([]);
    expect(browserState.hostCount).toBe(0);
  }
});

test('skip persists the backend frequency and blocks another prompt for the user', async ({ page }) => {
  await page.goto(`${demoUrl}/?scenario=MANUAL`);
  await page.locator('#external-user-id').fill(`QA-WIDGET-SKIP-${Date.now()}`);
  await page.getByRole('button', { name: 'Iniciar sesión de prueba' }).click();
  await expect(page.locator('#status')).toContainText('Sesión iniciada');
  await page.getByRole('button', { name: 'Abrir encuesta manualmente' }).click();
  const host = page.locator('[data-satisfaccion-widget-host]');
  await expect(page.getByRole('button', { name: 'Muy insatisfecho' })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Ahora no' }).click();
  await expect(host).toHaveCount(0);
  await page.getByRole('button', { name: 'Abrir encuesta manualmente' }).click();
  await expect(host).toHaveCount(0);
});

test('real API rejects an invalid integration key and does not reflect an untrusted browser Origin', async ({ request }) => {
  const config = await request.get(`${demoUrl}/demo/config?scenario=LOGIN`).then((response) => response.json()) as { integrationId: string };
  const invalidKey = await request.post(`${apiUrl}/integrations/token`, {
    headers: { 'x-api-key': 'sat_invalid_test_key', 'Content-Type': 'application/json' },
    data: { integrationId: '11111111-1111-4111-8111-111111111111', externalUserId: 'QA-INVALID-INTEGRATION' },
  });
  expect(invalidKey.status()).toBe(401);

  const publicConfig = await request.get(`${apiUrl}/widget-config`, {
    headers: { Origin: 'https://not-allowed.example' },
  });
  expect(publicConfig.ok()).toBeTruthy();
  expect(publicConfig.headers()['access-control-allow-origin']).toBeUndefined();
  expect(config.integrationId).toMatch(/^[0-9a-f-]{36}$/i);
});

test('parallel HTTP submissions persist one evaluation and reject its duplicate', async ({ request }) => {
  const scenario = 'LOGIN';
  const demoConfig = await request.get(`${demoUrl}/demo/config?scenario=${scenario}`).then((response) => response.json()) as { apiUrl: string };
  const externalUserId = `QA-WIDGET-RACE-${Date.now()}`;
  const login = await request.post(`${demoUrl}/demo/login`, {
    headers: { Origin: demoUrl!, 'Content-Type': 'application/json' },
    data: { externalUserId, scenario },
  });
  expect(login.ok()).toBeTruthy();
  const cookie = login.headers()['set-cookie'].split(';', 1)[0];
  const tokenResponse = await request.post(`${demoUrl}/demo/user-token`, {
    headers: { Origin: demoUrl!, Cookie: cookie },
  });
  expect(tokenResponse.ok()).toBeTruthy();
  const token = (await tokenResponse.json()).accessToken as string;
  const submission = () => request.post(`${demoConfig.apiUrl}/evaluations/submit`, {
    headers: { Origin: demoUrl!, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    data: { rating: 4, trigger: scenario, sessionId: `race-${Date.now()}` },
  });
  const responses = await Promise.all([submission(), submission()]);
  expect(responses.map((response) => response.status()).sort()).toEqual([201, 409]);
});

test('Chrome detects an expired user JWT and obtains a fresh one from the server session', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto(`${demoUrl}/?scenario=LOGIN`);
  await page.locator('#external-user-id').fill(`QA-WIDGET-EXPIRY-${Date.now()}`);
  await page.locator('#login').click();
  await expect(page.locator('#status')).toContainText('Sesión iniciada');
  await page.evaluate(async () => {
    const { apiUrl } = await fetch('/demo/config?scenario=LOGIN', { cache: 'no-store' }).then((response) => response.json()) as { apiUrl: string };
    const appWindow = window as Window & {
      getUserToken?: () => Promise<string>;
      SatisfaccionWidget?: { destroy: () => void };
    };
    const getToken = appWindow.getUserToken;
    const token = await getToken?.();
    if (!token) throw new Error('User token provider unavailable');
    (window as Window & { __oldUserToken?: string; __testApiUrl?: string }).__oldUserToken = token;
    (window as Window & { __oldUserToken?: string; __testApiUrl?: string }).__testApiUrl = apiUrl;
    appWindow.SatisfaccionWidget?.destroy();
  });
  await page.waitForTimeout(65_000);
  const configurationStatuses: number[] = [];
  page.on('response', (response) => {
    if (response.url().includes('/evaluations/configuration')) configurationStatuses.push(response.status());
  });
  const tokenStatuses = await page.evaluate(async () => {
    const state = window as Window & {
      __oldUserToken?: string;
      __testApiUrl?: string;
      getUserToken?: () => Promise<string>;
      SatisfaccionWidget?: { onManual: (context: { apiUrl: string; sessionId: string; getUserToken: () => Promise<string> }) => Promise<void> };
    };
    const oldResponse = await fetch(`${state.__testApiUrl}/evaluations/configuration`, {
      headers: { Authorization: `Bearer ${state.__oldUserToken}` }, cache: 'no-store',
    });
    const freshToken = await state.getUserToken?.();
    if (!freshToken) throw new Error('User token renewal failed');
    const tokenParts = freshToken.split('.');
    tokenParts[2] = `${tokenParts[2]?.[0] === 'a' ? 'b' : 'a'}${tokenParts[2]?.slice(1) ?? ''}`;
    const tamperedToken = tokenParts.join('.');
    const tamperedResponse = await fetch(`${state.__testApiUrl}/evaluations/configuration`, {
      headers: { Authorization: `Bearer ${tamperedToken}` }, cache: 'no-store',
    });
    const freshResponse = await fetch(`${state.__testApiUrl}/evaluations/configuration`, {
      headers: { Authorization: `Bearer ${freshToken}` }, cache: 'no-store',
    });
    let providerCalls = 0;
    await state.SatisfaccionWidget?.onManual({
      apiUrl: state.__testApiUrl!,
      sessionId: `expired-retry-${Date.now()}`,
      getUserToken: async () => {
        providerCalls += 1;
        if (providerCalls === 1) return state.__oldUserToken!;
        return (await (await fetch('/demo/user-token', { method: 'POST', cache: 'no-store' })).json()).accessToken;
      },
    });
    delete state.__oldUserToken;
    delete state.__testApiUrl;
    return { expired: oldResponse.status, tampered: tamperedResponse.status, renewed: freshResponse.status, providerCalls };
  });
  expect(tokenStatuses).toEqual({ expired: 401, tampered: 401, renewed: 200, providerCalls: 2 });
  expect(configurationStatuses).toContain(401);
  expect(configurationStatuses).toContain(200);
});

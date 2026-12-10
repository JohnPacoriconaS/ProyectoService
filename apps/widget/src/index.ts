import type { WidgetOptions, WidgetContext, WidgetResult, LogoutResult, LogoutCompletion } from './widget-types.js';

const activeCompletionCallbacks: LogoutCompletion[] = [];
const pendingInitializationCallbacks = new Map<string, LogoutCompletion[]>();
let activeWidgetHost: HTMLDivElement | undefined;
let activeExitWarningHandler: ((event: BeforeUnloadEvent) => void) | undefined;
const initializingKeys = new Set<string>();
const userTokenCache = new Map<string, { token: string; validUntil: number }>();
const TOKEN_CACHE_WINDOW_MS = 30_000;

function removeWidget() {
  activeWidgetHost?.remove();
  activeWidgetHost = undefined;
}

function setExitWarning(enabled: boolean) {
  if (activeExitWarningHandler) {
    window.removeEventListener('beforeunload', activeExitWarningHandler);
    activeExitWarningHandler = undefined;
  }
  if (!enabled) return;
  activeExitWarningHandler = (event) => {
    event.preventDefault();
    event.returnValue = '';
  };
  window.addEventListener('beforeunload', activeExitWarningHandler);
}

function triggerWidget(
  context: WidgetContext,
  trigger: WidgetOptions["trigger"],
  onComplete?: LogoutCompletion,
) {
  if (trigger === "LOGOUT" && activeWidgetHost) {
    if (onComplete) activeCompletionCallbacks.push(onComplete);
    return Promise.resolve();
  }
  return initializeWidget({ ...context, trigger }, onComplete);
}

function completeActiveWidget(result: LogoutResult) {
  if (result === 'submitted' || result === 'skipped') setExitWarning(false);
  activeCompletionCallbacks.splice(0).forEach((callback) => callback(result));
}

// ==========================================
// 1. CREAR INTERFAZ DEL WIDGET
// ==========================================

// ==========================================
// 2. INICIALIZAR WIDGET
// ==========================================

const supportedTriggers = new Set(["LOGIN", "LOGOUT", "DURING", "MANUAL"]);
let widgetGeneration = 0;

function validateContext(context: WidgetContext) {
  let api: URL;
  try { api = new URL(context.apiUrl); } catch { throw new Error("La URL de la API no es valida"); }
  const localHttp = api.protocol === "http:" && ["localhost", "127.0.0.1", "::1"].includes(api.hostname);
  if (api.protocol !== "https:" && !localHttp) throw new Error("La API del widget debe usar HTTPS");
  if (!context.getUserToken && !context.accessToken) throw new Error("Configura un token temporal emitido por el backend institucional");
  if (context.apiTimeoutMs !== undefined && (!Number.isInteger(context.apiTimeoutMs) || context.apiTimeoutMs < 500 || context.apiTimeoutMs > 10_000)) {
    throw new Error("apiTimeoutMs debe estar entre 500 y 10000 milisegundos");
  }
}

async function requestUserToken(context: WidgetContext): Promise<string> {
  if (context.getUserToken) {
    const cacheKey = `${context.apiUrl}:${context.sessionId ?? "user-session"}`;
    const cached = userTokenCache.get(cacheKey);
    if (cached && cached.validUntil > Date.now()) return cached.token;
    const token = await context.getUserToken();
    if (typeof token !== "string" || token.length < 20) throw new Error("No se obtuvo un token temporal válido");
    userTokenCache.set(cacheKey, { token, validUntil: Date.now() + TOKEN_CACHE_WINDOW_MS });
    return token;
  }
  if (context.accessToken) return context.accessToken;
  throw new Error("Falta un token temporal del usuario");
}
async function requestWithUserAuth(context: WidgetContext, url: string, init: RequestInit): Promise<Response> {
  const send = async (token: string) => {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), context.apiTimeoutMs ?? 3_500);
    try {
      return await fetch(url, { ...init, headers, signal: controller.signal });
    } finally {
      window.clearTimeout(timeout);
    }
  };
  const token = await requestUserToken(context);
  const isRead = (init.method ?? 'GET').toUpperCase() === 'GET';
  let response: Response;
  try {
    response = await send(token);
  } catch (error) {
    if (!isRead) throw error;
    response = await send(token);
  }
  if (isRead && response.status >= 500) response = await send(token);
  if (response.status !== 401 || !context.getUserToken) return response;

  const cacheKey = `${context.apiUrl}:${context.sessionId ?? "user-session"}`;
  userTokenCache.delete(cacheKey);
  return send(await requestUserToken(context));
}

async function initializeWidget(options: WidgetOptions, onComplete?: LogoutCompletion) {
  const completionKey = options.sessionId ?? `${options.apiUrl}:user-session`;
  if (activeWidgetHost || initializingKeys.has(completionKey)) {
    if (onComplete && activeWidgetHost) activeCompletionCallbacks.push(onComplete);
    else if (onComplete) pendingInitializationCallbacks.set(completionKey, [...(pendingInitializationCallbacks.get(completionKey) ?? []), onComplete]);
    return;
  }
  initializingKeys.add(completionKey);
  const generation = widgetGeneration;
  let completionCalled = false;
  const finish = (result: WidgetResult) => {
    if (completionCalled) return;
    completionCalled = true;
    onComplete?.(result);
    const waiting = pendingInitializationCallbacks.get(completionKey) ?? [];
    pendingInitializationCallbacks.delete(completionKey);
    waiting.forEach((callback) => callback(result));
  };
  try {
    validateContext(options);
    const apiUrl = options.apiUrl.replace(/\/+$/, "");
    options = { ...options, apiUrl, sessionId: options.sessionId ?? crypto.randomUUID() };
    const configResponse = await requestWithUserAuth(options, `${apiUrl}/evaluations/configuration`, {
      headers: { "Cache-Control": "no-cache" }, cache: "no-store",
    });
    if (!configResponse.ok) { finish("not-shown"); return; }
    const configData = await configResponse.json();
    const configuration = configData.configuration;
    if (!Array.isArray(configuration?.triggerMoments) || (!configuration.triggerMoments.includes(options.trigger) && !configuration.obligationPending)) { finish("not-shown"); return; }
    setExitWarning(Boolean(configuration.obligationPending && configuration.warnOnExit));
    const delayMilliseconds = Number(configuration.promptDelaySeconds ?? 0) > 0
      ? Number(configuration.promptDelaySeconds) * 1000
      : Number(configuration.promptDelayMinutes ?? 0) * 60 * 1000;
    if (delayMilliseconds > 0) await new Promise((resolve) => window.setTimeout(resolve, delayMilliseconds));
    if (generation !== widgetGeneration) { finish("not-shown"); return; }
    const eligibilityResponse = await requestWithUserAuth(options, `${apiUrl}/evaluations/eligibility?trigger=${encodeURIComponent(options.trigger)}`, {
      headers: { "Cache-Control": "no-cache" }, cache: "no-store",
    });
    if (!eligibilityResponse.ok) { finish("not-shown"); return; }
    const eligibility = await eligibilityResponse.json();
    if (!eligibility.eligible) { finish("not-shown"); return; }
    const widgetUi = await import('./widget-ui.js');
    if (generation !== widgetGeneration) { finish("not-shown"); return; }
    const interactionResponse = await requestWithUserAuth(options, `${apiUrl}/evaluations/interaction`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SHOWN", trigger: options.trigger, sessionId: options.sessionId }),
    });
    if (!interactionResponse.ok || generation !== widgetGeneration) { finish("not-shown"); return; }
    const waiting = pendingInitializationCallbacks.get(completionKey) ?? [];
    pendingInitializationCallbacks.delete(completionKey);
    const completionHandlers = [onComplete, ...waiting].filter((handler): handler is LogoutCompletion => Boolean(handler));
    const completeInitialization: LogoutCompletion | undefined = completionHandlers.length
      ? (result) => completionHandlers.forEach((callback) => callback(result))
      : undefined;
    widgetUi.createWidget(
      { ...options, allowSkip: configuration.allowSkip, allowComments: configuration.allowComments },
      completeInitialization,
      {
        isWidgetActive: () => Boolean(activeWidgetHost),
        addCompletion: (callback) => activeCompletionCallbacks.push(callback),
        setWidgetHost: (host) => { activeWidgetHost = host; },
        requestWithUserAuth,
        removeWidget,
        completeActiveWidget,
      },
    );
  } catch {
    finish(options.failOpen === false ? "error" : "not-shown");
  } finally {
    initializingKeys.delete(completionKey);
  }
}
// 3. PUBLIC SDK API

type PublicOptions = WidgetContext & { trigger?: WidgetOptions["trigger"] };

function initializePublic(options: PublicOptions, onComplete?: LogoutCompletion) {
  return Promise.resolve().then(() => {
    const { trigger = "LOGIN", ...context } = options;
    if (!supportedTriggers.has(trigger)) throw new Error("El trigger no esta soportado");
    validateContext(context);
    if (trigger === 'LOGOUT') return triggerWidget(context, trigger, onComplete);
    return new Promise<void>((resolve, reject) => {
      const start = () => { void triggerWidget(context, trigger, onComplete).then(resolve, reject); };
      const idleWindow = window as Window & {
        requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      };
      if (idleWindow.requestIdleCallback) idleWindow.requestIdleCallback(start, { timeout: 1_500 });
      else window.setTimeout(start, 0);
    });
  });
}

(window as any).SatisfaccionWidget = {
  init: initializePublic,
  trigger: (options: PublicOptions) => initializePublic(options),
  onLogin: (context: WidgetContext, onComplete?: LogoutCompletion) => initializePublic({ ...context, trigger: "LOGIN" }, onComplete),
  onLogout: (context: WidgetContext, onComplete?: LogoutCompletion) => {
    const cacheKey = `${context.apiUrl}:${context.sessionId ?? "user-session"}`;
    return triggerWidget(context, "LOGOUT", (result) => {
      userTokenCache.delete(cacheKey);
      onComplete?.(result);
    });
  },
  onDuring: (context: WidgetContext) => initializePublic({ ...context, trigger: "DURING" }),
  onManual: (context: WidgetContext, onComplete?: LogoutCompletion) => initializePublic({ ...context, trigger: "MANUAL" }, onComplete),
  onComplete: (context: WidgetContext) => initializePublic({ ...context, trigger: "MANUAL" }),
  destroy: () => {
    widgetGeneration += 1;
    userTokenCache.clear();
    setExitWarning(false);
    removeWidget();
    completeActiveWidget("not-shown");
  },
};

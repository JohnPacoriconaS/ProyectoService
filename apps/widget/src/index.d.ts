export type WidgetTrigger = 'LOGIN' | 'LOGOUT' | 'DURING' | 'MANUAL';
export type WidgetResult = 'submitted' | 'skipped' | 'not-shown' | 'error';

export interface SatisfaccionWidgetContext {
  apiUrl: string;
  /** Short-lived user token; kept in memory only. */
  accessToken?: string;
  /** Preferred server-backed token provider. Never pass an integration API key here. */
  getUserToken?: () => Promise<string>;
  /** Per-request timeout. Defaults to 3500ms; maximum 10000ms. */
  apiTimeoutMs?: number;
  /** Service outages fail open by default and leave the host application usable. */
  failOpen?: boolean;
  /** Stable host application session identifier used for interaction deduplication. */
  sessionId?: string;
}

export interface SatisfaccionWidgetApi {
  init(options: SatisfaccionWidgetContext & { trigger?: WidgetTrigger }): Promise<void>;
  trigger(options: SatisfaccionWidgetContext & { trigger?: WidgetTrigger }): Promise<void>;
  onLogin(context: SatisfaccionWidgetContext): Promise<void>;
  onLogout(context: SatisfaccionWidgetContext, onComplete?: (result: WidgetResult) => void): Promise<void>;
  /** Pauses forms marked data-satisfaccion-manual and detected logout controls until the widget completes or is skipped. */
  bindHostActions(context: SatisfaccionWidgetContext): () => void;
  onDuring(context: SatisfaccionWidgetContext): Promise<void>;
  onManual(context: SatisfaccionWidgetContext, onComplete?: (result: WidgetResult) => void): Promise<void>;
  /** Backward-compatible alias for onManual. */
  onComplete(context: SatisfaccionWidgetContext): Promise<void>;
  destroy(): void;
}

declare global {
  interface Window {
    SatisfaccionWidget?: SatisfaccionWidgetApi;
  }
}

export {};

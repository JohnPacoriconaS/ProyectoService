export interface WidgetOptions {
  apiUrl: string;
  accessToken?: string;
  getUserToken?: () => Promise<string>;
  apiTimeoutMs?: number;
  failOpen?: boolean;
  allowSkip?: boolean;
  allowComments?: boolean;
  trigger: "LOGIN" | "LOGOUT" | "DURING" | "MANUAL";
  sessionId?: string;
}

export type WidgetContext = Omit<WidgetOptions, "trigger">;
export type WidgetResult = "submitted" | "skipped" | "not-shown" | "error";
export type LogoutResult = WidgetResult;
export type LogoutCompletion = (result: LogoutResult) => void;

export interface WidgetRuntime {
  isWidgetActive(): boolean;
  addCompletion(callback: LogoutCompletion): void;
  setWidgetHost(host: HTMLDivElement): void;
  requestWithUserAuth(context: WidgetOptions, url: string, init: RequestInit): Promise<Response>;
  removeWidget(): void;
  completeActiveWidget(result: LogoutResult): void;
}
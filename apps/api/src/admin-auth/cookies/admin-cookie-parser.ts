import cookieParser from 'cookie-parser';
import type { RequestHandler } from 'express';

/** Keep malformed percent-encoded values available for later validation without throwing. */
export function decodeCookieValue(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export const adminCookieParser: RequestHandler = cookieParser(undefined, {
  decode: decodeCookieValue,
});

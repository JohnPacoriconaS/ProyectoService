import type { Request, Response } from 'express';
import { adminCookieParser, decodeCookieValue } from '../src/admin-auth/cookies/admin-cookie-parser.js';

describe('admin cookie parser', () => {
  it('keeps malformed percent-encoded values without throwing', () => {
    const next = vi.fn();
    const request = {
      headers: { cookie: 'satisfaccion_admin_session=%E0%A4%A' },
    } as unknown as Request;

    adminCookieParser(request, {} as Response, next);

    expect(next).toHaveBeenCalledOnce();
    expect(request.cookies.satisfaccion_admin_session).toBe('%E0%A4%A');
  });

  it('returns undecodable cookie text unchanged', () => {
    expect(decodeCookieValue('%E0%A4%A')).toBe('%E0%A4%A');
    expect(decodeCookieValue('valid%20value')).toBe('valid value');
  });
});

import { HttpException, Logger } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { RequestIdExceptionFilter } from '../src/http/request-id-exception.filter.js';
import { requestIdMiddleware } from '../src/http/request-id.middleware.js';

function makeHost(requestId?: string) {
  const response = {
    setHeader: vi.fn(),
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  };
  const request = { requestId };
  const host = {
    switchToHttp: () => ({ getRequest: () => request, getResponse: () => response }),
  } as never;
  return { host, request, response };
}

describe('HTTP request identifiers and safe errors', () => {
  it('creates a fresh request ID and publishes it as a response header', () => {
    const request = { headers: { 'x-request-id': 'untrusted-client-value' } } as never;
    const response = { setHeader: vi.fn() } as never;
    const next = vi.fn();

    requestIdMiddleware(request, response, next);

    expect(request.requestId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(request.requestId).not.toBe('untrusted-client-value');
    expect(response.setHeader).toHaveBeenCalledWith('X-Request-Id', request.requestId);
    expect(next).toHaveBeenCalledOnce();
  });

  it('preserves safe HTTP error payloads and adds the request ID header', () => {
    const { host, response } = makeHost('request-123');
    const exception = new HttpException({ statusCode: 400, message: 'Bad request', error: 'Bad Request' }, 400);

    new RequestIdExceptionFilter().catch(exception, host);

    expect(response.setHeader).toHaveBeenCalledWith('X-Request-Id', 'request-123');
    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(exception.getResponse());
  });

  it('returns a generic 500 and logs only the error type with its request ID', () => {
    const loggerError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { host, response } = makeHost('request-456');
    const error = new Error('database password must never be logged');

    try {
      new RequestIdExceptionFilter().catch(error, host);
      expect(response.status).toHaveBeenCalledWith(500);
      expect(response.json).toHaveBeenCalledWith({ statusCode: 500, message: 'Internal server error' });
      expect(loggerError).toHaveBeenCalledWith('HTTP 500 Error', undefined, 'request-456');
      expect(JSON.stringify(loggerError.mock.calls)).not.toContain('database password');
    } finally {
      loggerError.mockRestore();
    }
  });
});

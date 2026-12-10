import { ConfigService } from '@nestjs/config';
import { AdminOriginService, normalizeAdminWebOrigins } from '../src/admin-auth/origin/admin-origin.service.js';

describe('AdminOriginService', () => {
  it('normalizes URLs to unique canonical origins', () => {
    expect(normalizeAdminWebOrigins(' HTTP://LOCALHOST:80/ , https://Admin.Example.com/ , https://admin.example.com '))
      .toEqual(['http://localhost', 'https://admin.example.com']);
  });

  it.each([
    '*',
    'https://*.example.com',
    'null',
    'https://admin.example.com/path',
    'https://user:pass@admin.example.com',
    'ftp://admin.example.com',
    'https://admin.example.com?x=1',
    'https://admin.example.com,',
  ])('rejects invalid configured origin %s', (origin) => {
    expect(() => normalizeAdminWebOrigins(origin)).toThrow();
  });

  it('allows only exact normalized configured browser origins', () => {
    const config = {
      getOrThrow: vi.fn().mockReturnValue('http://localhost:5173,https://admin.example.com/'),
    } as unknown as ConfigService;
    const service = new AdminOriginService(config);

    expect(service.isAllowedOrigin('http://localhost:5173')).toBe(true);
    expect(service.isAllowedOrigin('https://admin.example.com')).toBe(true);
    expect(service.isAllowedOrigin(undefined)).toBe(false);
    expect(service.isAllowedOrigin('null')).toBe(false);
    expect(service.isAllowedOrigin('https://admin.example.com.attacker.test')).toBe(false);
    expect(service.isAllowedOrigin('https://admin.example.com:444')).toBe(false);
    expect(service.isAllowedOrigin('https://admin.example.com/')).toBe(false);
  });
});

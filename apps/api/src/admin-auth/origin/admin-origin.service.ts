import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export function normalizeAdminWebOrigins(value: string): string[] {
  const entries = value.split(',').map((entry) => entry.trim());
  if (!entries.length || entries.some((entry) => entry.length === 0)) {
    throw new Error('ADMIN_WEB_ORIGINS debe contener una lista explícita de orígenes');
  }

  const normalized = new Set<string>();
  for (const entry of entries) {
    if (entry.includes('*') || entry.toLowerCase() === 'null') {
      throw new Error('ADMIN_WEB_ORIGINS no admite comodines ni el origen null');
    }

    let url: URL;
    try {
      url = new URL(entry);
    } catch {
      throw new Error(`Origen administrativo inválido: ${entry}`);
    }

    if (
      !['http:', 'https:'].includes(url.protocol) ||
      !url.hostname ||
      url.username ||
      url.password ||
      (url.pathname !== '' && url.pathname !== '/') ||
      url.search ||
      url.hash ||
      url.origin === 'null'
    ) {
      throw new Error(`ADMIN_WEB_ORIGINS acepta solo orígenes HTTP(S), sin path, query ni credenciales`);
    }

    normalized.add(url.origin);
  }

  return [...normalized];
}

@Injectable()
export class AdminOriginService {
  private readonly allowedOrigins: ReadonlySet<string>;

  constructor(config: ConfigService) {
    this.allowedOrigins = new Set(
      normalizeAdminWebOrigins(config.getOrThrow<string>('ADMIN_WEB_ORIGINS')),
    );
  }

  isAllowedOrigin(origin: string | undefined): boolean {
    if (!origin || origin === 'null') return false;
    try {
      const normalized = new URL(origin);
      if (
        !['http:', 'https:'].includes(normalized.protocol) ||
        normalized.origin === 'null' ||
        normalized.origin !== origin
      ) {
        return false;
      }
      return this.allowedOrigins.has(normalized.origin);
    } catch {
      return false;
    }
  }
}

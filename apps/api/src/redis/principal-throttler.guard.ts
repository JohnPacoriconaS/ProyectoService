import { Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  InjectThrottlerOptions,
  InjectThrottlerStorage,
  ThrottlerGuard,
  type ThrottlerModuleOptions,
  type ThrottlerStorage,
} from '@nestjs/throttler';
import { JwtService } from '@nestjs/jwt';
import { IntegrationsService } from '../integrations/integrations.service.js';


@Injectable()
export class PrincipalThrottlerGuard extends ThrottlerGuard {
  constructor(
    @InjectThrottlerOptions() options: ThrottlerModuleOptions,
    @InjectThrottlerStorage() storage: ThrottlerStorage,
    reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly integrationsService: IntegrationsService,
  ) {
    super(options, storage, reflector);
  }

  protected override async getTracker(request: Record<string, any>): Promise<string> {
    const path = String(request.originalUrl ?? request.url ?? '');
    const ip = String(request.ip ?? request.socket?.remoteAddress ?? 'unknown');
    const apiKey = request.headers?.['x-api-key'];

    if (path.startsWith('/integrations') && typeof apiKey === 'string' && apiKey.length > 0) {
      request.integrationKeyChecked = true;
      const integration = await this.integrationsService.validateApiKey(apiKey);
      request.integration = integration ?? undefined;
      if (integration) return `integration:${integration.id}`;
      return ip;
    }

    const token = this.getBearerToken(request) ?? this.getAdminCookie(request);
    if (token && path.startsWith('/evaluations/')) {
      try {
        const claims = await this.jwtService.verifyAsync(token, {
          audience: 'satisfaccion-widget',
          issuer: 'proyectoservice',
          algorithms: ['HS256'],
        });
        if (
          typeof claims.sub === 'string' &&
          typeof claims.integrationId === 'string' &&
          typeof claims.systemId === 'string'
        ) {
          return `user:${claims.sub}`;
        }
      } catch {
        // Invalid tokens stay on the address-based bucket and are rejected by UserJwtGuard.
      }
    }

    if (token && (path.startsWith('/admin-auth/') || /^\/(systems|integrations|evaluations|reports|audit)(?:\/|\?|$)/.test(path))) {
      try {
        const claims = await this.jwtService.verifyAsync(token, {
          audience: 'admin',
          algorithms: ['HS256'],
        });
        if (typeof claims.sub === 'string' && claims.tokenType === 'ADMIN') {
          return `admin:${claims.sub}`;
        }
      } catch {
        // Invalid tokens remain subject to the address-based fallback.
      }
    }

    return ip;
  }

  private getBearerToken(request: Record<string, any>): string | undefined {
    const authorization = request.headers?.authorization;
    return typeof authorization === 'string' && authorization.startsWith('Bearer ')
      ? authorization.slice(7)
      : undefined;
  }

  private getAdminCookie(request: Record<string, any>): string | undefined {
    const token = request.cookies?.satisfaccion_admin_session;
    return typeof token === 'string' ? token : undefined;
  }
}

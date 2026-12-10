
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';

import { IntegrationsService } from '../integrations.service.js';

@Injectable()
export class IntegrationApiKeyGuard implements CanActivate {
  private readonly logger = new Logger(IntegrationApiKeyGuard.name);
  constructor(
    private readonly integrationsService: IntegrationsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    if (request.integrationKeyChecked === true) {
      if (!request.integration) {
        this.logger.warn('Rejected integration API-key request.');
        throw new UnauthorizedException(
          'API Key inválida o integración inactiva',
        );
      }
      return true;
    }

    const apiKey = request.headers['x-api-key'];

    if (typeof apiKey !== 'string' || !apiKey) {
      this.logger.warn('Rejected integration API-key request.');
      throw new UnauthorizedException('API Key requerida');
    }

    const integration =
      await this.integrationsService.validateApiKey(apiKey);

    if (!integration) {
      this.logger.warn('Rejected integration API-key request.');
      throw new UnauthorizedException(
        'API Key inválida o integración inactiva',
      );
    }

    request.integration = integration;

    return true;
  }
}

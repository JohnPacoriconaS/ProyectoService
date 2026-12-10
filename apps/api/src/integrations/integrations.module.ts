import { Module } from '@nestjs/common';
import { IntegrationsController } from './integrations.controller.js';
import { IntegrationsService } from './integrations.service.js';
import { IntegrationApiKeyGuard } from './guards/integration-api-key.guard.js';
import { IntegrationHmacGuard } from './guards/integration-hmac.guard.js';
import { AdminAuthModule } from '../admin-auth/admin-auth.module.js';

@Module({
  imports: [AdminAuthModule],
  controllers: [IntegrationsController],
  providers: [
    IntegrationsService,
    IntegrationApiKeyGuard,
    IntegrationHmacGuard,
  ],
  exports: [
    IntegrationsService,
    IntegrationApiKeyGuard,
    IntegrationHmacGuard,
  ],
})
export class IntegrationsModule {}

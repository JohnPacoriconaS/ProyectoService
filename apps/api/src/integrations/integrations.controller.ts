import {
  BadRequestException,
  Body,
  Controller,
  Get,
  UnauthorizedException,
  Param,
  ParseUUIDPipe,
  Header,
  Post,
  Patch,
  Req,
  UseGuards,
  Query,
} from '@nestjs/common';

import {
  RegisterUserSchema,
  RevokeWidgetSessionSchema,
  CreateIntegrationSchema,
  UpdateIntegrationSchema,
  IntegrationsQuerySchema,
} from '@satisfaccion/schemas';

import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { IntegrationsService } from './integrations.service.js';
import { IntegrationApiKeyGuard } from './guards/integration-api-key.guard.js';
import { AdminSessionGuard } from '../admin-auth/guards/admin-session.guard.js';
import { Throttle } from '@nestjs/throttler';
import { randomUUID } from 'node:crypto';
import { IntegrationHmacGuard } from './guards/integration-hmac.guard.js';

@Controller('integrations')
export class IntegrationsController {
  constructor(
    private readonly integrationsService: IntegrationsService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  // RUTAS ADMINISTRATIVAS

  @Get()
  @UseGuards(AdminSessionGuard)
  findAll(@Query() query: unknown) {
    const result = IntegrationsQuerySchema.safeParse(query);
    if (!result.success) throw new BadRequestException(result.error.issues);
    return this.integrationsService.findAll(result.data);
  }

  @Get(':id/key')
  @Header('Cache-Control', 'no-store, private')
  @UseGuards(AdminSessionGuard)
  revealApiKey(@Param('id', ParseUUIDPipe) id: string, @Req() request: any) {
    return this.integrationsService.revealApiKey(id, request.admin.id);
  }

  // RUTAS PARA SISTEMAS EXTERNOS

  @Get('verify')
  @UseGuards(IntegrationApiKeyGuard)
  verify(@Req() request: any) {
    return {
      message: 'Integración autenticada correctamente',
      system: {
        id: request.integration.system.id,
        name: request.integration.system.name,
        code: request.integration.system.code,
      },
    };
  }

  @Post('token')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @UseGuards(IntegrationApiKeyGuard, IntegrationHmacGuard)
  async createUserToken(@Req() request: any, @Body() body: unknown) {
    const result = RegisterUserSchema.safeParse(body);
    if (!result.success) throw new BadRequestException(result.error.issues);

    const integration = request.integration;
    if (result.data.integrationId !== integration.id) {
      throw new UnauthorizedException('La integración firmante no coincide');
    }
    const expiresIn = this.configService.get<number>('USER_JWT_TTL_SECONDS', 300);
    const user = await this.integrationsService.registerUser(result.data, integration.id);
    const jti = randomUUID();
    const accessToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        integrationId: integration.id,
        systemId: integration.systemId,
        scope: 'widget:read widget:write',
      },
      {
        audience: 'satisfaccion-widget',
        issuer: 'proyectoservice',
        algorithm: 'HS256',
        expiresIn,
        jwtid: jti,
      },
    );

    await this.integrationsService.createWidgetSession(
      user.id,
      integration.id,
      jti,
      new Date(Date.now() + expiresIn * 1000),
    );

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn,
      user: { id: user.id },
    };
  }

  @Post('session/revoke')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @UseGuards(IntegrationApiKeyGuard, IntegrationHmacGuard)
  async revokeWidgetSession(@Req() request: any, @Body() body: unknown) {
    const result = RevokeWidgetSessionSchema.safeParse(body);
    if (!result.success) throw new BadRequestException(result.error.issues);
    if (result.data.integrationId !== request.integration.id) {
      throw new UnauthorizedException('La integración firmante no coincide');
    }
    return this.integrationsService.revokeWidgetSessions(
      request.integration.id,
      result.data.externalUserId,
    );
  }
  @Post(':systemId')
  @UseGuards(AdminSessionGuard)
  create(
    @Param('systemId', ParseUUIDPipe) systemId: string,
    @Body() body: unknown,
    @Req() request: any,
  ) {
    const result = CreateIntegrationSchema.safeParse(body);

    if (!result.success) {
      throw new BadRequestException(result.error.issues);
    }

    return this.integrationsService.create(
      systemId,
      result.data,
      request.admin.id,
    );
  }

  @Patch(':id/deactivate')
  @UseGuards(AdminSessionGuard)
  deactivate(@Param('id', ParseUUIDPipe) id: string, @Req() request: any) {
    return this.integrationsService.deactivate(id, request.admin.id);
  }

  @Patch(':id/activate')
  @UseGuards(AdminSessionGuard)
  activate(@Param('id', ParseUUIDPipe) id: string, @Req() request: any) {
    return this.integrationsService.activate(id, request.admin.id);
  }
  @Patch(':id')
  @UseGuards(AdminSessionGuard)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: any,
  ) {
    const result = UpdateIntegrationSchema.safeParse(body);

    if (!result.success) {
      throw new BadRequestException(result.error.issues);
    }

    return this.integrationsService.update(id, result.data, request.admin.id);
  }

  @Patch(':id/rotate-key')
  @UseGuards(AdminSessionGuard)
  rotateApiKey(@Param('id', ParseUUIDPipe) id: string, @Req() request: any) {
    return this.integrationsService.rotateApiKey(id, request.admin.id);
  }
}

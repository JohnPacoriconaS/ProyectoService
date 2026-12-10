
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Patch,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import {
  SubmitEvaluationSchema,
  WidgetInteractionSchema,
  UpdateWidgetConfigurationSchema,
  EvaluationTriggerSchema,
  PaginationQuerySchema,
  AdminEvaluationHistoryQuerySchema,
} from '@satisfaccion/schemas';

import { EvaluationsService } from './evaluations.service.js';
import { UserJwtGuard } from '../auth/guards/user-jwt.guard.js';
import { AdminSessionGuard } from '../admin-auth/guards/admin-session.guard.js';

@Controller('evaluations')
export class EvaluationsController {
  constructor(
    private readonly evaluationsService: EvaluationsService,
  ) {}

  // RUTAS PARA USUARIOS EXTERNOS

  @Get('eligibility')
  @UseGuards(UserJwtGuard)
  checkEligibility(
    @Req() request: any,
    @Query('trigger') trigger: string,
  ) {
    const parsedTrigger = EvaluationTriggerSchema.safeParse(trigger);
    if (!parsedTrigger.success) {
      throw new BadRequestException('Trigger de evaluación inválido');
    }
    return this.evaluationsService.checkEligibility(
      request.user.id,
      request.user.systemId,
      parsedTrigger.data,
    );
  }

  @Get('history')
  @UseGuards(UserJwtGuard)
  getHistory(@Req() request: any, @Query() query: unknown) {
    const result = PaginationQuerySchema.safeParse(query);
    if (!result.success) {
      throw new BadRequestException(result.error.issues);
    }
    return this.evaluationsService.getUserHistory(
      request.user.id,
      request.user.systemId,
      result.data,
    );
  }

  @Post('submit')
  @UseGuards(UserJwtGuard)
  submitEvaluation(
    @Req() request: any,
    @Body() body: unknown,
  ) {
    const result = SubmitEvaluationSchema.safeParse(body);

    if (!result.success) {
      throw new BadRequestException(result.error.issues);
    }

    return this.evaluationsService.submitEvaluation(
      request.user.id,
      request.user.systemId,
      result.data,
    );
  }

  @Post('interaction')
  @UseGuards(UserJwtGuard)
  registerInteraction(
    @Req() request: any,
    @Body() body: unknown,
  ) {
    const result = WidgetInteractionSchema.safeParse(body);

    if (!result.success) {
      throw new BadRequestException(result.error.issues);
    }

    return this.evaluationsService.registerInteraction(
      request.user.id,
      request.user.systemId,
      result.data,
    );
  }

  @Get('configuration')
  @UseGuards(UserJwtGuard)
  getWidgetConfiguration(@Req() request: any) {
    return this.evaluationsService.getWidgetConfiguration(
      request.user.systemId,
      request.user.id,
    );
  }

  // RUTAS ADMINISTRATIVAS

  @Get('admin-history')
  @UseGuards(AdminSessionGuard)
  getAdminHistory(@Query() query: unknown) {
    const result = AdminEvaluationHistoryQuerySchema.safeParse(query);
    if (!result.success) {
      throw new BadRequestException(result.error.issues);
    }
    return this.evaluationsService.getAdminHistory(result.data);
  }

  @Patch('configuration/:systemId')
  @UseGuards(AdminSessionGuard)
  updateConfiguration(
    @Param('systemId', ParseUUIDPipe) systemId: string,
    @Body() body: unknown,
    @Req() request: any,
  ) {
    const result = UpdateWidgetConfigurationSchema.safeParse(body);

    if (!result.success) {
      throw new BadRequestException(result.error.issues);
    }

    return this.evaluationsService.updateConfiguration(
      systemId,
      result.data,
      request.admin.id,
    );
  }

  @Get('configuration/:systemId')
  @UseGuards(AdminSessionGuard)
  getAdminWidgetConfiguration(
    @Param('systemId', ParseUUIDPipe) systemId: string,
  ) {
    return this.evaluationsService.getAdminWidgetConfiguration(systemId);
  }
}

var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { BadRequestException, Body, Controller, Get, Patch, Param, ParseUUIDPipe, Post, Query, Req, UseGuards, } from '@nestjs/common';
import { SubmitEvaluationSchema, WidgetInteractionSchema, UpdateWidgetConfigurationSchema, EvaluationTriggerSchema, PaginationQuerySchema, AdminEvaluationHistoryQuerySchema, } from '@satisfaccion/schemas';
import { EvaluationsService } from './evaluations.service.js';
import { UserJwtGuard } from '../auth/guards/user-jwt.guard.js';
import { AdminSessionGuard } from '../admin-auth/guards/admin-session.guard.js';
let EvaluationsController = class EvaluationsController {
    evaluationsService;
    constructor(evaluationsService) {
        this.evaluationsService = evaluationsService;
    }
    checkEligibility(request, trigger) {
        const parsedTrigger = EvaluationTriggerSchema.safeParse(trigger);
        if (!parsedTrigger.success) {
            throw new BadRequestException('Trigger de evaluación inválido');
        }
        return this.evaluationsService.checkEligibility(request.user.id, request.user.systemId, parsedTrigger.data);
    }
    getHistory(request, query) {
        const result = PaginationQuerySchema.safeParse(query);
        if (!result.success) {
            throw new BadRequestException(result.error.issues);
        }
        return this.evaluationsService.getUserHistory(request.user.id, request.user.systemId, result.data);
    }
    submitEvaluation(request, body) {
        const result = SubmitEvaluationSchema.safeParse(body);
        if (!result.success) {
            throw new BadRequestException(result.error.issues);
        }
        return this.evaluationsService.submitEvaluation(request.user.id, request.user.systemId, result.data);
    }
    registerInteraction(request, body) {
        const result = WidgetInteractionSchema.safeParse(body);
        if (!result.success) {
            throw new BadRequestException(result.error.issues);
        }
        return this.evaluationsService.registerInteraction(request.user.id, request.user.systemId, result.data);
    }
    getWidgetConfiguration(request) {
        return this.evaluationsService.getWidgetConfiguration(request.user.systemId, request.user.id);
    }
    getAdminHistory(query) {
        const result = AdminEvaluationHistoryQuerySchema.safeParse(query);
        if (!result.success) {
            throw new BadRequestException(result.error.issues);
        }
        return this.evaluationsService.getAdminHistory(result.data);
    }
    updateConfiguration(systemId, body, request) {
        const result = UpdateWidgetConfigurationSchema.safeParse(body);
        if (!result.success) {
            throw new BadRequestException(result.error.issues);
        }
        return this.evaluationsService.updateConfiguration(systemId, result.data, request.admin.id);
    }
    getAdminWidgetConfiguration(systemId) {
        return this.evaluationsService.getAdminWidgetConfiguration(systemId);
    }
};
__decorate([
    Get('eligibility'),
    UseGuards(UserJwtGuard),
    __param(0, Req()),
    __param(1, Query('trigger')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "checkEligibility", null);
__decorate([
    Get('history'),
    UseGuards(UserJwtGuard),
    __param(0, Req()),
    __param(1, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "getHistory", null);
__decorate([
    Post('submit'),
    UseGuards(UserJwtGuard),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "submitEvaluation", null);
__decorate([
    Post('interaction'),
    UseGuards(UserJwtGuard),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "registerInteraction", null);
__decorate([
    Get('configuration'),
    UseGuards(UserJwtGuard),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "getWidgetConfiguration", null);
__decorate([
    Get('admin-history'),
    UseGuards(AdminSessionGuard),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "getAdminHistory", null);
__decorate([
    Patch('configuration/:systemId'),
    UseGuards(AdminSessionGuard),
    __param(0, Param('systemId', ParseUUIDPipe)),
    __param(1, Body()),
    __param(2, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "updateConfiguration", null);
__decorate([
    Get('configuration/:systemId'),
    UseGuards(AdminSessionGuard),
    __param(0, Param('systemId', ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], EvaluationsController.prototype, "getAdminWidgetConfiguration", null);
EvaluationsController = __decorate([
    Controller('evaluations'),
    __metadata("design:paramtypes", [EvaluationsService])
], EvaluationsController);
export { EvaluationsController };
//# sourceMappingURL=evaluations.controller.js.map
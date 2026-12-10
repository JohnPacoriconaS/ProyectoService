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
import { BadRequestException, Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ReportQuerySchema } from '@satisfaccion/schemas';
import { ReportsService } from './reports.service.js';
import { AdminSessionGuard } from '../admin-auth/guards/admin-session.guard.js';
let ReportsController = class ReportsController {
    reportsService;
    constructor(reportsService) {
        this.reportsService = reportsService;
    }
    overview() {
        return this.reportsService.overview();
    }
    systemsReport() {
        return this.reportsService.systemsReport();
    }
    ratingsReport() {
        return this.reportsService.ratingsReport();
    }
    async customReport(query) {
        const result = ReportQuerySchema.safeParse(query);
        if (!result.success)
            throw new BadRequestException(result.error.issues);
        return this.reportsService.customReport(result.data);
    }
};
__decorate([
    Get('overview'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ReportsController.prototype, "overview", null);
__decorate([
    Get('systems'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ReportsController.prototype, "systemsReport", null);
__decorate([
    Get('ratings'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ReportsController.prototype, "ratingsReport", null);
__decorate([
    Get('custom'),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "customReport", null);
ReportsController = __decorate([
    Controller('reports'),
    UseGuards(AdminSessionGuard),
    __metadata("design:paramtypes", [ReportsService])
], ReportsController);
export { ReportsController };
//# sourceMappingURL=reports.controller.js.map
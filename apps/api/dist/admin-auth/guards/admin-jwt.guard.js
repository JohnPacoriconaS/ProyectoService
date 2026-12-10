var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable, UnauthorizedException, } from '@nestjs/common';
import { AdminTokenValidationService } from '../admin-token-validation.service.js';
let AdminJwtGuard = class AdminJwtGuard {
    tokenValidation;
    constructor(tokenValidation) {
        this.tokenValidation = tokenValidation;
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const authHeader = request.headers.authorization;
        if (!authHeader?.startsWith('Bearer ')) {
            throw new UnauthorizedException('Token requerido');
        }
        const admin = await this.tokenValidation.validateAccessToken(authHeader.substring(7));
        request.admin = admin;
        return true;
    }
};
AdminJwtGuard = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [AdminTokenValidationService])
], AdminJwtGuard);
export { AdminJwtGuard };
//# sourceMappingURL=admin-jwt.guard.js.map
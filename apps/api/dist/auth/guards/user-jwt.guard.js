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
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
let UserJwtGuard = class UserJwtGuard {
    jwtService;
    prisma;
    constructor(jwtService, prisma) {
        this.jwtService = jwtService;
        this.prisma = prisma;
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const authHeader = request.headers.authorization;
        if (!authHeader?.startsWith('Bearer ')) {
            throw new UnauthorizedException('Token requerido');
        }
        let payload;
        try {
            payload = await this.jwtService.verifyAsync(authHeader.substring(7), {
                audience: 'satisfaccion-widget',
                issuer: 'proyectoservice',
                algorithms: ['HS256'],
            });
        }
        catch {
            throw new UnauthorizedException('Token inválido o expirado');
        }
        const requiredScope = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)
            ? 'widget:write'
            : 'widget:read';
        if (typeof payload.sub !== 'string' ||
            typeof payload.integrationId !== 'string' ||
            typeof payload.systemId !== 'string' ||
            typeof payload.jti !== 'string' ||
            typeof payload.scope !== 'string' ||
            !payload.scope.split(' ').includes(requiredScope)) {
            throw new UnauthorizedException('Token sin datos o permisos válidos');
        }
        const [session, user] = await Promise.all([
            this.prisma.widgetSession.findFirst({
                where: {
                    jti: payload.jti,
                    userId: payload.sub,
                    integrationId: payload.integrationId,
                    expiresAt: { gt: new Date() },
                    revokedAt: null,
                    integration: {
                        is: {
                            systemId: payload.systemId,
                            active: true,
                            system: { is: { active: true } },
                        },
                    },
                },
                select: { id: true },
            }),
            this.prisma.user.findFirst({
                where: {
                    id: payload.sub,
                    active: true,
                    integrationId: payload.integrationId,
                    integration: {
                        is: {
                            id: payload.integrationId,
                            systemId: payload.systemId,
                            active: true,
                            system: { is: { active: true } },
                        },
                    },
                },
                select: {
                    id: true,
                    integrationId: true,
                    integration: { select: { systemId: true } },
                },
            }),
        ]);
        if (!session || !user?.integrationId || !user.integration) {
            throw new UnauthorizedException('Usuario o sesión de integración inactiva');
        }
        request.user = {
            id: user.id,
            integrationId: user.integrationId,
            systemId: user.integration.systemId,
        };
        return true;
    }
};
UserJwtGuard = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [JwtService,
        PrismaService])
], UserJwtGuard);
export { UserJwtGuard };
//# sourceMappingURL=user-jwt.guard.js.map
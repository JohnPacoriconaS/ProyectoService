var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var RealtimeGateway_1;
import { WebSocketGateway, WebSocketServer, } from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import { OnEvent } from '@nestjs/event-emitter';
let RealtimeGateway = RealtimeGateway_1 = class RealtimeGateway {
    jwtService;
    prisma;
    server;
    logger = new Logger(RealtimeGateway_1.name);
    constructor(jwtService, prisma) {
        this.jwtService = jwtService;
        this.prisma = prisma;
    }
    async handleConnection(client) {
        const token = client.handshake.auth?.token;
        if (typeof token !== 'string' || token.length < 20) {
            client.disconnect(true);
            return;
        }
        try {
            const payload = await this.jwtService.verifyAsync(token, {
                audience: 'admin',
                algorithms: ['HS256'],
            });
            if (typeof payload.sub !== 'string' || payload.tokenType !== 'ADMIN') {
                client.disconnect(true);
                return;
            }
            const admin = await this.prisma.adminUser.findFirst({
                where: { id: payload.sub, active: true },
                select: { id: true },
            });
            if (!admin) {
                client.disconnect(true);
                return;
            }
            client.data.adminId = admin.id;
            await client.join('admin:dashboard');
        }
        catch {
            client.disconnect(true);
        }
    }
    handleDisconnect(client) {
        this.logger.debug(`Admin socket disconnected: ${client.id}`);
    }
    handleEvaluationSubmitted(payload) {
        this.server?.to('admin:dashboard').emit('evaluation.submitted', payload);
    }
};
__decorate([
    WebSocketServer(),
    __metadata("design:type", Function)
], RealtimeGateway.prototype, "server", void 0);
__decorate([
    OnEvent('evaluation.submitted'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], RealtimeGateway.prototype, "handleEvaluationSubmitted", null);
RealtimeGateway = RealtimeGateway_1 = __decorate([
    WebSocketGateway({ namespace: '/admin-live', cors: { origin: false } }),
    __metadata("design:paramtypes", [JwtService,
        PrismaService])
], RealtimeGateway);
export { RealtimeGateway };
//# sourceMappingURL=realtime.gateway.js.map
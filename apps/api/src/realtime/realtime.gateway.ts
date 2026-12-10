import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import { OnEvent } from '@nestjs/event-emitter';
import type { Namespace, Socket } from 'socket.io';

@WebSocketGateway({ namespace: '/admin-live', cors: { origin: false } })
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Namespace;
  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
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
    } catch {
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Admin socket disconnected: ${client.id}`);
  }

  @OnEvent('evaluation.submitted')
  handleEvaluationSubmitted(payload: {
    systemId: string;
    evaluationId: string;
    rating: number | null;
    answeredAt: string | null;
  }) {
    this.server?.to('admin:dashboard').emit('evaluation.submitted', payload);
  }
}

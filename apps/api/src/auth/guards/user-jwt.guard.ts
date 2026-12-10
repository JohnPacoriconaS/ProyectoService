import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class UserJwtGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token requerido');
    }

    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(authHeader.substring(7), {
        audience: 'satisfaccion-widget',
        issuer: 'proyectoservice',
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }

    const requiredScope = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)
      ? 'widget:write'
      : 'widget:read';
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.integrationId !== 'string' ||
      typeof payload.systemId !== 'string' ||
      typeof payload.jti !== 'string' ||
      typeof payload.scope !== 'string' ||
      !payload.scope.split(' ').includes(requiredScope)
    ) {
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
}
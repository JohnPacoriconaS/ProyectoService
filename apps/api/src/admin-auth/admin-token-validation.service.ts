import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import { hasAdminPanelRole } from './admin-role.policy.js';

@Injectable()
export class AdminTokenValidationService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async validateAccessToken(token: string) {
    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(token, {
        audience: 'admin',
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }

    if (typeof payload.sub !== 'string' || payload.tokenType !== 'ADMIN') {
      throw new UnauthorizedException('Token administrativo inválido');
    }

    const admin = await this.prisma.adminUser.findFirst({
      where: { id: payload.sub, active: true },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: { select: { name: true } },
      },
    });
    if (!admin) throw new UnauthorizedException('Administrador inactivo');
    if (!hasAdminPanelRole(admin.role?.name)) {
      throw new ForbiddenException('El rol no tiene acceso al panel administrativo');
    }

    return admin;
  }
}

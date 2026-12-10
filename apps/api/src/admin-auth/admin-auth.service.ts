import { ConflictException, ForbiddenException, HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { UpdateAdminProfileInput } from '@satisfaccion/schemas';
import { hasAdminPanelRole } from './admin-role.policy.js';
import { RedisService } from '../redis/redis.service.js';

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const REFRESH_IDLE_TTL_SECONDS = 2 * 60 * 60;
const REFRESH_FAMILY_TTL_SECONDS = 30 * 24 * 60 * 60;

@Injectable()
export class AdminAuthService {
  private readonly failedLogins = new Map<string, { count: number; resetAt: number }>();
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly redisService: RedisService,
  ) {}

  async login(email: string, password: string, clientIp: string) {
    const throttleKeys = this.getLoginThrottleKeys(email, clientIp);
    await this.assertLoginAllowed(throttleKeys);

    const admin = await this.prisma.adminUser.findUnique({
      where: { email: email.toLowerCase() },
      include: { role: true },
    });

    if (!admin || !admin.active) {
      await this.recordLoginFailure(throttleKeys);
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    const passwordValid = await bcrypt.compare(password, admin.passwordHash);

    if (!passwordValid) {
      await this.recordLoginFailure(throttleKeys);
      throw new UnauthorizedException('Credenciales incorrectas');
    }
    if (!hasAdminPanelRole(admin.role?.name)) {
      throw new ForbiddenException('El rol no tiene acceso al panel administrativo');
    }
    await this.clearLoginFailures(throttleKeys[1]);

    return this.createSession(admin);
  }

  async refresh(refreshToken: string) {
    const now = new Date();
    const storedToken = await this.prisma.adminRefreshToken.findUnique({
      where: { tokenHash: this.hashToken(refreshToken) },
      include: { admin: { include: { role: true } } },
    });

    if (!storedToken) throw new UnauthorizedException('Token de renovación inválido');
    if (storedToken.revokedAt) {
      await this.prisma.adminRefreshToken.deleteMany({ where: { familyId: storedToken.familyId } });
      throw new UnauthorizedException('La sesi\u00f3n expir\u00f3');
    }
    if (
      storedToken.expiresAt <= now ||
      storedToken.familyExpiresAt <= now ||
      storedToken.createdAt.getTime() + REFRESH_IDLE_TTL_SECONDS * 1000 <= now.getTime() ||
      !storedToken.admin.active ||
      !hasAdminPanelRole(storedToken.admin.role?.name)
    ) {
      await this.prisma.adminRefreshToken.deleteMany({ where: { familyId: storedToken.familyId } });
      throw new UnauthorizedException('La sesi\u00f3n expir\u00f3');
    }

    const rotation = await this.prisma.$transaction(async (transaction) => {
      const claimed = await transaction.adminRefreshToken.updateMany({
        where: { id: storedToken.id, revokedAt: null, expiresAt: { gt: now } },
        data: { revokedAt: now },
      });
      if (claimed.count !== 1) return null;

      const nextRefreshToken = randomBytes(48).toString('base64url');
      const nextExpiresAt = new Date(Math.min(
        now.getTime() + REFRESH_IDLE_TTL_SECONDS * 1000,
        storedToken.familyExpiresAt.getTime(),
      ));
      await transaction.adminRefreshToken.deleteMany({ where: { familyId: storedToken.familyId } });
      await transaction.adminRefreshToken.create({
        data: {
          adminId: storedToken.adminId,
          familyId: storedToken.familyId,
          tokenHash: this.hashToken(nextRefreshToken),
          expiresAt: nextExpiresAt,
          familyExpiresAt: storedToken.familyExpiresAt,
        },
      });
      return { token: nextRefreshToken, expiresAt: nextExpiresAt };
    });

    if (!rotation) throw new UnauthorizedException('La sesi\u00f3n ya fue renovada');
    return this.createSession(
      storedToken.admin,
      rotation.token,
      storedToken.familyExpiresAt,
      rotation.expiresAt,
    );
  }

  /** Validate a live refresh cookie without rotating or extending its session. */
  async validateRefreshSession(refreshToken: string): Promise<void> {
    const now = new Date();
    const storedToken = await this.prisma.adminRefreshToken.findUnique({
      where: { tokenHash: this.hashToken(refreshToken) },
      include: { admin: { select: { active: true, role: { select: { name: true } } } } },
    });

    if (
      !storedToken ||
      storedToken.revokedAt ||
      storedToken.expiresAt <= now ||
      storedToken.familyExpiresAt <= now ||
      storedToken.createdAt.getTime() + REFRESH_IDLE_TTL_SECONDS * 1000 <= now.getTime() ||
      !storedToken.admin.active ||
      !hasAdminPanelRole(storedToken.admin.role?.name)
    ) {
      throw new UnauthorizedException('Sesi\u00f3n administrativa inv\u00e1lida o expirada');
    }
  }

  async updateProfile(
    adminId: string,
    input: UpdateAdminProfileInput,
    currentRefreshToken?: string,
  ) {
    const currentAdmin = await this.prisma.adminUser.findUnique({
      where: { id: adminId },
      include: { role: true },
    });
    if (!currentAdmin || !currentAdmin.active) {
      throw new UnauthorizedException('Administrador inactivo');
    }

    const passwordHash = input.newPassword
      ? await this.hashNewPassword(currentAdmin.passwordHash, input.currentPassword, input.newPassword)
      : undefined;

    try {
      return await this.prisma.$transaction(async (transaction) => {
        const administrator = await transaction.adminUser.update({
          where: { id: adminId },
          data: {
            fullName: input.fullName,
            email: input.email,
            ...(passwordHash ? { passwordHash } : {}),
          },
          select: {
            id: true,
            fullName: true,
            email: true,
            role: { select: { name: true } },
          },
        });

        await transaction.auditLog.create({
          data: {
            adminId,
            action: 'UPDATE',
            entity: 'AdminUser',
            entityId: adminId,
            description: 'Actualizó su perfil administrativo',
          },
        });

        if (passwordHash) {
          await transaction.adminRefreshToken.deleteMany({
            where: {
              adminId,
              ...(currentRefreshToken
                ? { tokenHash: { not: this.hashToken(currentRefreshToken) } }
                : {}),
            },
          });
        }

        return {
          id: administrator.id,
          fullName: administrator.fullName,
          email: administrator.email,
          role: administrator.role.name,
        };
      });
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('El correo electrónico ya está en uso');
      }
      throw error;
    }
  }

  async logout(refreshToken: string) {
    await this.prisma.adminRefreshToken.deleteMany({
      where: { tokenHash: this.hashToken(refreshToken) },
    });
    return { ok: true };
  }

  private async createSession(
    admin: { id: string; fullName: string; email: string; role: { name: string } },
    existingRefreshToken?: string,
    familyExpiresAt?: Date,
    existingRefreshExpiresAt?: Date,
  ) {
    const now = new Date();
    const refreshToken = existingRefreshToken ?? randomBytes(48).toString('base64url');
    const refreshFamilyExpiry = familyExpiresAt ?? new Date(now.getTime() + REFRESH_FAMILY_TTL_SECONDS * 1000);
    const refreshExpiry = existingRefreshExpiresAt ?? new Date(Math.min(
      now.getTime() + REFRESH_IDLE_TTL_SECONDS * 1000,
      refreshFamilyExpiry.getTime(),
    ));
    if (!existingRefreshToken) {
      const familyId = randomUUID();
      await this.prisma.$transaction(async (transaction) => {
        await transaction.adminRefreshToken.deleteMany({ where: { adminId: admin.id } });
        await transaction.adminRefreshToken.create({
          data: {
            adminId: admin.id,
            familyId,
            tokenHash: this.hashToken(refreshToken),
            expiresAt: refreshExpiry,
            familyExpiresAt: refreshFamilyExpiry,
          },
        });
      });
    }

    const accessToken = await this.jwtService.signAsync(
      { sub: admin.id, role: admin.role.name, tokenType: 'ADMIN' },
      { audience: 'admin', algorithm: 'HS256', expiresIn: `${ACCESS_TOKEN_TTL_SECONDS}s` },
    );

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      refreshToken,
      refreshExpiresIn: Math.max(0, Math.floor((refreshExpiry.getTime() - now.getTime()) / 1000)),
      administrator: {
        id: admin.id,
        fullName: admin.fullName,
        email: admin.email,
        role: admin.role.name,
      },
    };
  }

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private async hashNewPassword(
    currentPasswordHash: string,
    currentPassword: string | undefined,
    newPassword: string,
  ) {
    if (!currentPassword || !(await bcrypt.compare(currentPassword, currentPasswordHash))) {
      throw new UnauthorizedException('La contraseña actual es incorrecta');
    }
    return bcrypt.hash(newPassword, 12);
  }

  private getLoginThrottleKeys(email: string, clientIp: string) {
    const hash = (value: string) => createHash('sha256').update(value).digest('hex');
    return [
      `satisfaccion:admin-login:ip:${hash(clientIp)}`,
      `satisfaccion:admin-login:account:${hash(email.toLowerCase())}`,
    ];
  }

  private async assertLoginAllowed(keys: string[]) {
    const redis = this.redisService.client;
    if (redis) {
      try {
        const attempts = await Promise.all(keys.map((key) => redis.get(key)));
        if (attempts.some((value) => Number(value) >= 5)) this.throwLoginThrottle();
        return;
      } catch (error) {
        if (error instanceof HttpException) throw error;
        throw new HttpException('No se pudo validar el límite de acceso. Intenta nuevamente.', HttpStatus.SERVICE_UNAVAILABLE);
      }
    }

    const now = Date.now();
    if (keys.some((key) => {
      const entry = this.failedLogins.get(key);
      if (entry && entry.resetAt <= now) this.failedLogins.delete(key);
      return entry && entry.resetAt > now && entry.count >= 5;
    })) this.throwLoginThrottle();
  }

  private async recordLoginFailure(keys: string[]) {
    const redis = this.redisService.client;
    if (redis) {
      const script = `
        for i = 1, #KEYS do
          local count = redis.call('INCR', KEYS[i])
          if count == 1 then redis.call('PEXPIRE', KEYS[i], ARGV[1]) end
        end
        return 1
      `;
      try {
        await redis.eval(script, keys.length, ...keys, String(15 * 60 * 1000));
        return;
      } catch {
        throw new HttpException('No se pudo registrar el intento. Intenta nuevamente.', HttpStatus.SERVICE_UNAVAILABLE);
      }
    }
    keys.forEach((key) => this.recordFailureLocally(key));
  }

  private async clearLoginFailures(accountKey: string) {
    const redis = this.redisService.client;
    if (redis) {
      try {
        await redis.del(accountKey);
        return;
      } catch {
        throw new HttpException('No se pudo validar el acceso. Intenta nuevamente.', HttpStatus.SERVICE_UNAVAILABLE);
      }
    }
    this.failedLogins.delete(accountKey);
  }

  private throwLoginThrottle(): never {
    throw new HttpException('Demasiados intentos. Intenta nuevamente en 15 minutos.', HttpStatus.TOO_MANY_REQUESTS);
  }

  private recordFailureLocally(key: string) {
    const now = Date.now();
    if (this.failedLogins.size >= 10_000 && !this.failedLogins.has(key)) {
      for (const [storedKey, value] of this.failedLogins) {
        if (value.resetAt <= now) this.failedLogins.delete(storedKey);
      }
      if (this.failedLogins.size >= 10_000) {
        const oldestKey = this.failedLogins.keys().next().value;
        if (oldestKey) this.failedLogins.delete(oldestKey);
      }
    }
    const entry = this.failedLogins.get(key);
    if (!entry || entry.resetAt <= now) {
      this.failedLogins.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
      return;
    }
    entry.count += 1;
  }
}

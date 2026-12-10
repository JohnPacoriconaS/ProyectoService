import {
  Body,
  BadRequestException,
  Controller,
  Get,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { UpdateAdminProfileSchema, z } from '@satisfaccion/schemas';
import type { Request } from 'express';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminJwtGuard } from './guards/admin-jwt.guard.js';
import { AdminSessionGuard } from './guards/admin-session.guard.js';
import { ADMIN_REFRESH_COOKIE } from './cookies/admin-session-cookie.service.js';
import { Throttle } from '@nestjs/throttler';

const AdminLoginSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(1),
});
const RefreshTokenSchema = z.object({ refreshToken: z.string().min(32).max(512) });

@Controller('admin-auth')
export class AdminAuthController {
  constructor(
    private readonly adminAuthService: AdminAuthService,
  ) {}

  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 15 * 60_000 } })
  async login(@Body() body: unknown, @Req() request: any) {
    const result = AdminLoginSchema.safeParse(body);

    if (!result.success) {
      throw new UnauthorizedException('Datos de inicio de sesión inválidos');
    }

    return this.adminAuthService.login(
      result.data.email,
      result.data.password,
      request.ip ?? request.socket?.remoteAddress ?? 'unknown',
    );
  }

  @Post('refresh')
  async refresh(@Body() body: unknown) {
    const result = RefreshTokenSchema.safeParse(body);
    if (!result.success) throw new UnauthorizedException('Token de renovación inválido');
    return this.adminAuthService.refresh(result.data.refreshToken);
  }

  @Post('logout')
  async logout(@Body() body: unknown) {
    const result = RefreshTokenSchema.safeParse(body);
    if (!result.success) return { ok: true };
    return this.adminAuthService.logout(result.data.refreshToken);
  }

  @Get('me')
  @UseGuards(AdminJwtGuard)
  me(@Req() request: any) {
    return {
      administrator: {
        id: request.admin.id,
        fullName: request.admin.fullName,
        email: request.admin.email,
        role: request.admin.role.name,
      },
    };
  }

  @Patch('profile')
  @UseGuards(AdminSessionGuard)
  async updateProfile(
    @Body() body: unknown,
    @Req() request: Request & { admin: { id: string } },
  ) {
    const result = UpdateAdminProfileSchema.safeParse(body);
    if (!result.success) throw new BadRequestException(result.error.issues);

    const administrator = await this.adminAuthService.updateProfile(
      request.admin.id,
      result.data,
      request.cookies?.[ADMIN_REFRESH_COOKIE],
    );
    return { administrator };
  }
}

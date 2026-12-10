import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AdminTokenValidationService } from '../admin-token-validation.service.js';

@Injectable()
export class AdminJwtGuard implements CanActivate {
  constructor(private readonly tokenValidation: AdminTokenValidationService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token requerido');
    }
    const admin = await this.tokenValidation.validateAccessToken(authHeader.substring(7));
    request.admin = admin;
    return true;
  }
}

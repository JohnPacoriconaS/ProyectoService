import { Module } from '@nestjs/common';
import { UserJwtGuard } from './guards/user-jwt.guard.js';

@Module({
  providers: [UserJwtGuard],
  exports: [UserJwtGuard],
})
export class AuthModule {}
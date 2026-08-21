import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import type { AppEnvironment } from '@/config/environment.types';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RedisRateLimitGuard } from './guards/redis-rate-limit.guard';
import { ScopeGuard } from './guards/scope.guard';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppEnvironment, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
        signOptions: {
          audience: config.get('JWT_AUDIENCE', { infer: true }),
          issuer: config.get('JWT_ISSUER', { infer: true }),
        },
      }),
    }),
  ],
  providers: [JwtStrategy, JwtAuthGuard, RedisRateLimitGuard, ScopeGuard],
  exports: [JwtModule, JwtAuthGuard, RedisRateLimitGuard, ScopeGuard],
})
export class AuthModule {}

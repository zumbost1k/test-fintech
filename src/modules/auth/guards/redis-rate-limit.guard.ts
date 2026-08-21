import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { AppEnvironment } from '@/config/environment.types';
import { RedisService } from '@/infrastructure/redis/redis.service';
import type { AuthenticatedRequest } from '@/modules/auth/types/auth.types';

@Injectable()
export class RedisRateLimitGuard implements CanActivate {
  private readonly maxRequests: number;
  private readonly windowSeconds: number;

  constructor(
    config: ConfigService<AppEnvironment, true>,
    private readonly redisService: RedisService,
  ) {
    this.maxRequests = config.get('RATE_LIMIT_MAX', { infer: true });
    this.windowSeconds = config.get('RATE_LIMIT_WINDOW_SECONDS', { infer: true });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const route = `${request.method}:${request.path}`;
    const key = `rate-limit:${request.user.subject}:${route}`;
    const counter = await this.redisService.incrementRateLimit(key, this.windowSeconds);

    if (counter !== null && counter.count > this.maxRequests) {
      throw new HttpException(
        { message: 'Rate limit exceeded', retryAfterSeconds: Math.max(counter.ttlSeconds, 1) },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }
}

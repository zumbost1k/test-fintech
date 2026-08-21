import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

import { getErrorMessage, getErrorStack } from '@/common/utils/error.util';
import type { AppEnvironment } from '@/config/environment.types';
import { RATE_LIMIT_SCRIPT } from './redis.constants';
import type { RateLimitCounter } from './redis.types';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly enabled: boolean;
  private readonly client: Redis | null;
  private ready = false;

  constructor(config: ConfigService<AppEnvironment, true>) {
    this.enabled = config.get('REDIS_ENABLED', { infer: true });
    this.client = this.enabled
      ? new Redis(config.get('REDIS_URL', { infer: true }), {
          enableOfflineQueue: false,
          lazyConnect: true,
          maxRetriesPerRequest: 1,
        })
      : null;
  }

  async onModuleInit(): Promise<void> {
    if (this.client === null) {
      return;
    }

    this.client.on('error', (error: Error) => {
      this.ready = false;
      this.logger.warn(`Redis unavailable: ${error.message}`);
    });

    try {
      await this.client.connect();
      this.ready = true;
    } catch (error: unknown) {
      this.logger.warn(
        `Redis startup failed; rate limiting will fail open: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
    }
  }

  onModuleDestroy(): void {
    if (this.client !== null) {
      try {
        this.client.disconnect();
      } catch (error: unknown) {
        this.logger.warn(`Redis shutdown failed: ${getErrorMessage(error)}`, getErrorStack(error));
      }
    }
  }

  isReady(): boolean {
    return !this.enabled || this.ready;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  async incrementRateLimit(key: string, windowSeconds: number): Promise<RateLimitCounter | null> {
    if (this.client === null || !this.ready) {
      return null;
    }

    try {
      const result: unknown = await this.client.eval(
        RATE_LIMIT_SCRIPT,
        1,
        key,
        windowSeconds.toString(),
      );

      if (
        !Array.isArray(result) ||
        result.length !== 2 ||
        typeof result[0] !== 'number' ||
        typeof result[1] !== 'number'
      ) {
        throw new Error('Unexpected Redis rate-limit response');
      }

      return { count: result[0], ttlSeconds: result[1] };
    } catch (error: unknown) {
      this.ready = false;
      this.logger.warn(
        `Redis rate-limit request failed open: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      return null;
    }
  }
}

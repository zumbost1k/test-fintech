import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { KafkaConnectionService } from '@/infrastructure/kafka/kafka-connection.service';
import { RedisService } from '@/infrastructure/redis/redis.service';
import type { DependencyHealth, ReadinessResponse } from './health.types';

@Injectable()
export class HealthService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly redis: RedisService,
    private readonly kafka: KafkaConnectionService,
  ) {}

  async readiness(): Promise<ReadinessResponse> {
    const postgres = await this.postgresHealth();
    const redis = !this.redis.isEnabled() ? 'disabled' : this.redis.isReady() ? 'up' : 'down';
    const kafka = !this.kafka.isEnabled() ? 'disabled' : this.kafka.isReady() ? 'up' : 'down';
    const status = postgres !== 'down' && redis !== 'down' && kafka !== 'down' ? 'up' : 'down';

    return { status, dependencies: { kafka, postgres, redis } };
  }

  private async postgresHealth(): Promise<DependencyHealth> {
    if (!this.dataSource.isInitialized) {
      return 'down';
    }

    try {
      await this.dataSource.query('SELECT 1');
      return 'up';
    } catch {
      return 'down';
    }
  }
}

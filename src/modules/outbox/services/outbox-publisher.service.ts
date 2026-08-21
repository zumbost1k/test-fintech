import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';

import type { JsonObject } from '@/common/types/json.types';
import type { AppEnvironment } from '@/config/environment.types';
import { OutboxEventEntity } from '@/infrastructure/database/entities';
import { KafkaConnectionService } from '@/infrastructure/kafka/kafka-connection.service';
import { OUTBOX_BATCH_SIZE } from '@/modules/outbox/types/outbox.constants';

@Injectable()
export class OutboxPublisherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OutboxPublisherService.name);
  private readonly intervalMs: number;
  private readonly topic: string;
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    config: ConfigService<AppEnvironment, true>,
    private readonly dataSource: DataSource,
    private readonly kafka: KafkaConnectionService,
  ) {
    this.intervalMs = config.get('OUTBOX_POLL_INTERVAL_MS', { infer: true });
    this.topic = config.get('KAFKA_OUTBOX_TOPIC', { infer: true });
  }

  onModuleInit(): void {
    if (!this.kafka.isEnabled()) {
      return;
    }

    this.timer = setInterval(() => void this.publishSafely(), this.intervalMs);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private async publishSafely(): Promise<void> {
    if (this.running || !this.kafka.isReady()) {
      return;
    }

    this.running = true;

    try {
      await this.publishBatch();
    } catch (error: unknown) {
      this.logger.error(`Outbox publishing failed: ${String(error)}`);
    } finally {
      this.running = false;
    }
  }

  private async publishBatch(): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(OutboxEventEntity);
      const events = await repository
        .createQueryBuilder('event')
        .setLock('pessimistic_write')
        .setOnLocked('skip_locked')
        .where('event.publishedAt IS NULL')
        .orderBy('event.createdAt', 'ASC')
        .limit(OUTBOX_BATCH_SIZE)
        .getMany();

      for (const event of events) {
        const envelope: JsonObject = {
          eventId: event.id,
          eventType: event.eventType,
          aggregateId: event.aggregateId,
          occurredAt: event.createdAt.toISOString(),
          payload: event.payload,
        };
        await this.kafka.send({ key: event.aggregateId, topic: this.topic, value: envelope });
        event.attempts += 1;
        event.publishedAt = new Date();
        await repository.save(event);
      }
    });
  }
}

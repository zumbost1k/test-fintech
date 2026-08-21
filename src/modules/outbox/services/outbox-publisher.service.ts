import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';

import type { JsonObject } from '@/common/types/json.types';
import { getErrorMessage, getErrorStack } from '@/common/utils/error.util';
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
      this.logger.error(
        `Outbox publishing failed: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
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

      if (events.length === 0) {
        return;
      }

      await this.kafka.sendBatch({
        messages: events.map((event) => ({
          key: event.aggregateId,
          value: this.toEnvelope(event),
        })),
        topic: this.topic,
      });

      const update = await repository
        .createQueryBuilder()
        .update(OutboxEventEntity)
        .set({ attempts: () => '"attempts" + 1', publishedAt: new Date() })
        .whereInIds(events.map((event) => event.id))
        .execute();

      if (update.affected !== events.length) {
        throw new Error('Outbox batch update did not affect every published event');
      }
    });
  }

  private toEnvelope(event: OutboxEventEntity): JsonObject {
    return {
      eventId: event.id,
      eventType: event.eventType,
      aggregateId: event.aggregateId,
      occurredAt: event.createdAt.toISOString(),
      payload: event.payload,
    };
  }
}

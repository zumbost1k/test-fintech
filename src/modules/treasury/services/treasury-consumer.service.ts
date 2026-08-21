import { HttpException, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Consumer } from 'kafkajs';

import type { JsonObject } from '@/common/types/json.types';
import { getErrorMessage, getErrorStack } from '@/common/utils/error.util';
import type { AppEnvironment } from '@/config/environment.types';
import { KafkaConnectionService } from '@/infrastructure/kafka/kafka-connection.service';
import type {
  KafkaMessageMetadata,
  KafkaMessagePayload,
} from '@/infrastructure/kafka/types/kafka.types';
import { MetricsService } from '@/modules/metrics/metrics.service';
import { ReconciliationService } from '@/modules/reconciliation/services/reconciliation.service';
import { isTreasuryCapacitySnapshot } from '@/modules/reconciliation/types/treasury-message.guard';

@Injectable()
export class TreasuryConsumerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TreasuryConsumerService.name);
  private readonly groupId: string;
  private readonly topic: string;
  private readonly dlqTopic: string;
  private consumer: Consumer | null = null;

  constructor(
    config: ConfigService<AppEnvironment, true>,
    private readonly kafka: KafkaConnectionService,
    private readonly reconciliation: ReconciliationService,
    private readonly metrics: MetricsService,
  ) {
    this.groupId = config.get('KAFKA_GROUP_ID', { infer: true });
    this.topic = config.get('KAFKA_TREASURY_TOPIC', { infer: true });
    this.dlqTopic = config.get('KAFKA_DLQ_TOPIC', { infer: true });
  }

  async onModuleInit(): Promise<void> {
    if (!this.kafka.isEnabled()) {
      return;
    }

    try {
      this.consumer = this.kafka.createConsumer(this.groupId);
      await this.consumer.connect();
      await this.consumer.subscribe({ topic: this.topic, fromBeginning: false });
      await this.consumer.run({
        eachMessage: (payload: KafkaMessagePayload): Promise<void> => this.processMessage(payload),
      });
    } catch (error: unknown) {
      this.logger.error(
        `Treasury consumer startup failed: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      await this.disconnectConsumer();
      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.disconnectConsumer();
  }

  private async processMessage(payload: KafkaMessagePayload): Promise<void> {
    const rawPayload = payload.message.value?.toString('utf8') ?? '';
    const key = payload.message.key?.toString('utf8') ?? 'unknown';
    const metadata: KafkaMessageMetadata = {
      topic: payload.topic,
      partition: payload.partition,
      offset: BigInt(payload.message.offset),
    };

    try {
      const decoded: unknown = JSON.parse(rawPayload);

      if (!isTreasuryCapacitySnapshot(decoded)) {
        await this.sendToDlq(key, rawPayload, metadata, 'Message schema validation failed');
        return;
      }

      await this.reconciliation.applySnapshot(decoded, metadata);
    } catch (error: unknown) {
      if (error instanceof SyntaxError || error instanceof HttpException) {
        await this.sendToDlq(key, rawPayload, metadata, String(error.message));
        return;
      }

      this.logger.error(
        `Retryable treasury message failure: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw error;
    }
  }

  private async disconnectConsumer(): Promise<void> {
    if (this.consumer === null) {
      return;
    }

    try {
      await this.consumer.disconnect();
    } catch (error: unknown) {
      this.logger.error(
        `Treasury consumer shutdown failed: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
    } finally {
      this.consumer = null;
    }
  }

  private async sendToDlq(
    key: string,
    originalPayload: string,
    source: KafkaMessageMetadata,
    error: string,
  ): Promise<void> {
    try {
      const value: JsonObject = {
        error,
        originalPayload,
        sourceTopic: source.topic,
        sourcePartition: source.partition,
        sourceOffset: source.offset.toString(),
        failedAt: new Date().toISOString(),
      };
      await this.kafka.send({ key, topic: this.dlqTopic, value });
      this.metrics.recordDlqMessage();
    } catch (sendError: unknown) {
      this.logger.error(
        `Treasury DLQ publishing failed: ${getErrorMessage(sendError)}`,
        getErrorStack(sendError),
      );
      throw sendError;
    }
  }
}

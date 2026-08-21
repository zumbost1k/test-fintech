import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Kafka, Partitioners } from 'kafkajs';
import type { Admin, Consumer, Producer } from 'kafkajs';

import { getErrorMessage, getErrorStack } from '@/common/utils/error.util';
import type { AppEnvironment } from '@/config/environment.types';
import type { KafkaSendBatchCommand, KafkaSendCommand } from './types/kafka.types';

@Injectable()
export class KafkaConnectionService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaConnectionService.name);
  private readonly enabled: boolean;
  private readonly kafka: Kafka;
  private readonly topics: string[];
  private readonly producer: Producer;
  private producerReady = false;

  constructor(config: ConfigService<AppEnvironment, true>) {
    this.enabled = config.get('KAFKA_ENABLED', { infer: true });
    this.kafka = new Kafka({
      brokers: config.get('KAFKA_BROKERS', { infer: true }),
      clientId: config.get('KAFKA_CLIENT_ID', { infer: true }),
      retry: { initialRetryTime: 300, retries: 8 },
    });
    this.topics = [
      config.get('KAFKA_TREASURY_TOPIC', { infer: true }),
      config.get('KAFKA_DLQ_TOPIC', { infer: true }),
      config.get('KAFKA_OUTBOX_TOPIC', { infer: true }),
    ];
    this.producer = this.kafka.producer({
      allowAutoTopicCreation: true,
      createPartitioner: Partitioners.DefaultPartitioner,
    });
  }

  async onModuleInit(): Promise<void> {
    if (!this.enabled) {
      this.logger.log('Kafka integration is disabled');
      return;
    }

    try {
      await this.ensureTopics();
      await this.producer.connect();
      this.producerReady = true;
    } catch (error: unknown) {
      this.logger.error(`Kafka startup failed: ${getErrorMessage(error)}`, getErrorStack(error));
      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.producerReady) {
      return;
    }

    try {
      await this.producer.disconnect();
    } catch (error: unknown) {
      this.logger.error(`Kafka shutdown failed: ${getErrorMessage(error)}`, getErrorStack(error));
    } finally {
      this.producerReady = false;
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  isReady(): boolean {
    return !this.enabled || this.producerReady;
  }

  createConsumer(groupId: string): Consumer {
    return this.kafka.consumer({ groupId, allowAutoTopicCreation: false });
  }

  async send(command: KafkaSendCommand): Promise<void> {
    await this.sendBatch({
      messages: [{ key: command.key, value: command.value }],
      topic: command.topic,
    });
  }

  async sendBatch(command: KafkaSendBatchCommand): Promise<void> {
    if (!this.producerReady) {
      throw new Error('Kafka producer is not ready');
    }

    await this.producer.send({
      topic: command.topic,
      messages: command.messages.map((message) => ({
        key: message.key,
        value: JSON.stringify(message.value),
      })),
    });
  }

  private async ensureTopics(): Promise<void> {
    const admin: Admin = this.kafka.admin();
    await admin.connect();

    try {
      await admin.createTopics({
        waitForLeaders: true,
        topics: this.topics.map((topic) => ({ topic, numPartitions: 3, replicationFactor: 1 })),
      });
    } finally {
      await admin.disconnect();
    }
  }
}

import type { Consumer } from 'kafkajs';

import type { JsonObject } from '@/common/types/json.types';

export interface KafkaMessageMetadata {
  readonly offset: bigint;
  readonly partition: number;
  readonly topic: string;
}

export interface KafkaIncomingMessage {
  readonly key: Buffer | null;
  readonly offset: string;
  readonly value: Buffer | null;
}

export interface KafkaMessagePayload {
  readonly message: KafkaIncomingMessage;
  readonly partition: number;
  readonly topic: string;
}

export interface KafkaSendMessage {
  readonly key: string;
  readonly value: JsonObject;
}

export interface KafkaSendCommand extends KafkaSendMessage {
  readonly topic: string;
}

export interface KafkaSendBatchCommand {
  readonly messages: readonly KafkaSendMessage[];
  readonly topic: string;
}

export interface KafkaDeadLetterCommand {
  readonly error: string;
  readonly key: string;
  readonly originalPayload: string;
  readonly source: KafkaMessageMetadata;
}

export type KafkaConsumer = Consumer;

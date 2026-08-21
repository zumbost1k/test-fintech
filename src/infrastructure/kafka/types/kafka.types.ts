import type { Consumer } from 'kafkajs';

import type { JsonObject } from '@/common/types/json.types';

export interface KafkaMessageMetadata {
  readonly offset: bigint;
  readonly partition: number;
  readonly topic: string;
}

export interface KafkaSendCommand {
  readonly key: string;
  readonly topic: string;
  readonly value: JsonObject;
}

export interface KafkaDeadLetterCommand {
  readonly error: string;
  readonly key: string;
  readonly originalPayload: string;
  readonly source: KafkaMessageMetadata;
}

export type KafkaConsumer = Consumer;

import type { KafkaMessageMetadata } from '@/infrastructure/kafka/types/kafka.types';

export interface InvalidTreasuryMessage {
  readonly error: string;
  readonly key: string;
  readonly metadata: KafkaMessageMetadata;
  readonly payload: string;
}

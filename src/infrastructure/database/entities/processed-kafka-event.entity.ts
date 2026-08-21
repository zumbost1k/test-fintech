import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

import { bigintTransformer } from '@/infrastructure/database/bigint.transformer';

@Entity({ name: 'processed_kafka_events' })
@Index('IDX_processed_event_topic_position', ['topic', 'partition', 'offset'], { unique: true })
export class ProcessedKafkaEventEntity {
  @PrimaryColumn({ name: 'event_id', type: 'varchar', length: 128 })
  declare eventId: string;

  @Column({ type: 'varchar', length: 255 })
  declare topic: string;

  @Column({ type: 'integer' })
  declare partition: number;

  @Column({ name: 'message_offset', type: 'bigint', transformer: bigintTransformer })
  declare offset: bigint;

  @Column({ name: 'source_version', type: 'bigint', transformer: bigintTransformer })
  declare sourceVersion: bigint;

  @CreateDateColumn({ name: 'processed_at', type: 'timestamptz' })
  declare processedAt: Date;
}

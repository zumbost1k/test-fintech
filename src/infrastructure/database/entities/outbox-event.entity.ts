import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import type { JsonObject } from '@/common/types/json.types';
import { OutboxEventType } from '@/modules/outbox/types/outbox.enums';

@Entity({ name: 'outbox_events' })
@Index('IDX_outbox_unpublished', ['publishedAt', 'createdAt'])
export class OutboxEventEntity {
  @PrimaryGeneratedColumn('uuid')
  declare id: string;

  @Column({ name: 'aggregate_id', type: 'varchar', length: 128 })
  declare aggregateId: string;

  @Column({ name: 'event_type', type: 'enum', enum: OutboxEventType })
  declare eventType: OutboxEventType;

  @Column({ type: 'jsonb' })
  declare payload: JsonObject;

  @Column({ type: 'integer', default: 0 })
  declare attempts: number;

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  declare publishedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  declare createdAt: Date;
}
